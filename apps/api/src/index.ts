import { IllegalMove } from '@moose/game';
import { isPortrait } from '@moose/moose';
import { joinSchema, meSchema, moveSchema, newGameSchema, passwordSchema, pushSchema, soloSchema, type Config, type Friend, type Home, type InvitePreview } from '@moose/shared';
import { and, desc, eq, inArray, or } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { canPush, ring, tell } from './alerts.ts';
import { authFor, sameHost, tellPasswordChanged, type Outbox } from './auth.ts';
import { mayEmail } from './email/budget.ts';
import { canEmail } from './email/send.ts';
import { faceOf, meOf, open, prefsOf, type Db, type Env, type User } from './env.ts';
import { arrive, createLobby, dealAgain, detail, join, leave, load, makeMove, oops, seatInfo, seatOf, settle, start, summary, sweep, type Table } from './games.ts';
import * as t from './schema.ts';

type Vars = { db: Db; me: User };
type C = Context<{ Bindings: Env; Variables: Vars }>;
const later = (c: C) => (p: Promise<unknown>) => c.executionCtx.waitUntil(p.catch((e) => console.error(e)));
async function body<T extends z.ZodType>(c: C, schema: T): Promise<z.output<T>> {
  const r = schema.safeParse(await c.req.json().catch(() => null));
  if (!r.success) throw oops(400, r.error.issues[0]?.message ?? 'That does not look right.');
  return r.data;
}
/** Loads a table you are sitting at, with overdue turns already played. */
async function mine(c: C): Promise<{ x: Table; you: number }> {
  const x = await load(c.get('db'), c.req.param('id')!), you = seatOf(x, c.get('me').id);
  if (you < 0) throw oops(403, 'You don’t have a seat at this table.');
  await settle(c.env, x, later(c)).catch((e) => { if (!(e instanceof HTTPException)) throw e; });
  return { x, you };
}

const app = new Hono<{ Bindings: Env; Variables: Vars }>().basePath('/api');

app.onError((e, c) => {
  if (e instanceof IllegalMove) return c.json({ error: e.message }, 409);
  if (e instanceof HTTPException) return c.json({ error: e.message }, e.status);
  console.error(e);
  return c.json({ error: 'The moose dropped something. Try again.' }, 500);
});
app.use(bodyLimit({ maxSize: 20_000 }));
app.use(async (c, next) => {
  const origin = c.req.header('origin');
  if (c.req.method !== 'GET' && origin && !sameHost(c.req.raw, origin)) throw oops(403, 'Wrong door.');
  c.set('db', open(c.env));
  await next();
  if (!c.res.headers.has('cache-control')) c.res.headers.set('cache-control', 'no-store');
});

app.get('/health', (c) => c.json({ ok: true }));
app.get('/config', (c) => c.json<Config>({ pushKey: canPush(c.env) ? c.env.VAPID_PUBLIC_KEY! : null, email: canEmail(c.env) }));
/** The two ways to ask for a code. Limited here, before anyone looks up the account. */
for (const path of ['/auth/email-otp/send-verification-otp', '/auth/email-otp/request-password-reset']) app.post(path, async (c) => {
  if (!canEmail(c.env)) throw oops(503, 'Email isn’t set up on this server yet.');
  const { email } = await body(c, z.object({ email: z.email('Enter an email like jo@example.com.') }));
  const may = await mayEmail(c.env, email, c.req.header('cf-connecting-ip') ?? null);
  if (may === 'slow down') throw oops(429, 'That’s a lot of codes. Try again in an hour.');
  if (may === 'full') throw oops(503, 'We’re out of emails for today. Try tomorrow, or play as a guest.');
  const headers = new Headers(c.req.raw.headers); headers.delete('content-length');
  const outbox: Outbox = {}, res = await authFor(c.env, c.req.raw, outbox).handler(new Request(c.req.raw.url, { method: 'POST', headers, body: JSON.stringify(await c.req.json()) }));
  try { await outbox.sent; } catch { throw oops(502, 'The email didn’t go out. Try again in a few minutes.'); }
  return res;
});
app.on(['GET', 'POST'], '/auth/*', (c) => authFor(c.env, c.req.raw).handler(c.req.raw));

/** Open to anyone holding the code, so friends see who is asking before they sign up. */
app.get('/invite/:code', async (c) => {
  const db = c.get('db'), [g] = await db.select({ id: t.game.id }).from(t.game).where(eq(t.game.code, c.req.param('code').toUpperCase()));
  if (!g) throw oops(404, 'No table has that code.');
  const x = await load(db, g.id), who = await authFor(c.env, c.req.raw).api.getSession({ headers: c.req.raw.headers });
  const seats = x.seats.map((s) => { const { name, title, portrait } = seatInfo(s, x.people); return { name, title, portrait }; }), host = Math.max(0, x.seats.findIndex((s) => s.userId === x.row.hostId));
  const member = !!who && seatOf(x, who.user.id) >= 0;
  return c.json<InvitePreview>({ id: member ? x.row.id : '', name: x.row.name, host: seats[host]!, seats, size: x.row.size, mode: x.row.mode, pace: x.row.pace, open: x.row.status === 'lobby' && seats.length < x.row.size, member });
});

app.use(async (c, next) => {
  const s = await authFor(c.env, c.req.raw).api.getSession({ headers: c.req.raw.headers });
  const [me] = s ? await c.get('db').select().from(t.user).where(eq(t.user.id, s.user.id)) : [];
  if (!me) throw new HTTPException(401, { message: 'Who are you?' });
  c.set('me', me);
  if (Date.now() - me.seenAt > 5 * 60_000) later(c)(c.get('db').update(t.user).set({ seenAt: Date.now() }).where(eq(t.user.id, me.id)).run());
  await next();
});

/* ---------- you ---------- */
const hasPassword = async (db: Db, id: string) => (await db.select({ id: t.account.id }).from(t.account).where(and(eq(t.account.userId, id), eq(t.account.providerId, 'credential')))).length > 0;
app.get('/me', async (c) => c.json(meOf(c.get('me'), await hasPassword(c.get('db'), c.get('me').id))));
/** Sets a first password, or changes the one you have. Changing signs your other devices out. */
app.post('/me/password', async (c) => {
  const { current, password } = await body(c, passwordSchema), me = c.get('me'), auth = authFor(c.env, c.req.raw), headers = c.req.raw.headers;
  if (me.isAnonymous) throw oops(409, 'Add an email first.');
  if (!(await hasPassword(c.get('db'), me.id))) { await auth.api.setPassword({ body: { newPassword: password }, headers }); return c.json({ ok: true }); }
  const res = await auth.api.changePassword({ body: { currentPassword: current ?? '', newPassword: password, revokeOtherSessions: true }, headers, asResponse: true });
  if (!res.ok) throw oops(400, res.status === 400 ? 'That’s not your current password.' : 'That did not work. Try again.');
  for (const cookie of res.headers.getSetCookie()) c.header('set-cookie', cookie, { append: true });
  later(c)(tellPasswordChanged(c.env, c.req.raw, me.email));
  return c.json({ ok: true });
});
app.patch('/me', async (c) => {
  const b = await body(c, meSchema), me = c.get('me');
  if (b.portrait && !isPortrait(b.portrait)) throw oops(400, 'That is not a moose.');
  const [u] = await c.get('db').update(t.user).set({ ...b, updatedAt: new Date() }).where(eq(t.user.id, me.id)).returning();
  return c.json(meOf(u!, await hasPassword(c.get('db'), me.id)));
});
app.get('/me/export', async (c) => {
  const db = c.get('db'), me = c.get('me'), seats = await db.select({ game: t.game.name, status: t.game.status, seat: t.seat.idx, state: t.game.state, playedAt: t.game.updatedAt }).from(t.seat).innerJoin(t.game, eq(t.game.id, t.seat.gameId)).where(eq(t.seat.userId, me.id));
  c.header('content-disposition', 'attachment; filename="my-moose-data.json"');
  return c.json({ me: meOf(me, await hasPassword(db, me.id)), games: seats.map(({ state, playedAt, ...s }) => ({ ...s, playedAt: new Date(playedAt), score: state?.players[s.seat]?.total ?? null })) });
});
app.delete('/me', async (c) => {
  const db = c.get('db'), me = c.get('me'), at = await db.select({ id: t.seat.gameId }).from(t.seat).where(eq(t.seat.userId, me.id));
  for (const { id } of at) { const x = await load(db, id); await leave(db, x, seatOf(x, me.id)); if (x.row.status === 'active' && x.row.state?.now === seatOf(x, me.id)) await db.update(t.game).set({ deadline: Date.now() }).where(eq(t.game.id, id)); }
  await db.delete(t.user).where(eq(t.user.id, me.id));
  return c.json({ ok: true });
});

/* ---------- alerts ---------- */
app.post('/push', async (c) => { const b = await body(c, pushSchema), v = { userId: c.get('me').id, p256dh: b.keys.p256dh, auth: b.keys.auth }; await c.get('db').insert(t.push).values({ endpoint: b.endpoint, ...v }).onConflictDoUpdate({ target: t.push.endpoint, set: v }); return c.json({ ok: true }); });
app.post('/push/off', async (c) => { const b = await body(c, z.object({ endpoint: z.string() })); await c.get('db').delete(t.push).where(and(eq(t.push.endpoint, b.endpoint), eq(t.push.userId, c.get('me').id))); return c.json({ ok: true }); });
app.post('/push/test', async (c) => c.json({ sent: await ring(c.env, c.get('me').id, { title: 'HONK', body: 'This is what your turn will look like.', url: '/', tag: 'test' }) }));

/* ---------- friends ---------- */
app.get('/friends', async (c) => {
  const rows = await c.get('db').select({ u: t.user }).from(t.friendship).innerJoin(t.user, eq(t.user.id, t.friendship.friendId)).where(eq(t.friendship.userId, c.get('me').id)).orderBy(desc(t.user.seenAt)).limit(100);
  return c.json<Friend[]>(rows.map(({ u }) => ({ id: u.id, name: u.name, title: u.title, portrait: faceOf(u), seenAt: u.seenAt })));
});
app.post('/friends/:code', async (c) => {
  const db = c.get('db'), me = c.get('me'), [u] = await db.select().from(t.user).where(eq(t.user.friendCode, c.req.param('code').toUpperCase()));
  if (!u) throw oops(404, 'That link does not lead to a moose.');
  if (u.id === me.id) throw oops(409, 'That’s you. You can’t befriend you.');
  await db.insert(t.friendship).values([{ userId: me.id, friendId: u.id }, { userId: u.id, friendId: me.id }]).onConflictDoNothing();
  return c.json({ name: u.name });
});
app.delete('/friends/:id', async (c) => { const a = c.get('me').id, b = c.req.param('id'); await c.get('db').delete(t.friendship).where(or(and(eq(t.friendship.userId, a), eq(t.friendship.friendId, b)), and(eq(t.friendship.userId, b), eq(t.friendship.friendId, a)))); return c.json({ ok: true }); });

/* ---------- games ---------- */
app.get('/games', async (c) => {
  const db = c.get('db'), me = c.get('me');
  const rows = await db.select({ g: t.game }).from(t.seat).innerJoin(t.game, eq(t.game.id, t.seat.gameId)).where(eq(t.seat.userId, me.id)).orderBy(desc(t.game.updatedAt)).limit(30);
  const ids = rows.map((r) => r.g.id), seats = ids.length ? await db.select().from(t.seat).where(inArray(t.seat.gameId, ids)).orderBy(t.seat.idx) : [];
  const people = [...new Set(seats.flatMap((s) => s.userId ?? []))], users = people.length ? await db.select().from(t.user).where(inArray(t.user.id, people)) : [], byId = new Map(users.map((u) => [u.id, u]));
  const invites = await db.select({ id: t.game.id, code: t.game.code, name: t.game.name, from: t.invite.fromName }).from(t.invite).innerJoin(t.game, eq(t.game.id, t.invite.gameId)).where(and(eq(t.invite.userId, me.id), eq(t.game.status, 'lobby')));
  let done = 0;
  return c.json<Home>({ invites, games: rows.map(({ g }) => { const x = { row: g, seats: seats.filter((s) => s.gameId === g.id), people: byId }; return summary(x, seatOf(x, me.id)); }).filter((g) => g.status !== 'done' || ++done <= 8) });
});
app.post('/games', async (c) => c.json({ id: await createLobby(c.get('db'), c.get('me'), await body(c, newGameSchema)) }));
app.post('/games/solo', async (c) => {
  const o = await body(c, soloSchema), db = c.get('db'), id = await createLobby(db, c.get('me'), { name: 'Me vs. the machine', seats: o.bots + 1, mode: o.mode, level: o.level, pace: 'none', again: false, fillBots: true });
  await start(c.env, await load(db, id), later(c));
  return c.json({ id });
});
app.post('/games/join', async (c) => {
  const db = c.get('db'), { code } = await body(c, joinSchema), [g] = await db.select({ id: t.game.id }).from(t.game).where(eq(t.game.code, code));
  if (!g) throw oops(404, 'No table has that code.');
  await join(db, await load(db, g.id), c.get('me'));
  return c.json(g);
});
app.get('/games/:id', async (c) => {
  const { x, you } = await mine(c), raw = c.req.query('since'), since = raw === undefined ? null : Number(raw);
  await arrive(c.get('db'), x, you);
  /* `rev` lets an open table ask often and hear nothing. */
  const rev = `${x.row.version}.${x.row.updatedAt}.${x.row.honk?.at ?? 0}.${x.row.nextId ?? ''}.${x.seats.length}`;
  if (c.req.query('rev') === rev) return c.body(null, 204);
  return c.json({ ...(await detail(c.get('db'), x, you, Number.isInteger(since) ? since : null)), rev });
});
app.post('/games/:id/move', async (c) => {
  const { x, you } = await mine(c), b = await body(c, moveSchema);
  await makeMove(c.env, x, you, b.v, b.move, later(c));
  return c.json(await detail(c.get('db'), x, you, b.v));
});
app.post('/games/:id/start', async (c) => { const { x, you } = await mine(c); if (x.row.hostId !== x.seats[you]!.userId) throw oops(403, 'Only the host can start.'); await start(c.env, x, later(c)); return c.json({ ok: true }); });
app.post('/games/:id/again', async (c) => c.json({ id: await dealAgain(c.env, (await mine(c)).x, later(c)) }));
app.post('/games/:id/leave', async (c) => { const { x, you } = await mine(c); await leave(c.get('db'), x, you); if (x.row.state?.now === you && x.row.status === 'active') { await c.get('db').update(t.game).set({ deadline: Date.now() }).where(eq(t.game.id, x.row.id)); await settle(c.env, await load(c.get('db'), x.row.id), later(c)); } return c.json({ ok: true }); });
app.post('/games/:id/honk', async (c) => {
  const { x, you } = await mine(c), now = Date.now(), honks = ['HONK', 'mrrrgh', 'bruh', 'any day now', 'AAAA', 'hello??'];
  if (x.row.honk && now - x.row.honk.at < 4000) throw oops(409, 'Let the last honk finish.');
  await c.get('db').update(t.game).set({ honk: { seat: you, text: honks[now % honks.length]!, at: now } }).where(eq(t.game.id, x.row.id));
  const s = x.row.state && !x.row.state.over ? x.seats[x.row.state.now] : undefined, u = s?.userId ? x.people.get(s.userId) : undefined;
  if (u && u.id !== c.get('me').id && now - s!.seenAt > 40_000 && prefsOf(u).honks) later(c)(tell(c.env, u, 'honks', { title: `${c.get('me').name} honked at you`, body: `It’s your turn at ${x.row.name}.`, url: `/g/${x.row.id}`, tag: `honk-${x.row.id}` }));
  return c.json({ ok: true });
});
app.post('/games/:id/invite', async (c) => {
  const { x } = await mine(c), db = c.get('db'), me = c.get('me'), { userId } = await body(c, z.object({ userId: z.string() }));
  const [f] = await db.select({ u: t.user }).from(t.friendship).innerJoin(t.user, eq(t.user.id, t.friendship.friendId)).where(and(eq(t.friendship.userId, me.id), eq(t.friendship.friendId, userId)));
  if (!f) throw oops(403, 'You can only invite friends.');
  const added = await db.insert(t.invite).values({ gameId: x.row.id, userId, fromName: me.name }).onConflictDoNothing().returning();
  if (added.length) later(c)(tell(c.env, f.u, 'invite', { title: `${me.name} saved you a seat`, body: x.row.name, url: `/j/${x.row.code}`, tag: `invite-${x.row.id}` }));
  return c.json({ ok: true });
});

export default {
  fetch: app.fetch,
  scheduled: (_e, env, ctx) => { ctx.waitUntil(sweep(env, (p) => ctx.waitUntil(p))); },
} satisfies ExportedHandler<Env>;
