import { botMove, hideFrom, newGame, play, ranking, seasonName, seasonsIn, viewFor, type Level, type Move, type State } from '@moose/game';
import { BOTS } from '@moose/moose';
import { PACES, type Frame, type GameDetail, type GameSummary, type NewGame, type SeatInfo } from '@moose/shared';
import { and, asc, eq, gte, inArray, isNull, lte, or } from 'drizzle-orm';
import { HTTPException } from 'hono/http-exception';
import { afterQuiet, ring, tell } from './alerts.ts';
import { code, faceOf, newId, open, prefsOf, type Db, type Env, type Later, type User } from './env.ts';
import * as t from './schema.ts';

export type GameRow = typeof t.game.$inferSelect;
type SeatRow = typeof t.seat.$inferSelect;
export interface Table { row: GameRow; seats: SeatRow[]; people: Map<string, User> }
type By = 'human' | 'bot' | 'butler';

const ASLEEP = 3, HERE = 40_000, WORDS = ['MUD', 'BOG', 'HAY', 'ELK', 'MOO', 'WIG', 'ICK', 'UGH'];
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]!;
const roomCode = () => `${WORDS[seed() % WORDS.length]}-${code(4)}`;
export const oops = (status: 400 | 403 | 404 | 409 | 429 | 502 | 503, message: string) => new HTTPException(status, { message });
/** Computer players, and people the butler covers for. */
const automatic = (s: SeatRow) => s.bot ?? (!s.userId || s.missed >= ASLEEP ? ('basic' as Level) : null);

/* ---------- reading ---------- */
export async function load(db: Db, id: string): Promise<Table> {
  const [[row], seats] = await Promise.all([db.select().from(t.game).where(eq(t.game.id, id)), db.select().from(t.seat).where(eq(t.seat.gameId, id)).orderBy(asc(t.seat.idx))]);
  if (!row) throw oops(404, 'This table is gone, or never was.');
  const ids = seats.flatMap((s) => s.userId ?? []), users = ids.length ? await db.select().from(t.user).where(inArray(t.user.id, ids)) : [];
  return { row, seats, people: new Map(users.map((u) => [u.id, u])) };
}
export const seatOf = (x: Table, userId: string) => x.seats.findIndex((s) => s.userId === userId);

export function seatInfo(s: SeatRow, people: Map<string, User>): SeatInfo {
  const u = s.userId ? people.get(s.userId) : undefined;
  return { bot: s.bot, userId: s.userId, name: u?.name ?? s.name, title: u?.title ?? s.title, portrait: u ? faceOf(u) : s.portrait };
}
export function summary({ row, seats, people }: Table, you: number): GameSummary {
  const g = row.state, order = g?.over ? ranking(g) : [];
  return {
    id: row.id, name: row.name, code: row.code, status: row.status, seats: seats.map((s) => seatInfo(s, people)), you, season: g?.season ?? 0, of: seasonsIn(row.mode), now: g && !g.over ? g.now : null, deadline: row.deadline,
    winner: order[0] ?? null, margin: order.length ? g!.players[order[0]!]!.total! - g!.players[order[1]!]!.total! : 0, updatedAt: row.updatedAt,
  };
}
export async function detail(db: Db, x: Table, you: number, since: number | null): Promise<GameDetail> {
  const { row } = x;
  return {
    ...summary(x, you), v: row.version, size: row.size, mode: row.mode, pace: row.pace, again: row.again, fillBots: row.fillBots, level: row.level, host: !!row.hostId && row.hostId === x.seats[you]?.userId,
    view: row.state && viewFor(row.state, you), frames: since !== null && row.state && since < row.version ? await framesSince(db, row, you, since) : [], honk: row.honk, nextId: row.nextId, nextAt: row.nextAt,
  };
}
/** Replays the game to show each thing that happened. The rules are deterministic, so moves are all we store. */
async function framesSince(db: Db, row: GameRow, you: number, since: number): Promise<Frame[]> {
  const moves = await db.select().from(t.move).where(eq(t.move.gameId, row.id)).orderBy(asc(t.move.seq)), out: Frame[] = [];
  try {
    const g = newGame(row.state!.players.length, row.mode, row.seed), start = Math.max(since, row.version - 24);
    for (const m of moves) { if (m.seq >= row.version) break; const h = play(g, m.move); if (m.seq >= start) out.push({ happening: hideFrom(h, you), view: viewFor(g, you) }); }
  } catch { return []; /* The rules changed since this game began. The current table is still right. */ }
  return out;
}

/* ---------- playing ---------- */
/** Lets computer players and butlers take their turns, then saves everything at once. */
async function commit(env: Env, x: Table, state: State, played: { move: Move; by: By }[], later: Later) {
  const db = open(env), { row, seats } = x, now = Date.now();
  while (!state.over && played.length < 400) {
    const s = seats[state.now]!, level = automatic(s);
    if (!level) break;
    const m = botMove(state, level); play(state, m); played.push({ move: m, by: s.bot ? 'bot' : 'butler' });
  }
  const next = state.over ? undefined : seats[state.now], turnChanged = row.state?.now !== state.now || row.state?.turns !== state.turns || !row.state, waiting = next?.userId ? x.people.get(next.userId) : undefined;
  const alone = seats.filter((s) => s.userId).length < 2, ms = PACES[row.pace].ms;
  const set: Partial<GameRow> = { state, version: row.version + played.length, updatedAt: now, status: state.over ? 'done' : 'active' };
  if (state.over) Object.assign(set, { deadline: null, alertAt: null, nextAt: row.again && seats.some((s) => s.userId && s.missed < ASLEEP) ? now + (row.pace === 'live' ? 60_000 : 10 * 60_000) : null });
  else if (turnChanged) Object.assign(set, { deadline: ms && waiting ? now + ms : null, nudge: false, alertAt: waiting && !alone && prefsOf(waiting).turn ? afterQuiet(prefsOf(waiting), now) : null });
  try {
    await db.batch([
      db.update(t.game).set(set).where(and(eq(t.game.id, row.id), eq(t.game.version, row.version))),
      ...played.map(({ move, by }, i) => db.insert(t.move).values({ gameId: row.id, seq: row.version + i, move, by, at: now })),
    ]);
  } catch (e) {
    if (/UNIQUE|constraint/i.test(String((e as Error).cause ?? e))) throw oops(409, 'Something moved first. Here is the fresh table.');
    throw e;
  }
  Object.assign(row, set);
  if (state.over) later(announceEnd(env, x)); else if (set.alertAt && set.alertAt <= now) later(sendTurnAlert(env, x));
}

export async function makeMove(env: Env, x: Table, you: number, v: number, m: Move, later: Later) {
  const { row, seats } = x;
  if (row.status !== 'active' || !row.state) throw oops(409, 'This game is not running.');
  if (v !== row.version) throw oops(409, 'Something moved first. Here is the fresh table.');
  if (row.state.now !== you) throw oops(409, 'It’s not your turn.');
  const state = structuredClone(row.state);
  play(state, m);
  await commit(env, x, state, [{ move: m, by: 'human' }], later);
  if (seats[you]!.missed) await open(env).update(t.seat).set({ missed: 0 }).where(and(eq(t.seat.gameId, row.id), eq(t.seat.idx, you)));
}

/** If time ran out, the butler finishes the turn. */
export async function settle(env: Env, x: Table, later: Later) {
  const { row, seats } = x;
  if (row.status !== 'active' || !row.state || !row.deadline || row.deadline > Date.now()) return;
  const state = structuredClone(row.state), late = seats[state.now]!, turn = state.turns, played: { move: Move; by: By }[] = [];
  late.missed++;
  do { const m = botMove(state, 'basic'); play(state, m); played.push({ move: m, by: 'butler' }); } while (!state.over && state.turns === turn);
  await commit(env, x, state, played, later);
  await open(env).update(t.seat).set({ missed: late.missed }).where(and(eq(t.seat.gameId, row.id), eq(t.seat.idx, late.idx)));
}

/** Somebody opened the table. Written at most every 25 seconds. Wakes them up if the butler had taken over. */
export async function arrive(db: Db, x: Table, you: number) {
  const s = x.seats[you]!, now = Date.now();
  if (now - s.seenAt < 25_000 && !s.missed) return;
  Object.assign(s, { seenAt: now, missed: 0 });
  await db.update(t.seat).set({ seenAt: now, missed: 0 }).where(and(eq(t.seat.gameId, x.row.id), eq(t.seat.idx, you)));
}

/* ---------- tables ---------- */
const asSeat = (gameId: string, idx: number, u: User) => ({ gameId, idx, userId: u.id, bot: null, name: u.name, title: u.title, portrait: faceOf(u), seenAt: Date.now(), missed: 0 });
const asBot = (gameId: string, idx: number, level: Level, nth: number) => ({ gameId, idx, userId: null, bot: level, ...BOTS[nth % BOTS.length]!, seenAt: 0, missed: 0 });

export async function createLobby(db: Db, host: User, o: NewGame) {
  const id = newId(), now = Date.now(), { seats: size, ...rest } = o;
  await db.batch([
    db.insert(t.game).values({ id, code: roomCode(), hostId: host.id, status: 'lobby', size, seed: seed(), createdAt: now, updatedAt: now, ...rest }),
    db.insert(t.seat).values(asSeat(id, 0, host)),
  ]);
  return id;
}
export async function join(db: Db, x: Table, u: User) {
  if (seatOf(x, u.id) >= 0) return;
  if (x.row.status !== 'lobby') throw oops(409, 'They started without you.');
  if (x.seats.length >= x.row.size) throw oops(409, 'Every seat is taken.');
  const idx = Math.max(-1, ...x.seats.map((s) => s.idx)) + 1;
  try { await db.batch([db.insert(t.seat).values(asSeat(x.row.id, idx, u)), db.delete(t.invite).where(and(eq(t.invite.gameId, x.row.id), eq(t.invite.userId, u.id))), db.update(t.game).set({ updatedAt: Date.now() }).where(eq(t.game.id, x.row.id))]); }
  catch { throw oops(409, 'Someone sat down first. Try again.'); }
}
export async function leave(db: Db, x: Table, you: number) {
  const { row, seats } = x, s = seats[you]!;
  if (row.status !== 'lobby') { await db.update(t.seat).set({ userId: null, bot: 'basic', name: `${seatInfo(s, x.people).name}’s butler`.slice(0, 24), portrait: BOTS[you % BOTS.length]!.portrait, title: 'Doing his best' }).where(and(eq(t.seat.gameId, row.id), eq(t.seat.idx, s.idx))); return; }
  if (seats.length === 1) { await db.delete(t.game).where(eq(t.game.id, row.id)); return; }
  await db.delete(t.seat).where(and(eq(t.seat.gameId, row.id), eq(t.seat.idx, s.idx)));
  if (row.hostId === s.userId) await db.update(t.game).set({ hostId: seats.find((o) => o !== s)!.userId }).where(eq(t.game.id, row.id));
}

const shuffle = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = seed() % (i + 1); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };

export async function start(env: Env, x: Table, later: Later) {
  const db = open(env), { row } = x;
  if (row.status !== 'lobby') return;
  const people = x.seats.flatMap((s) => (s.userId && x.people.get(s.userId)) || []);
  const bots = row.fillBots ? row.size - people.length : 0;
  if (people.length + bots < 2) throw oops(409, 'You need at least 2 players.');
  /* Seats are shuffled so the host is not always first. */
  const seats = shuffle<User | number>([...people, ...Array.from({ length: bots }, (_, i) => i)]).map((p, i) => (typeof p === 'number' ? asBot(row.id, i, row.level, p) : asSeat(row.id, i, p)));
  /* Claiming the lobby first means two taps on Start cannot deal two games. */
  const claimed = await db.update(t.game).set({ status: 'active' }).where(and(eq(t.game.id, row.id), eq(t.game.status, 'lobby'))).returning({ id: t.game.id });
  if (!claimed.length) return;
  const pairs = people.flatMap((a) => people.filter((b) => b !== a).map((b) => ({ userId: a.id, friendId: b.id })));
  await db.batch([db.delete(t.seat).where(eq(t.seat.gameId, row.id)), db.insert(t.seat).values(seats), db.delete(t.invite).where(eq(t.invite.gameId, row.id)), ...(pairs.length ? [db.insert(t.friendship).values(pairs).onConflictDoNothing()] : [])]);
  const fresh = await load(db, row.id);
  await commit(env, fresh, newGame(seats.length, row.mode, row.seed), [], later);
}

/** Same people, new deck. Safe to call twice: only the first call deals. */
export async function dealAgain(env: Env, x: Table, later: Later): Promise<string> {
  const db = open(env), { row, seats } = x;
  if (row.nextId) return row.nextId;
  if (row.status !== 'done') throw oops(409, 'Finish this one first.');
  const id = newId(), now = Date.now();
  const claimed = await db.update(t.game).set({ nextId: id, nextAt: null }).where(and(eq(t.game.id, row.id), isNull(t.game.nextId))).returning({ id: t.game.id });
  if (!claimed.length) return (await load(db, row.id)).row.nextId!;
  const { name, hostId, mode, pace, size, again, fillBots, level } = row;
  await db.batch([
    db.insert(t.game).values({ id, code: roomCode(), name, hostId, status: 'active', mode, pace, size, again, fillBots, level, seed: seed(), createdAt: now, updatedAt: now }),
    db.insert(t.seat).values([...seats.slice(1), seats[0]!].map((s, idx) => ({ ...s, gameId: id, idx, seenAt: 0 }))),
  ]);
  const fresh = await load(db, id);
  await commit(env, fresh, newGame(seats.length, mode, fresh.row.seed), [], later);
  return id;
}

/* ---------- alerts ---------- */
async function sendTurnAlert(env: Env, x: Table) {
  const db = open(env), { row, seats } = x, now = Date.now(), s = row.state && !row.state.over ? seats[row.state.now] : undefined, u = s?.userId ? x.people.get(s.userId) : undefined;
  if (!u || !s) return;
  const p = prefsOf(u), wait = Number(p.nudge) * 3600_000, again = !row.nudge && wait ? afterQuiet(p, now + wait) : null;
  /* Claim it, so the minute job and this request never both ring. */
  const claimed = await db.update(t.game).set({ alertAt: again && (!row.deadline || again < row.deadline) ? again : null, nudge: true }).where(and(eq(t.game.id, row.id), eq(t.game.version, row.version), eq(t.game.nudge, row.nudge), lte(t.game.alertAt, now))).returning({ id: t.game.id });
  if (!claimed.length || (now - s.seenAt < HERE && !row.nudge)) return;
  const others = seats.filter((o) => o !== s).map((o) => seatInfo(o, x.people).name);
  await ring(env, u.id, { title: row.nudge ? `Still your turn at ${row.name}` : `Your turn at ${row.name}`, body: row.nudge ? `${others[0]} is tapping a hoof.` : `${seasonName(row.state!.season)}. ${others.slice(0, 2).join(' and ')} ${others.length > 1 ? 'are' : 'is'} watching.`, url: `/g/${row.id}`, tag: `turn-${row.id}` });
}
async function announceEnd(env: Env, x: Table) {
  const win = seatInfo(x.seats[ranking(x.row.state!)[0]!]!, x.people), now = Date.now();
  if (x.seats.filter((s) => s.userId).length < 2) return;
  await Promise.all(x.seats.map(async (s) => { const u = s.userId && x.people.get(s.userId); if (u && now - s.seenAt > HERE) await tell(env, u, 'ended', { title: win.userId === u.id ? 'You won. Gross.' : `${win.name} won. Ugh.`, body: `${x.row.name} is over.`, url: `/g/${x.row.id}`, tag: `end-${x.row.id}` }); }));
}

/** Runs every minute. */
export async function sweep(env: Env, later: Later) {
  const db = open(env), now = Date.now();
  const due = await db.select({ id: t.game.id }).from(t.game).where(or(lte(t.game.deadline, now), lte(t.game.alertAt, now), lte(t.game.nextAt, now))).limit(20);
  for (const { id } of due) {
    try {
      const x = await load(db, id);
      if (x.row.nextAt && x.row.nextAt <= now) { await dealAgain(env, x, later); continue; }
      await settle(env, x, later);
      if (x.row.alertAt && x.row.alertAt <= now) await sendTurnAlert(env, x);
    } catch (e) { console.error('Sweep', id, e); }
  }
  if (new Date(now).getUTCMinutes() !== 0) return;
  await db.delete(t.mailLimit).where(lte(t.mailLimit.until, now));
  /* Lobbies nobody started within a week. */
  await db.delete(t.game).where(and(eq(t.game.status, 'lobby'), lte(t.game.updatedAt, now - 7 * 864e5), gte(t.game.createdAt, 0)));
}
