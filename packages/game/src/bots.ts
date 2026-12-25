import { card } from './cards.ts';
import { RULES, moves, nobles, price, seasonsIn, type Move, type State } from './rules.ts';

/** How clever a computer player is. None of them are clever. */
export type Level = 'random' | 'basic' | 'sharp';
export const LEVELS: Record<Level, { name: string; blurb: string }> = {
  random: { name: 'Mushrooms', blurb: 'Picks something at random. Still beats some people.' },
  basic: { name: 'Tries its best', blurb: 'Buys what looks good. Gets distracted.' },
  sharp: { name: 'Did the math', blurb: 'Actually counts. Slightly annoying.' },
};

/** Rough worth of a move in points: what the card still earns, minus what it costs. */
export function worth(g: State, m: Move): number {
  if (m.do === 'end') return 0;
  const p = g.players[g.now]!, slot = m.do === 'play' ? { id: m.id, off: 0 } : g.market.find((s) => s.key === m.key)!;
  const c = card(slot.id), paydays = seasonsIn(g.mode) - g.season + 1, cash = paydays > 3 ? 1 : paydays > 1 ? 0.5 : 0.1;
  if (m.do === 'keep') return c.cost - slot.off > p.rubles && c.fame >= 3 && paydays > 2 && !p.hand.length ? 0.5 : -1;
  const old = m.over ? card(m.over) : { pays: 0, fame: 0 };
  const fresh = (c.kind === 'court' || c.on === 'court') && !p.cards.includes(c.id) && !(m.over && nobles(p) > 0 && card(m.over).kind === 'court') ? RULES.noble : 0;
  return ((c.pays - old.pays) * cash + (c.fame - old.fame) * 1.5) * paydays + fresh - price(slot.id, slot.off, m.over) * (paydays > 1 ? 0.75 : 0.1) + (m.do === 'play' ? RULES.sleeveFine / 2 : 0);
}

export function botMove(g: State, level: Level, random: () => number = Math.random): Move {
  const all = moves(g), pick = <T>(a: T[]) => a[Math.floor(random() * a.length)]!;
  if (level === 'random') {
    const real = all.filter((m) => m.do === 'buy' || m.do === 'play');
    return real.length && random() < 0.8 ? pick(real) : pick(all);
  }
  if (level === 'basic' && random() < 0.2) return pick(all);
  let best: Move = { do: 'end' }, top = 0;
  for (const m of all) { const v = worth(g, m); if (v > top) { top = v; best = m; } }
  return best;
}
