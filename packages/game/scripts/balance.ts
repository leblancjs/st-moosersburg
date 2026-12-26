/** Bots against bots, to see whether a seat or a level has an unfair edge. Usage: npm run balance -- [games] */
import { LEVELS, botMove, newGame, play, type Level, type Mode } from '../src/index.ts';

const games = Number(process.argv[2] ?? 600), pct = (n: number) => `${Math.round(n * 100)}%`;
function run(mode: Mode, levels: Level[]) {
  const wins = levels.map(() => 0), totals: number[] = [];
  let handoffs = 0, longest = 0, seasons = 0;
  for (let i = 0; i < games; i++) {
    const g = newGame(levels.length, mode, i * 7919 + 13);
    let last = -1, h = 0;
    while (!g.over) { if (g.now !== last) { h++; last = g.now; } play(g, botMove(g, levels[g.now]!)); }
    handoffs += h; seasons += g.season; longest = Math.max(longest, h);
    const t = g.players.map((p) => p.total!), top = Math.max(...t), tied = t.filter((x) => x === top).length;
    t.forEach((x, s) => { totals.push(x); if (x === top) wins[s]! += 1 / tied; });
  }
  totals.sort((a, b) => a - b);
  return { wins: wins.map((w) => pct(w / games)).join(' '), median: totals[totals.length >> 1], 'turns each': (handoffs / games / levels.length).toFixed(1), rounds: (seasons / games).toFixed(1), 'longest': (longest / levels.length).toFixed(0) };
}
const out: Record<string, unknown> = {};
for (const mode of ['og', 'paced', 'bitty'] as const) {
  for (const n of [2, 3, 4]) out[`${mode}, ${n} seats`] = run(mode, Array<Level>(n).fill('sharp'));
  out[`${mode}, ${Object.keys(LEVELS).join(' / ')}`] = run(mode, ['random', 'basic', 'sharp']);
}
console.table(out);
