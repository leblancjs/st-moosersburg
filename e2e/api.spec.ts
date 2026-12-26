import { expect, request, test, type APIRequestContext } from '@playwright/test';
import { sql } from './sql.ts';
import { codeFor, mails } from './mail.ts';
import type { GameDetail } from '../packages/shared/src/index.ts';

const baseURL = 'http://localhost:8787';
const fresh = () => `moose-${crypto.randomUUID()}@example.com`;
const stranger = () => request.newContext({ baseURL, extraHTTPHeaders: { origin: baseURL } });
async function guest(name: string) {
  const c = await request.newContext({ baseURL, extraHTTPHeaders: { origin: baseURL } });
  expect((await c.post('/api/auth/sign-in/anonymous', { data: {} })).ok()).toBe(true);
  await c.patch('/api/me', { data: { name } });
  return c;
}
const get = async <T = GameDetail>(c: APIRequestContext, path: string) => (await c.get(`/api${path}`)).json() as Promise<T>;
const post = (c: APIRequestContext, path: string, data: unknown = {}) => c.post(`/api${path}`, { data });
const lobby = { name: 'Test bog', seats: 2, mode: 'paced', pace: 'day', again: true, fillBots: false, level: 'basic' };
async function duel(more = {}) {
  const [a, b] = await Promise.all([guest('Ann'), guest('Bob')]), { id } = await (await post(a, '/games', { ...lobby, ...more })).json();
  const { code } = await get(a, `/games/${id}`); expect((await post(b, '/games/join', { code: code.toLowerCase() })).ok()).toBe(true);
  expect((await post(a, `/games/${id}/start`)).ok()).toBe(true);
  const first = await get(a, `/games/${id}`), up = first.now === first.you ? a : b;
  return { a, b, id: id as string, code, up, down: up === a ? b : a };
}

test('works behind tailscale serve, and refuses other sites', async () => {
  const c = await request.newContext({ baseURL }), behind = { host: 'moose.tail1234.ts.net', 'x-forwarded-proto': 'https' };
  const ok = await c.post('/api/auth/sign-in/anonymous', { data: {}, headers: { ...behind, origin: 'https://moose.tail1234.ts.net' } });
  expect(ok.status()).toBe(200); expect(ok.headers()['set-cookie']).toContain('Secure');
  const cookie = ok.headers()['set-cookie']!.split(';')[0]!, home = { ...behind, cookie, origin: 'https://moose.tail1234.ts.net' };
  expect((await c.patch('/api/me', { data: { name: 'Tail' }, headers: home })).ok()).toBe(true);
  expect((await c.post('/api/auth/sign-out', { data: {}, headers: home })).ok()).toBe(true);
  expect((await c.post('/api/auth/sign-in/anonymous', { data: {}, headers: { ...behind, origin: 'https://evil.example' } })).status()).toBe(403);
});

test('two friends play a whole game, then the table deals another', async () => {
  const { a, b, id } = await duel(); let moves = 0;
  for (;;) {
    const d = await get(a, `/games/${id}`); if (d.status === 'done') break;
    const who = d.now === d.you ? a : b, mine = await get(who, `/games/${id}`), other = mine.view!.players[1 - mine.you]!;
    expect(other.hand).toEqual([]);
    const buy = mine.view!.market.find((m) => m.off < 9), tries = [{ do: 'buy', key: buy?.key }, { do: 'end' }];
    let r = await post(who, `/games/${id}/move`, { v: mine.v, move: tries[moves % 2] }); if (!r.ok()) r = await post(who, `/games/${id}/move`, { v: mine.v, move: { do: 'end' } });
    expect(r.ok()).toBe(true); if (++moves > 80) throw new Error('Will not end');
  }
  const end = await get(b, `/games/${id}`); expect(end.view!.players.every((p) => typeof p.total === 'number')).toBe(true); expect(end.nextAt).toBeGreaterThan(Date.now());
  const [x, y] = await Promise.all([post(a, `/games/${id}/again`), post(b, `/games/${id}/again`)]), [n, m] = [await x.json(), await y.json()];
  expect(n.id).toBe(m.id); expect((await get(a, `/games/${n.id}`)).status).toBe('active');
  expect((await get<{ name: string }[]>(a, '/friends')).map((f) => f.name)).toEqual(['Bob']);
});

test('refuses cheating', async () => {
  const { id, up, down, code } = await duel(), d = await get(up, `/games/${id}`), end = { v: d.v, move: { do: 'end' } };
  expect((await post(down, `/games/${id}/move`, end)).status()).toBe(409);
  const dear = d.view!.market.find((m) => m.off === 0)!;
  expect((await post(up, `/games/${id}/move`, { v: d.v, move: { do: 'buy', key: dear.key, over: 'intern' } })).status()).toBe(409);
  expect((await post(up, `/games/${id}/move`, { v: d.v, move: { do: 'win' } })).status()).toBe(400);
  const raced = await Promise.all([1, 2, 3, 4].map(() => post(up, `/games/${id}/move`, end)));
  expect(raced.filter((r) => r.ok())).toHaveLength(1); expect((await get(up, `/games/${id}`)).v).toBe(d.v + 1);
  const eve = await guest('Eve'); expect((await eve.get(`/api/games/${id}`)).status()).toBe(403); expect((await post(eve, '/games/join', { code })).status()).toBe(409);
  const nobody = await request.newContext({ baseURL }); expect((await nobody.get('/api/games')).status()).toBe(401);
  expect(JSON.stringify(await get(up, `/games/${id}?since=0`))).not.toContain('piles');
});

test('shows a hidden card to its owner only', async () => {
  const { id, up, down } = await duel(), d = await get(up, `/games/${id}`), m = d.view!.market[0]!;
  await post(up, `/games/${id}/move`, { v: d.v, move: { do: 'keep', key: m.key } });
  expect((await get(up, `/games/${id}`)).view!.players[d.you]!.hand).toEqual([m.id]);
  const seen = await get(down, `/games/${id}?since=0`); expect(seen.view!.players[d.you]).toMatchObject({ hand: [], sleeve: 1 }); expect(seen.frames[0]!.happening).not.toHaveProperty('id');
});

test('a guest who adds an email keeps their games', async () => {
  const { a, id } = await duel(), email = fresh();
  await post(a, '/auth/email-otp/send-verification-otp', { email, type: 'sign-in' });
  const code = await codeFor(email), wrong = code === '000000' ? '111111' : '000000';
  expect((await post(a, '/auth/sign-in/email-otp', { email, otp: wrong })).ok()).toBe(false);
  expect((await post(a, '/auth/sign-in/email-otp', { email, otp: code })).ok()).toBe(true);
  expect(await get(a, '/me')).toMatchObject({ email, guest: false, name: 'Ann', hasPassword: false }); expect((await get(a, `/games/${id}`)).host).toBe(true);
  expect((await get<{ name: string }[]>(a, '/friends')).map((f) => f.name)).toEqual(['Bob']);
});

test('passwords: set, change, forget, reset', async () => {
  const email = fresh(), [a, b] = [await stranger(), await stranger()], one = 'first password', two = 'second password', three = 'third password';
  const enter = async (c: APIRequestContext, password: string) => (await post(c, '/auth/sign-in/email', { email, password })).status(), known = async (c: APIRequestContext) => (await c.get('/api/me')).status();
  await post(a, '/auth/email-otp/send-verification-otp', { email, type: 'sign-in' }); expect((await post(a, '/auth/sign-in/email-otp', { email, otp: await codeFor(email) })).ok()).toBe(true);
  expect((await post(a, '/me/password', { password: 'short' })).status()).toBe(400); expect((await post(a, '/me/password', { password: one })).ok()).toBe(true);
  expect(await enter(b, 'not the password')).toBe(401); expect(await enter(b, one)).toBe(200); expect(await get(b, '/me')).toMatchObject({ email, hasPassword: true });
  /* Changing it needs the old one, and signs out everywhere else. */
  expect((await post(a, '/me/password', { current: 'nope nope', password: two })).status()).toBe(400); expect((await post(a, '/me/password', { password: two })).status()).toBe(400);
  expect((await post(a, '/me/password', { current: one, password: two })).ok()).toBe(true); expect([await known(a), await known(b)]).toEqual([200, 401]); expect((await mails(email, 2))[0]!.Subject).toBe('Your password was changed');
  /* Forgetting it: the code works once, only for this address, and signs out everywhere. */
  expect((await post(b, '/auth/email-otp/request-password-reset', { email })).ok()).toBe(true); const otp = await codeFor(email, 3);
  expect((await post(b, '/auth/email-otp/reset-password', { email: fresh(), otp, password: three })).ok()).toBe(false);
  expect((await post(b, '/auth/email-otp/reset-password', { email, otp, password: three })).ok()).toBe(true); expect(await known(a)).toBe(401);
  expect((await post(b, '/auth/email-otp/reset-password', { email, otp, password: one })).ok()).toBe(false); expect([await enter(b, two), await enter(b, three)]).toEqual([401, 200]);
});

test('nobody can claim an address they don’t own, or find out who has an account', async () => {
  const c = await stranger(), email = fresh();
  expect((await post(c, '/auth/sign-up/email', { email, password: 'my password now', name: 'Eve' })).ok()).toBe(false);
  expect((await post(c, '/auth/email-otp/request-password-reset', { email })).ok()).toBe(true); /* Same answer as for a real one. */
  expect((await post(c, '/auth/sign-in/email', { email, password: 'my password now' })).status()).toBe(401);
  const g = await guest('Gus'); expect((await post(g, '/me/password', { password: 'long enough' })).status()).toBe(409);
});

test('stops sending codes to an address that asks too often', async () => {
  const c = await stranger(), email = fresh(), ask = async (path: string, more = {}) => (await post(c, `/auth/email-otp/${path}`, { email, ...more })).status();
  for (let i = 0; i < 5; i++) expect(await ask(...(i % 2 ? ['request-password-reset'] as const : ['send-verification-otp', { type: 'sign-in' }] as const))).toBe(200);
  expect(await ask('send-verification-otp', { type: 'sign-in' })).toBe(429); expect(await ask('request-password-reset')).toBe(429); expect(await mails(email, 3)).toHaveLength(3); /* No account yet, so no reset codes. */
  /* No side doors. */
  for (const path of ['/auth/forget-password/email-otp', '/auth/email-otp/request-email-change', '/auth/email-otp/send-verification-otp/', '/auth//email-otp/send-verification-otp']) expect((await post(c, path, { email: fresh(), newEmail: fresh(), type: 'sign-in' })).ok()).toBe(false);
});

test('leaving hands your seat to a butler, and the game goes on', async () => {
  const { id, up, down } = await duel(); expect((await post(up, `/games/${id}/leave`)).ok()).toBe(true);
  const d = await get(down, `/games/${id}`); expect(d.now).toBe(d.you); expect(d.seats[1 - d.you]!.name).toContain('butler');
  expect((await down.delete('/api/me')).ok()).toBe(true); expect((await down.get('/api/me')).status()).toBe(401);
});

for (const mode of ['paced', 'bitty', 'og']) test(`computers finish a ${mode} game on their own turns`, async () => {
  const c = await guest('Solo'), { id } = await (await post(c, '/games/solo', { bots: 3, level: 'random', mode })).json();
  for (let i = 0; ; i++) { const d = await get(c, `/games/${id}`); if (d.status === 'done') break; expect(d.now).toBe(d.you); expect(i).toBeLessThan(mode === 'og' ? 400 : 60); expect((await post(c, `/games/${id}/move`, { v: d.v, move: { do: 'end' } })).ok()).toBe(true); }
});

test('the butler steps in when time runs out, and the table deals itself again', async () => {
  const minute = async () => { const c = await request.newContext(); expect((await c.get(`${baseURL}/cdn-cgi/local/scheduled`)).ok()).toBe(true); };
  const { a, id } = await duel(), before = await get(a, `/games/${id}`), other = await get<{ games: { id: string; now: number }[] }>(a, '/games');
  expect(before.deadline).toBeGreaterThan(Date.now()); expect(other.games[0]!.now).toBe(before.now);
  sql(`update game set deadline = 1 where id = '${id}'`); await minute();
  const now = async () => (await get<{ games: { id: string; now: number; nextId?: string }[] }>(a, '/games')).games;
  await expect.poll(async () => (await now()).find((g) => g.id === id)!.now).toBe(1 - before.now!);
  sql(`update game set status = 'done', deadline = null, next_at = 1 where id = '${id}'`); await minute();
  await expect.poll(async () => (await now()).length).toBe(2);
});
