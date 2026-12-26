import { CARDS, card, type Kind } from './cards.ts';

/**
 * paced: two actions a turn, two turns a season. Always 12 turns each. For playing across the day.
 * bitty: one action a turn, four phases a season, each lasting until everyone is out. For playing live.
 */
export type Mode = 'paced' | 'bitty';

export interface Slot { key: string; id: string; off: number }
export interface Player { rubles: number; fame: number; cards: string[]; hand: string[]; end?: Tally; total?: number }
export interface Tally { payday: number; nobles: number; purse: number; sleeve: number }
export interface LogLine { seat: number; do: 'buy' | 'keep' | 'play' | 'pass' | 'payday'; season: number; phase?: Kind; id?: string; paid?: number; over?: string }
export interface State {
  mode: Mode; seed: number; season: number; over: boolean; players: Player[]; market: Slot[]; piles: Record<Kind, string[]>; log: LogLine[];
  /** Seat that opened this season (paced) or phase (bitty). */ first: number;
  /** Whose turn it is. */ now: number;
  /** Turns finished, by anyone. */ turns: number;
  /** paced: which lap, and actions left. */ lap: number; left: number; step: number;
  /** bitty: index in PHASES, and who has passed. */ phase: number; out: boolean[];
  /** Counts cards dealt, to give each market slot a stable key. */ dealt: number;
}
export type Move = { do: 'buy'; key: string; over?: string } | { do: 'keep'; key: string } | { do: 'play'; id: string; over?: string } | { do: 'end' };
export interface Payday { season: number; phase?: Kind; rows: { rubles: number; fame: number }[] }
export interface Happening { seat: number; do: Move['do'] | 'pass'; id?: string; key?: string; paid?: number; over?: string; payday?: Payday; gameOver?: boolean }

export const SEASONS = ['The Thaw', 'Black Fly Season', 'Ball Season', 'Rutting Season', 'First Frost', 'The Long Dark'] as const;
export const PHASES: Kind[] = ['help', 'estate', 'court', 'promo'];
export const RULES = { start: 18, actions: 2, laps: 2, hand: 3, maxOff: 3, noble: 3, sleeveFine: 4, rublesPerPoint: 10 };
/** Extra rubles by mode, table size and seat, so nobody loses because of where they sat. Tuned with `npm run balance`. */
export const HEAD_START: Record<Mode, Record<number, number[]>> = {
  paced: { 2: [2, 1], 3: [2, 1, 0], 4: [2, 1, 1, 0] },
  bitty: { 2: [0, 0], 3: [0, 2, 3], 4: [0, 1, 1, 3] },
};
export const seasonsIn = (mode: Mode) => (mode === 'paced' ? 6 : 4);
const QUOTA: Record<Kind, number> = { help: 2, estate: 2, court: 3, promo: 1 };
const COPIES: Record<Kind, number> = { help: 4, estate: 3, court: 2, promo: 2 };
/** bitty: every phase opens with at least this many fresh cards of its kind. */
const FRESH = { min: 4, table: 8 };

function random(g: State): number {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
  let x = g.seed; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12;
  return (x >>> 0) / 4294967296;
}

export function newGame(seats: number, mode: Mode, seed: number): State {
  if (seats < 2 || seats > 4) throw new Error('A game needs 2 to 4 players.');
  const g: State = {
    mode, seed: seed >>> 0, season: 1, over: false, market: [], piles: { help: [], estate: [], court: [], promo: [] }, log: [], first: 0, now: 0, turns: 0, lap: 1, left: RULES.actions, step: 0, phase: 0, dealt: 0,
    out: Array(seats).fill(false),
    players: Array.from({ length: seats }, (_, i) => ({ rubles: RULES.start + HEAD_START[mode][seats]![i]!, fame: 0, cards: [], hand: [] })),
  };
  for (const k of PHASES) {
    const pile = CARDS.filter((c) => c.kind === k).flatMap((c) => Array<string>(COPIES[k]).fill(c.id));
    for (let i = pile.length - 1; i > 0; i--) { const j = Math.floor(random(g) * (i + 1)); [pile[i], pile[j]] = [pile[j]!, pile[i]!]; }
    g.piles[k] = pile;
  }
  if (mode === 'paced') restock(g); else openPhase(g);
  return g;
}

function deal(g: State, k: Kind): boolean {
  const id = g.piles[k].pop();
  if (id) g.market.push({ key: `c${g.dealt++}`, id, off: 0 });
  return !!id;
}
const sortMarket = (g: State) => g.market.sort((a, b) => PHASES.indexOf(card(a.id).kind) - PHASES.indexOf(card(b.id).kind));
function restock(g: State) {
  for (const k of PHASES) while (g.market.filter((m) => card(m.id).kind === k).length < QUOTA[k] && deal(g, k));
  sortMarket(g);
}
function openPhase(g: State) {
  const k = PHASES[g.phase]!;
  for (let n = 0; (n < FRESH.min || g.market.length < FRESH.table) && deal(g, k); n++);
  sortMarket(g);
  g.out.fill(false); g.now = g.first; g.left = 1;
}

/** What a card costs this player, given a market discount and the card it would replace. */
export const price = (id: string, off = 0, over?: string) => Math.max(1, card(id).cost - off - (over ? card(over).cost : 0));
/** Cards this promotion could replace, best trade first. Null when the card is not a promotion. */
export function targets(p: Player, id: string): string[] | null {
  const c = card(id);
  return c.kind !== 'promo' ? null : [...new Set(p.cards.filter((o) => card(o).kind === c.on))].sort((a, b) => card(b).cost - card(a).cost);
}
const paysIn = (id: string) => card(id).on ?? card(id).kind;
export function income(p: Player, phase?: Kind) {
  const sum = { rubles: 0, fame: 0 };
  for (const id of p.cards) if (!phase || paysIn(id) === phase) { sum.rubles += card(id).pays; sum.fame += card(id).fame; }
  return sum;
}
export const nobles = (p: Player) => new Set(p.cards.filter((c) => paysIn(c) === 'court')).size;

/** Why the player whose turn it is can't do this. Empty when they can. */
export function whyNot(g: Pick<State, 'players' | 'now' | 'over' | 'market'>, m: Move): string {
  const p = g.players[g.now]!;
  if (g.over) return 'The game is over.';
  if (m.do === 'end') return '';
  if (m.do === 'keep') return !g.market.some((s) => s.key === m.key) ? 'That card is gone.' : p.hand.length >= RULES.hand ? `Your sleeve is full (${RULES.hand} cards).` : '';
  const slot = m.do === 'buy' ? g.market.find((s) => s.key === m.key) : p.hand.includes(m.id) ? { id: m.id, off: 0 } : undefined;
  if (!slot) return 'That card is gone.';
  const t = targets(p, slot.id);
  if (!t) { if (m.over) return 'Only promotions replace a card.'; }
  else if (!t.length) return `You have no ${card(slot.id).on === 'court' ? 'noble' : card(slot.id).on} to promote.`;
  else if (!m.over || !t.includes(m.over)) return 'Choose which card gets promoted.';
  const short = price(slot.id, slot.off, m.over) - p.rubles;
  return short > 0 ? `You are ${short} short.` : '';
}

/** Every move that is allowed right now. */
export function moves(g: State): Move[] {
  const p = g.players[g.now]!, out: Move[] = [];
  const each = (id: string, make: (over?: string) => Move) => (targets(p, id) ?? [undefined]).forEach((o) => out.push(make(o)));
  for (const s of g.market) { each(s.id, (over) => ({ do: 'buy', key: s.key, ...(over ? { over } : {}) })); out.push({ do: 'keep', key: s.key }); }
  for (const id of new Set(p.hand)) each(id, (over) => ({ do: 'play', id, ...(over ? { over } : {}) }));
  return [...out.filter((m) => !whyNot(g, m)), { do: 'end' }];
}

export class IllegalMove extends Error {}

/** Plays a move in place. Use `apply` to keep the old state. */
export function play(g: State, m: Move): Happening {
  const no = whyNot(g, m);
  if (no) throw new IllegalMove(no);
  const seat = g.now, p = g.players[seat]!, h: Happening = { seat, do: m.do };
  const note = (l: Omit<LogLine, 'seat' | 'season'>) => g.log.push({ seat, season: g.season, ...l });
  if (m.do === 'end') {
    if (g.mode === 'bitty' || g.left === RULES.actions) { h.do = 'pass'; note({ do: 'pass' }); }
    if (g.mode === 'bitty') g.out[seat] = true;
    endTurn(g, h);
    return h;
  }
  if (m.do === 'keep') {
    const [s] = g.market.splice(g.market.findIndex((x) => x.key === m.key), 1);
    p.hand.push(s!.id); h.id = s!.id; h.key = m.key; note({ do: 'keep', id: s!.id });
  } else {
    const s = m.do === 'buy' ? g.market.splice(g.market.findIndex((x) => x.key === m.key), 1)[0]! : { id: p.hand.splice(p.hand.indexOf(m.id), 1)[0]!, off: 0 };
    if (m.do === 'buy') h.key = m.key;
    h.id = s.id; h.paid = price(s.id, s.off, m.over); p.rubles -= h.paid;
    if (m.over) { h.over = m.over; p.cards.splice(p.cards.indexOf(m.over), 1); }
    p.cards.push(s.id);
    note({ do: m.do, id: s.id, paid: h.paid, ...(m.over ? { over: m.over } : {}) });
  }
  if (g.mode === 'bitty' || --g.left === 0) endTurn(g, h);
  return h;
}
export function apply(g: State, m: Move): { state: State; happening: Happening } {
  const state = structuredClone(g);
  return { state, happening: play(state, m) };
}

function endTurn(g: State, h: Happening) {
  g.turns++;
  const n = g.players.length;
  if (g.mode === 'paced') {
    restock(g); g.left = RULES.actions; g.step++;
    if (g.step === n) { g.step = 0; g.lap++; }
    if (g.lap > RULES.laps) {
      g.lap = 1; g.first = (g.first + 1) % n;
      payday(g, h); leftovers(g);
      nextSeason(g, h);
    }
    g.now = (g.first + g.step) % n;
    return;
  }
  /* Anyone with a full sleeve and nothing affordable would only pass. Spare everyone the wait. */
  for (let i = 1; i <= n; i++) {
    const s = (h.seat + i) % n;
    if (g.out[s]) continue;
    g.now = s;
    if (moves(g).length > 1) return;
    g.out[s] = true;
  }
  const kind = PHASES[g.phase]!;
  if (kind !== 'promo') payday(g, h, kind);
  if (++g.phase === PHASES.length) { g.phase = 0; leftovers(g); nextSeason(g, h); if (g.over) return; }
  g.first = (g.season - 1 + g.phase) % n;
  openPhase(g);
}
function payday(g: State, h: Happening, phase?: Kind) {
  const rows = g.players.map((p) => { const i = income(p, phase); p.rubles += i.rubles; p.fame += i.fame; return i; });
  h.payday = { season: g.season, ...(phase ? { phase } : {}), rows };
  g.log.push({ seat: -1, do: 'payday', season: g.season, ...(phase ? { phase } : {}) });
}
function leftovers(g: State) {
  /* bitty clears the stale cards, or they would crowd out each phase. */
  if (g.mode === 'bitty') g.market = g.market.filter((s) => s.off < 1);
  for (const s of g.market) s.off = Math.min(RULES.maxOff, s.off + 1);
}
function nextSeason(g: State, h: Happening) {
  if (g.season < seasonsIn(g.mode)) { g.season++; return; }
  g.over = h.gameOver = true;
  for (const p of g.players) {
    p.end = { payday: p.fame, nobles: nobles(p) * RULES.noble, purse: Math.floor(p.rubles / RULES.rublesPerPoint), sleeve: -p.hand.length * RULES.sleeveFine };
    p.total = p.end.payday + p.end.nobles + p.end.purse + p.end.sleeve;
  }
}

/** Seats from best to worst. Rubles break ties. */
export const ranking = (g: { players: Pick<Player, 'total' | 'rubles'>[] }) =>
  g.players.map((_, i) => i).sort((a, b) => (g.players[b]!.total ?? 0) - (g.players[a]!.total ?? 0) || g.players[b]!.rubles - g.players[a]!.rubles);

/** What one seat may know. The deck, the seed and other sleeves stay behind. */
export type View = Omit<State, 'seed' | 'piles' | 'players'> & { you: number; players: (Player & { sleeve: number })[] };
export function viewFor(g: State, you: number): View {
  const { seed: _s, piles: _p, ...rest } = structuredClone(g);
  return {
    ...rest, you,
    players: rest.players.map((p, i) => ({ ...p, sleeve: p.hand.length, hand: i === you ? p.hand : [] })),
    log: rest.log.map((l) => (l.do === 'keep' && l.seat !== you ? { ...l, id: undefined } : l)),
  };
}
export const hideFrom = (h: Happening, you: number): Happening => (h.do === 'keep' && h.seat !== you ? { ...h, id: undefined } : h);
