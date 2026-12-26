import { card, type Kind } from './cards.ts';
import { PEEKED, PHASES, RULES, income, moves, noblePoints, nobles, price, seasonsIn, type Move, type State } from './rules.ts';

/** How clever a computer player is. None of them are clever. */
export type Level = 'random' | 'basic' | 'sharp';
export const LEVELS: Record<Level, { name: string; blurb: string }> = {
  random: { name: 'Mushrooms', blurb: 'Picks something at random. Still beats some people.' },
  basic: { name: 'Tries its best', blurb: 'Buys what looks good. Gets distracted.' },
  sharp: { name: 'Did the math', blurb: 'Actually counts. Slightly annoying.' },
};

/** Paydays left for a card, this one included. In og, a guess from how fast the piles shrink. */
function paydaysLeft(g: State, kind: Kind): number {
  const rounds = g.mode !== 'og' ? seasonsIn(g.mode)! - g.season + 1 : g.last ? 1 : Math.max(1, Math.min(8 - g.season, 1 + Math.ceil(Math.min(...PHASES.map((k) => g.piles[k].length)) / (g.players.length + 1))));
  return g.mode !== 'og' || PHASES.indexOf(kind) >= g.phase ? rounds : rounds - 1;
}
/** Rough worth of a move in points: what the card still earns, minus what it costs. */
export function worth(g: State, m: Move): number {
  const p = g.players[g.now]!, og = g.mode === 'og';
  if (m.do === 'points') return paydaysLeft(g, 'help') > 1 ? (m.n ? -1 : 0) : m.n;
  if (m.do === 'end' || m.do === 'toss' || m.do === 'peek') return 0;
  const slot = m.do === 'play' ? { id: m.id, off: 0 } : m.key === PEEKED ? { id: g.peek!, off: 0 } : g.market.find((s) => s.key === m.key)!;
  const c = card(slot.id), paydays = paydaysLeft(g, c.on ?? (c.kind as Kind)), cash = paydays > 3 ? 1 : paydays > 1 ? 0.5 : 0.1;
  if (m.do === 'keep') return c.kind !== 'promo' && price(p, slot.id, slot.off) > p.rubles && c.fame >= 3 && paydays > 2 && !p.hand.length ? 0.5 : -1;
  const cost = price(p, slot.id, slot.off, m.over), before = income(p), after = income({ ...p, cards: [...(m.over ? p.cards.toSpliced(p.cards.indexOf(m.over), 1) : p.cards), c.id] });
  const kinds = (cards: string[]) => noblePoints(g.mode, nobles({ ...p, cards })), fresh = kinds(m.over ? [...p.cards.toSpliced(p.cards.indexOf(m.over), 1), c.id] : [...p.cards, c.id]) - kinds(p.cards);
  const perk = c.perk?.is === 'estates' || c.perk?.is === 'nobles' ? paydays : c.perk?.is === 'points' ? 3 : 0;
  /* og is short on money: being broke when help comes around hurts more than anything. */
  const broke = og && paydays > 1 && c.pays < 3 && p.rubles - cost < 4 ? 2 : 0;
  return ((after.rubles - before.rubles) * cash + (after.fame - before.fame) * 1.5) * paydays + fresh + perk - broke - cost * (paydays > 1 ? 0.75 : 0.1) + (m.do === 'play' ? RULES.sleeveFine / 2 : 0);
}

export function botMove(g: State, level: Level, random: () => number = Math.random): Move {
  const all = moves(g), pick = <T>(a: T[]) => a[Math.floor(random() * a.length)]!;
  if (level === 'random') {
    const real = all.filter((m) => m.do !== 'end' && m.do !== 'keep' && m.do !== 'toss');
    return real.length && random() < 0.8 ? pick(real) : pick(all);
  }
  if (level === 'basic' && random() < 0.2) return pick(all);
  let best = all.at(-1)!, top = 0;
  for (const m of all) { const v = worth(g, m); if (v > top) { top = v; best = m; } }
  return best;
}
