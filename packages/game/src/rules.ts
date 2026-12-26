import { CARDS, OG_CARDS, card, type Kind, type Perk } from './cards.ts';

/**
 * paced: two actions a turn, two turns a season. Always 12 turns each. For playing across the day.
 * bitty: one action a turn, four phases a season, each lasting until everyone is out. For playing live.
 * og: the classic rules, first edition. One action a turn, passing is not final, ends when a pile runs out.
 */
export type Mode = 'og' | 'paced' | 'bitty';

export const MODES: Record<Mode, { name: string; blurb: string }> = {
  paced: { name: 'Big turns', blurb: 'Two actions each time. The game comes back to you 12 times. Best across the day.' },
  bitty: { name: 'Small turns', blurb: 'One action each time, over and over. About 20 turns. Best when everyone is there.' },
  og: { name: 'OG', blurb: 'The classic rules and its whole deck, with moose. About 50 quick turns, half of them passes. For purists.' },
};

export interface Slot { key: string; id: string; off: number }
export interface Player { rubles: number; fame: number; cards: string[]; hand: string[]; end?: Tally; total?: number; /** og: towers used this round. */ peeks?: number }
export interface Tally { payday: number; nobles: number; purse: number; sleeve: number }
export interface LogLine { seat: number; do: 'buy' | 'keep' | 'play' | 'pass' | 'peek' | 'toss' | 'points' | 'payday'; season: number; phase?: Kind; id?: string; paid?: number; over?: string; n?: number }
export interface State {
  mode: Mode; seed: number; season: number; over: boolean; players: Player[]; market: Slot[]; piles: Record<Kind, string[]>; log: LogLine[];
  /** Seat that opened this season (paced) or phase (bitty). */ first: number;
  /** Whose turn it is. */ now: number;
  /** Turns finished, by anyone. */ turns: number;
  /** paced: which lap, and actions left. */ lap: number; left: number; step: number;
  /** bitty: index in PHASES, and who has passed. */ phase: number; out: boolean[];
  /** Counts cards dealt, to give each market slot a stable key. */ dealt: number;
  /** og: passes in a row. */ quiet?: number; /** og: a pile ran out, so this round is the last. */ last?: boolean;
  /** og: the card a tower just drew, waiting for a decision. */ peek?: string; /** og: seats still deciding at their taverns. */ bar?: number[];
}
export type Move = { do: 'buy'; key: string; over?: string } | { do: 'keep'; key: string } | { do: 'play'; id: string; over?: string } | { do: 'end' } | { do: 'peek'; pile: Kind } | { do: 'toss' } | { do: 'points'; n: number };
export interface Payday { season: number; phase?: Kind; rows: { rubles: number; fame: number }[] }
export interface Happening { seat: number; do: Move['do'] | 'pass'; id?: string; key?: string; paid?: number; over?: string; n?: number; payday?: Payday; gameOver?: boolean }

export const SEASONS = ['The Thaw', 'Black Fly Season', 'Ball Season', 'Rutting Season', 'First Frost', 'The Long Dark'] as const;
export const PHASES: Kind[] = ['help', 'estate', 'court', 'promo'];
export const RULES = { start: 18, actions: 2, laps: 2, hand: 3, maxOff: 3, noble: 3, sleeveFine: 4, rublesPerPoint: 10 };
export const OG = { start: 25, market: 8, sleeveFine: 5, sleeve: 3, barMax: 5, barPrice: 2, /** Prestige for 0, 1, 2... different nobles. */ nobles: [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55] };
/** The key of the card a tower drew. */
export const PEEKED = 'peek';
/** Extra rubles by mode, table size and seat, so nobody loses because of where they sat. Tuned with `npm run balance`. */
export const HEAD_START: Record<Mode, Record<number, number[]>> = {
  og: { 2: [0, 0], 3: [0, 0, 0], 4: [0, 0, 0, 0] },
  paced: { 2: [2, 1], 3: [2, 1, 0], 4: [2, 1, 1, 0] },
  bitty: { 2: [0, 0], 3: [0, 2, 3], 4: [0, 1, 1, 3] },
};
/** How many seasons a game lasts. Null when nobody knows yet: og ends when a pile runs out. */
export const seasonsIn = (mode: Mode) => ({ og: null, paced: 6, bitty: 4 })[mode];
export const seasonName = (n: number) => SEASONS[(n - 1) % SEASONS.length]!;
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
    players: Array.from({ length: seats }, (_, i) => ({ rubles: (mode === 'og' ? OG.start : RULES.start) + HEAD_START[mode][seats]![i]!, fame: 0, cards: [], hand: [] })),
  };
  for (const k of PHASES) {
    const pile = (mode === 'og' ? OG_CARDS : CARDS).filter((c) => c.kind === k).flatMap((c) => Array<string>(c.copies ?? COPIES[k]).fill(c.id));
    for (let i = pile.length - 1; i > 0; i--) { const j = Math.floor(random(g) * (i + 1)); [pile[i], pile[j]] = [pile[j]!, pile[i]!]; }
    g.piles[k] = pile;
  }
  if (mode === 'og') { for (let i = 0; i < seats * 2; i++) deal(g, 'help'); startPhase(g); }
  else if (mode === 'paced') restock(g); else openPhase(g);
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

const has = (p: Player, is: Perk['is']) => p.cards.filter((id) => card(id).perk?.is === is).length;
const paysIn = (id: string) => card(id).on ?? card(id).kind;
/** og: what this player gets off a card for owning copies of it, or for knowing people. */
export function discount(p: Player, id: string): number {
  if (!card(id).copies) return 0;
  const k = paysIn(id);
  return p.cards.filter((c) => c === id).length + (k === 'estate' ? has(p, 'estates') : k === 'court' ? has(p, 'nobles') : 0);
}
/** What a card costs this player, given a market discount and the card it would replace. */
export const price = (p: Player, id: string, off = 0, over?: string) => Math.max(1, card(id).cost - off - discount(p, id) - (over ? (card(over).swap ?? card(over).cost) : 0));
/** Cards this promotion could replace, best trade first. Null when the card is not a promotion. */
export function targets(p: Player, id: string): string[] | null {
  const c = card(id), value = (o: string) => card(o).swap ?? card(o).cost;
  if (c.kind !== 'promo') return null;
  return [...new Set(p.cards.filter((o) => card(o).kind === c.on && (!c.mark || card(o).mark === c.mark || card(o).mark === '★')))].sort((a, b) => value(b) - value(a));
}
/** What a player's cards pay, for one phase or for all of them. */
export function income(p: Player, phase?: Kind) {
  const sum = { rubles: 0, fame: 0 }, count = (k: Kind) => p.cards.filter((c) => paysIn(c) === k).length;
  for (const id of p.cards) if (!phase || paysIn(id) === phase) {
    const c = card(id);
    sum.rubles += c.pays + (c.perk?.is === 'perNoble' ? count('court') : c.perk?.is === 'perHelp' ? count('help') : 0); sum.fame += c.fame;
  }
  /* A tower that was used this round pays nothing. */
  if (!phase || phase === 'estate') sum.fame -= p.peeks ?? 0;
  return sum;
}
export const sleeveSize = (p: Player) => OG.sleeve + (has(p, 'sleeve') ? 1 : 0);
/** og: prestige this player may still buy at the tavern. */
export const barLimit = (p: Player) => Math.min(has(p, 'points') * OG.barMax, Math.floor(p.rubles / OG.barPrice));
type Table = Pick<State, 'players' | 'now' | 'over' | 'market' | 'phase' | 'peek' | 'bar'> & ({ piles: State['piles'] } | { stock: Record<Kind, number> });
const stockOf = (g: Table, k: Kind) => ('piles' in g ? g.piles[k].length : g.stock[k]);
/** og: can this player use a tower right now? */
export const canPeek = (g: Table) => { const p = g.players[g.now]!; return !g.over && !g.bar && !g.peek && g.phase === 1 && has(p, 'peek') > (p.peeks ?? 0) && PHASES.some((k) => stockOf(g, k) > 1); };
export const nobles = (p: Player) => new Set(p.cards.filter((c) => paysIn(c) === 'court')).size;

/** og: the help that a help promotion is meant for. */
export const partner = (id: string) => OG_CARDS.find((c) => c.kind === 'help' && c.mark === card(id).mark)?.name;

/** Why the player whose turn it is can't do this. Empty when they can. */
export function whyNot(g: Table, m: Move): string {
  const p = g.players[g.now]!;
  if (g.over) return 'The game is over.';
  if (m.do === 'points') return !g.bar ? 'The tavern is closed.' : !Number.isInteger(m.n) || m.n < 0 || m.n > barLimit(p) ? 'You can’t buy that much.' : '';
  if (g.bar) return 'Finish at the tavern first.';
  if (m.do === 'toss') return g.peek ? '' : 'There is nothing to toss.';
  if (m.do === 'peek') return g.peek ? 'Deal with the card you drew first.' : !canPeek(g) ? 'You can’t peek right now.' : stockOf(g, m.pile) < 2 ? 'The last card of a pile is off limits.' : '';
  if (g.peek && (m.do === 'end' || m.do === 'play' || m.key !== PEEKED)) return 'Deal with the card you drew first.';
  if (m.do === 'end') return '';
  const max = sleeveSize(p), slotAt = (key: string) => (key === PEEKED && g.peek ? { key, id: g.peek, off: 0 } : g.market.find((s) => s.key === key));
  if (m.do === 'keep') return !slotAt(m.key) ? 'That card is gone.' : p.hand.length >= max ? `Your sleeve is full (${max} cards).` : '';
  const slot = m.do === 'buy' ? slotAt(m.key) : p.hand.includes(m.id) ? { id: m.id, off: 0 } : undefined;
  if (!slot) return 'That card is gone.';
  const t = targets(p, slot.id);
  if (!t) { if (m.over) return 'Only promotions replace a card.'; }
  else if (!t.length) return card(slot.id).mark ? `It replaces ${/^[AEIOU]/.test(partner(slot.id)!) ? 'an' : 'a'} ${partner(slot.id)}. You have none.` : `You have no ${card(slot.id).on === 'court' ? 'noble' : card(slot.id).on} to promote.`;
  else if (!m.over || !t.includes(m.over)) return 'Choose which card gets promoted.';
  const short = price(p, slot.id, slot.off, m.over) - p.rubles;
  return short > 0 ? `You are ${short} short.` : '';
}

/** Every move that is allowed right now. The last one is always the dullest. */
export function moves(g: State): Move[] {
  const p = g.players[g.now]!, out: Move[] = [];
  if (g.bar) return Array.from({ length: barLimit(p) + 1 }, (_, n) => ({ do: 'points' as const, n })).reverse();
  const each = (id: string, make: (over?: string) => Move) => (targets(p, id) ?? [undefined]).forEach((o) => out.push(make(o)));
  for (const s of g.peek ? [{ key: PEEKED, id: g.peek }] : g.market) { each(s.id, (over) => ({ do: 'buy', key: s.key, ...(over ? { over } : {}) })); out.push({ do: 'keep', key: s.key }); }
  for (const id of new Set(p.hand)) each(id, (over) => ({ do: 'play', id, ...(over ? { over } : {}) }));
  if (canPeek(g)) for (const pile of PHASES) out.push({ do: 'peek', pile });
  return [...out.filter((m) => !whyNot(g, m)), g.peek ? { do: 'toss' } : { do: 'end' }];
}

export class IllegalMove extends Error {}

/** Plays a move in place. Use `apply` to keep the old state. */
export function play(g: State, m: Move): Happening {
  const no = whyNot(g, m);
  if (no) throw new IllegalMove(no);
  const seat = g.now, p = g.players[seat]!, h: Happening = { seat, do: m.do };
  const note = (l: Omit<LogLine, 'seat' | 'season'>) => g.log.push({ seat, season: g.season, ...l });
  /** Takes a card off the table, or out of the tower. */
  const take = (key: string): Slot => { if (key === PEEKED) { const id = g.peek!; delete g.peek; return { key, id, off: 0 }; } return g.market.splice(g.market.findIndex((x) => x.key === key), 1)[0]!; };
  if (m.do === 'points') {
    h.n = m.n; p.rubles -= m.n * OG.barPrice; p.fame += m.n;
    if (m.n) note({ do: 'points', n: m.n, paid: m.n * OG.barPrice });
    g.turns++; g.bar!.shift();
    if (g.bar!.length) g.now = g.bar![0]!; else { delete g.bar; nextPhase(g, h); }
    return h;
  }
  if (m.do === 'peek') { p.peeks = (p.peeks ?? 0) + 1; h.id = g.peek = g.piles[m.pile].pop()!; note({ do: 'peek', id: h.id }); return h; }
  if (g.mode === 'og') g.quiet = m.do === 'end' ? (g.quiet ?? 0) + 1 : 0;
  if (m.do === 'toss') { h.id = g.peek!; delete g.peek; note({ do: 'toss', id: h.id }); endTurn(g, h); return h; }
  if (m.do === 'end') {
    if (g.mode !== 'paced' || g.left === RULES.actions) { h.do = 'pass'; note({ do: 'pass' }); }
    if (g.mode === 'bitty') g.out[seat] = true;
    endTurn(g, h);
    return h;
  }
  if (m.do === 'keep') {
    const s = take(m.key);
    p.hand.push(s.id); h.id = s.id; h.key = m.key; note({ do: 'keep', id: s.id });
  } else {
    const s = m.do === 'buy' ? take(m.key) : { id: p.hand.splice(p.hand.indexOf(m.id), 1)[0]!, off: 0 };
    if (m.do === 'buy') h.key = m.key;
    h.id = s.id; h.paid = price(p, s.id, s.off, m.over); p.rubles -= h.paid;
    if (m.over) { h.over = m.over; p.cards.splice(p.cards.indexOf(m.over), 1); if (card(m.over).perk?.is === 'peek' && p.peeks) p.peeks--; }
    p.cards.push(s.id);
    note({ do: m.do, id: s.id, paid: h.paid, ...(m.over ? { over: m.over } : {}) });
  }
  if (g.mode !== 'paced' || --g.left === 0) endTurn(g, h);
  return h;
}
export function apply(g: State, m: Move): { state: State; happening: Happening } {
  const state = structuredClone(g);
  return { state, happening: play(state, m) };
}

function endTurn(g: State, h: Happening) {
  g.turns++;
  const n = g.players.length;
  if (g.mode === 'og') { pass(g, h); return; }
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
/* ---------- og ---------- */
function startPhase(g: State) { g.first = (g.season - 1 + g.phase) % g.players.length; g.now = g.first; g.quiet = 0; g.left = 1; sortMarket(g); }
/** Hands the turn on. The phase ends once everyone has passed in a row. */
function pass(g: State, h: Happening) {
  const n = g.players.length;
  while (g.quiet! < n) {
    g.now = (g.now + 1) % n;
    if (moves(g).length > 1) return;
    /* They could only pass, so we don't ask. */ g.quiet!++;
  }
  const kind = PHASES[g.phase]!;
  if (kind === 'promo') { nextPhase(g, h); return; }
  payday(g, h, kind);
  if (kind === 'estate') {
    const bar = g.players.map((_, i) => (g.first + i) % n).filter((i) => barLimit(g.players[i]!) > 0);
    if (bar.length) { g.bar = bar; g.now = bar[0]!; return; }
  }
  nextPhase(g, h);
}
function nextPhase(g: State, h: Happening) {
  if (++g.phase === PHASES.length) {
    g.phase = 0;
    g.market = g.market.filter((s) => !s.off); for (const s of g.market) s.off = 1;
    for (const p of g.players) delete p.peeks;
  }
  const k = PHASES[g.phase]!;
  while (g.market.length < OG.market && deal(g, k));
  if (!g.piles[k].length) g.last = true;
  /* The new help is part of the old round, so a pile that empties here ends the game at once. */
  if (g.phase === 0) { if (g.last) { finish(g, h); return; } g.season++; }
  startPhase(g);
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
  if (g.season < seasonsIn(g.mode)!) { g.season++; return; }
  finish(g, h);
}
/** Prestige for a number of different nobles. */
export const noblePoints = (mode: Mode, n: number) => (mode === 'og' ? OG.nobles[Math.min(n, 10)]! : n * RULES.noble);
function finish(g: State, h: Happening) {
  g.over = h.gameOver = true;
  for (const p of g.players) {
    p.end = { payday: p.fame, nobles: noblePoints(g.mode, nobles(p)), purse: Math.floor(p.rubles / RULES.rublesPerPoint), sleeve: -p.hand.length * (g.mode === 'og' ? OG.sleeveFine : RULES.sleeveFine) };
    p.total = p.end.payday + p.end.nobles + p.end.purse + p.end.sleeve;
  }
}

/** Seats from best to worst. Rubles break ties. */
export const ranking = (g: { players: Pick<Player, 'total' | 'rubles'>[] }) =>
  g.players.map((_, i) => i).sort((a, b) => (g.players[b]!.total ?? 0) - (g.players[a]!.total ?? 0) || g.players[b]!.rubles - g.players[a]!.rubles);

/** What one seat may know. The deck, the seed and other sleeves stay behind. */
export type View = Omit<State, 'seed' | 'piles' | 'players'> & { you: number; /** Cards left in each pile. */ stock: Record<Kind, number>; players: (Player & { sleeve: number })[] };
export function viewFor(g: State, you: number): View {
  const { seed: _s, piles, ...rest } = structuredClone(g);
  return {
    ...rest, you, stock: { help: piles.help.length, estate: piles.estate.length, court: piles.court.length, promo: piles.promo.length },
    players: rest.players.map((p, i) => ({ ...p, sleeve: p.hand.length, hand: i === you ? p.hand : [] })),
    log: rest.log.map((l) => (l.do === 'keep' && l.seat !== you ? { ...l, id: undefined } : l)),
  };
}
export const hideFrom = (h: Happening, you: number): Happening => (h.do === 'keep' && h.seat !== you ? { ...h, id: undefined } : h);
