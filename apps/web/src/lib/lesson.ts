import type { Mode } from '@moose/game';

/* The cartoon that explains the rules. Each scene has a few beats. An actor says where it is on each beat, and CSS moves it there. */
export interface Spot { /** Percent across. */ x: number; /** Pixels down. */ y: number; r?: number; s?: number; /** Hidden. */ gone?: boolean; /** Not important right now. */ dim?: boolean }
export interface Actor { id: string; card?: string; cost?: (b: number) => number; say?: string | ((b: number) => string); kind?: 'big' | 'bubble' | 'box' | 'note'; moose?: number; back?: boolean; hand?: boolean; purse?: (b: number) => [rubles: number, fame: number]; at: (b: number) => Spot }
export interface Scene { title: string; text: string; beats: number; cast: Actor[] }

const at = (x: number, y: number, more: Partial<Spot> = {}): Spot => ({ x, y, ...more });
/** Appears on a beat, dropping in from above. */
const from = (n: number, x: number, y: number, more: Partial<Spot> = {}) => (b: number) => (b >= n ? at(x, y, more) : at(x, y - 60, { gone: true }));
const only = (n: number, x: number, y: number, more: Partial<Spot> = {}, until = n) => (b: number) => (b >= n && b <= until ? at(x, y, more) : at(x, y, { gone: true, s: 0.5 }));
const note = (id: string, n: number, x: number, y: number, say: string): Actor => ({ id, kind: 'note', say, at: from(n, x, y) });
const money = (purse: NonNullable<Actor['purse']>): Actor => ({ id: 'purse', purse, at: () => at(50, 284) });

const goal = (ids: [string, string, string]): Scene => ({
  title: 'Be the fanciest moose', beats: 4, text: 'Help makes money. Estates make prestige. Nobles make a bit of both. When the game ends, most prestige wins.',
  cast: [
    { id: 'a', card: ids[0], at: from(1, 19, 130, { r: -5 }) }, { id: 'b', card: ids[1], at: from(2, 50, 130, { r: 2 }) }, { id: 'c', card: ids[2], at: from(3, 81, 130, { r: 6 }) },
    note('na', 1, 19, 236, 'money'), note('nb', 2, 50, 236, 'prestige'), note('nc', 3, 81, 236, 'both'),
  ],
});
const buying = (ids: [string, string, string], cost: number, money0: number, two: boolean): Scene => ({
  title: two ? 'Do two things' : 'Do one thing', beats: two ? 5 : 4,
  text: two ? 'On your turn, take two actions. Buy a card, slip one up your sleeve for later, or play one from your sleeve.' : 'On your turn, buy a card, or slip one up your sleeve for later, or play one from your sleeve. Then it’s the next moose’s turn.',
  cast: [
    { id: 'a', card: ids[0], at: (b) => (b >= 2 ? at(22, 212, { s: 0.8 }) : at(19, 80)) }, { id: 'b', card: ids[1], at: (b) => (two && b >= 4 ? at(78, 212, { s: 0.8, r: 8 }) : at(50, 80)) }, { id: 'c', card: ids[2], at: () => at(81, 80) },
    { id: 'hand', hand: true, at: (b) => (b === 0 ? at(60, 230) : b === 1 ? at(24, 110) : two && b === 3 ? at(55, 110) : two && b >= 4 ? at(82, 250, { gone: true }) : at(40, 190, { gone: !two && b > 2 })) },
    note('na', 2, 22, 148, 'yours now'), ...(two ? [note('nb', 4, 78, 148, 'sleeve. pay later')] : [{ id: 'n', moose: 1, at: from(3, 78, 212) } as Actor, { id: 'nn', kind: 'bubble', say: 'my turn', at: from(3, 78, 156) } as Actor]),
    money((b) => [b >= 2 ? money0 - cost : money0, 0]),
  ],
});
const herd = (lines: (string | null)[][], title: string, text: string): Scene => ({
  title, text, beats: lines.length,
  cast: [0, 1, 2].flatMap((i): Actor[] => [
    { id: `m${i}`, moose: i, at: (b) => at(18 + i * 32, 190, { s: lines[b]?.[i] ? 1.1 : 0.9 }) },
    { id: `b${i}`, kind: 'bubble', say: (b) => lines[b]?.[i] ?? '', at: (b) => at(18 + i * 32, i % 2 ? 78 : 104, { gone: !lines[b]?.[i], s: lines[b]?.[i] ? 1 : 0.4 }) },
  ]),
});
const PHASE = ['Help', 'Estates', 'Nobles', 'Promotions'];
const phases = (ids: [string, string, string], pay: [number, number][], text: string): Scene => ({
  title: 'Four phases, over and over', beats: 5, text,
  cast: [
    ...PHASE.map((p, i): Actor => ({ id: p, kind: 'box', say: p, at: (b) => at([10, 32, 55, 82][i]!, 34, { dim: b - 1 !== i, s: b - 1 === i ? 1.12 : 1 }) })),
    ...ids.map((card, i): Actor => ({ id: card, card, at: (b) => at(19 + i * 31, b - 1 === i ? 142 : 160, { dim: b > 0 && b - 1 !== i, r: b - 1 === i ? -4 : 0 }) })),
    ...ids.map((_, i): Actor => ({ id: `p${i}`, kind: 'big', say: 'PAYS', at: only(i + 1, 19 + i * 31, 142, { r: -10 }) })),
    { id: 'none', kind: 'big', say: 'NO PAY', at: only(4, 50, 150, { r: -8 }) },
    money((b) => pay.slice(0, b).reduce<[number, number]>((s, x) => [s[0] + x[0], s[1] + x[1]], [0, 0])),
  ],
});
const promote = (old: string, up: string, a: number, c: number, more: string): Scene => ({
  title: 'Promote things', beats: 4, text: `A dotted card replaces one you own, and you pay only the difference. ${more}`,
  cast: [
    { id: 'old', card: old, at: (b) => (b >= 3 ? at(20, 330, { r: -40, gone: true }) : b >= 2 ? at(28, 134) : at(28, 124)) }, { id: 'new', card: up, at: (b) => (b >= 3 ? at(28, 124, { r: -3 }) : at(74, 124)) },
    { id: 'sum', kind: 'big', say: `${c} − ${a} = ${c - a}`, at: only(1, 50, 244, {}, 9) }, { id: 'arrow', kind: 'big', say: '←', at: only(2, 51, 124) }, note('ok', 3, 74, 124, 'much better'),
    { id: 'purse', purse: (b) => [b >= 3 ? 20 - (c - a) : 20, 0], at: () => at(50, 290) },
  ],
});
const count = (rows: [string, string][], text: string): Scene => ({
  title: 'The final count', beats: rows.length + 1, text,
  cast: [...rows.map(([t, v], i): Actor => ({ id: t, kind: 'box', say: `${t}  ${v}`, at: from(i, 50, 40 + i * 46, { r: i % 2 ? 1 : -1 }) })), { id: 'win', kind: 'big', say: 'YOU WON. GROSS.', at: from(rows.length, 50, 262, { r: -4 }) }],
});

export const LESSONS: Record<Mode, Scene[]> = {
  paced: [
    goal(['samovar', 'barn', 'decaf']), buying(['shovel', 'opera', 'mid'], 5, 18, true),
    { title: 'Payday', beats: 4, text: 'After everyone has had two turns, the season ends. Every card you own pays you, every time. Six seasons in all.', cast: [
      ...['shovel', 'barn', 'decaf'].map((card, i): Actor => ({ id: card, card, at: (b) => at(19 + i * 31, b === i + 1 ? 104 : 140, { r: b === i + 1 ? -5 : 0 }) })),
      { id: 'big', kind: 'big', say: 'PAYDAY', at: () => at(50, 32, { r: -3 }) }, money((b) => [(b > 0 ? 3 : 0) + (b > 2 ? 4 : 0), b > 1 ? 2 : 0]),
    ] },
    promote('barn', 'wing', 8, 21, 'It has to be the same kind of card.'),
    { title: 'Leftovers get cheaper', beats: 4, text: 'Cards nobody bought cost 1 less each season, down to 3 less. Waiting is free, unless someone else grabs it.', cast: [
      { id: 'c', card: 'tsarina', cost: (b) => 22 - Math.min(3, b), at: (b) => at(50, 130, { r: b % 2 ? 3 : -3 }) }, note('n1', 1, 20, 90, '−1'), note('n2', 2, 80, 130, '−2'), note('n3', 3, 20, 190, '−3, last offer'),
    ] },
    count([['Prestige from paydays', '31'], ['3 for each different noble', '+12'], ['1 for every 10 rubles', '+2'], ['Each card left in your sleeve', '−4']], 'After six seasons, add it all up. Different nobles are worth extra. A sleeve full of plans is not.'),
  ],
  bitty: [
    goal(['samovar', 'barn', 'decaf']), buying(['shovel', 'opera', 'mid'], 5, 18, false),
    herd([[null, null, null], ['I’ll buy', null, null], [null, 'pass', null], [null, null, 'I’ll buy'], ['pass', 'out!', null], ['out!', 'out!', 'pass']], 'Pass, and you’re out', 'Turns go around until everyone has passed. Once you pass, you sit out the rest of the phase.'),
    phases(['samovar', 'barn', 'decaf'], [[4, 0], [0, 2], [4, 0], [0, 0]], 'Help, estates, nobles, promotions. When a phase ends, only that kind of card pays. Four seasons in all.'),
    promote('barn', 'wing', 8, 21, 'It then pays along with the kind it replaced.'),
    count([['Prestige from paydays', '18'], ['3 for each different noble', '+9'], ['1 for every 10 rubles', '+1'], ['Each card left in your sleeve', '−4']], 'After four seasons, add it all up. Different nobles are worth extra. A sleeve full of plans is not.'),
  ],
  og: [
    goal(['og-samovar', 'og-barn', 'og-buffer']), buying(['og-shovel', 'og-opera', 'og-mid'], 5, 25, false),
    herd([[null, null, null], ['pass', null, null], [null, 'I’ll buy', null], [null, null, 'pass'], ['wait, I’m back', null, null], [null, 'pass', null], [null, 'pass', 'pass'], ['pass', 'pass', 'pass']], 'Passing isn’t quitting', 'Pass now, and you can still act when your turn comes back. The phase ends when everyone passes in a row.'),
    phases(['og-samovar', 'og-barn', 'og-buffer'], [[3, 0], [0, 2], [4, 0], [0, 0]], 'Help, estates, nobles, promotions. You can buy anything in any phase, but when a phase ends, only that kind of card pays. Promotions pay nobody.'),
    { title: 'Always eight cards', beats: 5, text: 'After each phase, the table fills back up to eight. After promotions, leftovers slide down and cost 1 less. One more round and they’re gone.', cast: [
      { id: 'new', kind: 'note', say: 'new', at: () => at(9, 26) }, { id: 'old', kind: 'note', say: 'leftovers', at: () => at(13, 166) },
      ...['og-mid', 'og-barn', 'og-gift'].map((card, i): Actor => ({ id: card, card, cost: (b) => [7, 8, 13][i]! - (b >= 2 ? 1 : 0), at: (b) => (b >= 4 ? at(24 + i * 27, 360, { r: 30, gone: true }) : b >= 2 ? at(24 + i * 27, 230, { s: 0.8 }) : at(24 + i * 27, 92, { s: 0.8 })) })),
      ...['og-intern', 'og-watch', 'og-taster'].map((card, i): Actor => ({ id: card, card, at: from(3, 24 + i * 27, 92, { s: 0.8 }) })),
      { id: 'bye', kind: 'big', say: 'BYE', at: from(4, 50, 236, { r: -8 }) },
    ] },
    { title: 'Collect copies, save money', beats: 4, text: 'Every copy you already own makes the next one 1 cheaper. All discounts add up, but a card never costs less than 1.', cast: [
      ...[1, 2, 3].map((n): Actor => ({ id: `c${n}`, card: 'og-mid', cost: () => 8 - n, at: from(n - 1, 19 + (n - 1) * 31, 124, { r: n * 3 - 6 }) })), note('n1', 0, 19, 236, 'full price'), note('n2', 1, 50, 236, '1 off'), note('n3', 2, 81, 236, '2 off'), { id: 'x', kind: 'bubble', say: 'who needs three of him', at: from(3, 50, 24) },
    ] },
    { ...promote('og-barn', 'og-wing', 8, 19, 'Promotions can’t replace promotions.') },
    { title: 'Help has to match', beats: 4, text: 'Promoted help only replaces help with the same symbol. The Wig Powderer has a star, which matches all of them.', cast: [
      { id: 'a', card: 'og-samovar', at: () => at(20, 124) }, { id: 'b', card: 'og-butler', at: from(1, 50, 124) }, { id: 'c', card: 'og-powder', at: from(3, 80, 124, { r: 4 }) },
      { id: 'ok', kind: 'big', say: '✚ = ✚', at: from(2, 35, 244) }, { id: 'star', kind: 'big', say: '★', at: from(3, 80, 244) },
    ] },
    { title: 'Weird buildings', beats: 5, text: 'Some cards break the rules. Tap any card in a game to read what it does.', cast: [
      ...(['og-tower', 'og-tavern', 'og-closet', 'og-cardboard'] as const).map((card, i): Actor => ({ id: card, card, at: (b) => at(14 + i * 24, 110, { s: 0.85, dim: b > 0 && b - 1 !== i }) })),
      ...['Peek at a pile once a round. Buy it, sleeve it or toss it.', 'After estates pay, buy up to 5 prestige for 2 rubles each.', 'Hold four cards up your sleeve, not three.', 'Costs 2. Counts as 6 when you promote it.'].map((say, i): Actor => ({ id: `t${i}`, kind: 'box', say, at: only(i + 1, 50, 232) })),
    ] },
    { title: 'A pile runs out, and that’s it', beats: 5, text: 'When the last card of any pile hits the table, finish the round. Then the game is over. Usually that takes 6 to 10 rounds.', cast: [
      ...[0, 1, 2, 3].map((i): Actor => ({ id: `d${i}`, back: true, at: (b) => (i < b ? at(74, 120, { gone: true, r: 20 }) : at(28 + i * 2, 124 - i * 4)) })), { id: 'left', kind: 'big', say: (b) => `${Math.max(0, 4 - b)} left`, at: () => at(28, 238) },
      { id: 'last', card: 'og-tsarina', at: from(4, 72, 124, { r: 5 }) }, { id: 'n', kind: 'big', say: 'LAST ROUND', at: from(4, 72, 238, { r: -5 }) },
    ] },
    count([['Prestige so far', '52'], ['6 different nobles', '+21'], ['1 for every 10 rubles', '+1'], ['Each card left in your sleeve', '−5']], 'Different nobles add up fast: 1, 3, 6, 10, 15, 21, 28, 36, 45, then 55 for ten. Rubles break ties.'),
  ],
};

/** The same rules, for people who read. */
export const WRITTEN: Record<Mode, [string, string][]> = {
  paced: [
    ['Start', 'About 20 rubles each. Later seats get slightly different amounts, to keep it fair.'], ['A turn', 'Two actions. Each one is: buy a card, take a card into your sleeve for free, or play a card from your sleeve at full price. You can end early.'], ['A season', 'Two turns each. Then every card pays. The first seat moves on by one.'],
    ['Sleeve', 'Three cards at most.'], ['Promotions', 'Replace a card of the same kind. Pay the difference, at least 1.'], ['Leftovers', '1 cheaper each season, down to 3 cheaper.'], ['The end', 'After six seasons. Add 3 for each different noble and 1 for every 10 rubles. Lose 4 for each card in your sleeve. Rubles break ties.'],
  ],
  bitty: [
    ['Start', 'About 18 to 21 rubles each, depending on the seat.'], ['A turn', 'One action: buy, take a card into your sleeve, or play one from it. Or pass, and sit out the rest of the phase.'], ['A season', 'Four phases: help, estates, nobles, promotions. After each of the first three, that kind of card pays.'],
    ['Sleeve', 'Three cards at most.'], ['Promotions', 'Replace a card of the same kind, and pay out with that kind. Pay the difference, at least 1.'], ['Leftovers', '1 cheaper for one season, then gone.'], ['The end', 'After four seasons. Add 3 for each different noble and 1 for every 10 rubles. Lose 4 for each card in your sleeve. Rubles break ties.'],
  ],
  og: [
    ['Start', '25 rubles each. Two help cards per player on the table.'], ['A turn', 'One action: buy a card, take one into your sleeve for free, play one from your sleeve, or pass. You may act again after passing. The phase ends when everyone passes in a row.'],
    ['A round', 'Four phases: help, estates, nobles, promotions. Any card can be bought in any phase. After each of the first three, that kind of card pays. Each phase has its own first player, and that moves on by one every round.'],
    ['New cards', 'After each phase, cards of the next kind fill the table up to eight.'], ['Leftovers', 'After promotions, last round’s leftovers are thrown out. This round’s become the new leftovers, 1 cheaper.'],
    ['Discounts', '1 off for each copy you own. 1 off leftovers. 1 off estates with the Cousin in Construction. 1 off nobles with the Bribed Doorman. They all add up, on promotions too. You always pay at least 1.'],
    ['Promotions', 'Estate and noble promotions replace any card of that kind. Help promotions need the same symbol, or the Wig Powderer. You can’t replace a promotion.'], ['Sleeve', 'Three cards at most, or four with the Second Sleeve. Playing one costs the full price, minus your own discounts.'],
    ['Nosy Tower', 'Once a round, in the estates phase, draw the top card of any pile, but never the last one. Everyone sees it. Buy it, sleeve it or toss it. The tower pays nothing that round.'], ['Gossip Tavern', 'Right after estates pay, buy up to 5 prestige for 2 rubles each. Two taverns, up to 10.'],
    ['Box Seats, Tax Moose', 'Box Seats pay 1 ruble per noble when estates pay. The Tax Moose pays 1 ruble per help when nobles pay. Promoted ones count.'],
    ['The end', 'When the last card of any pile reaches the table, finish that round. Different nobles score 1, 3, 6, 10, 15, 21, 28, 36, 45, and 55 for ten or more. Add 1 for every 10 rubles. Lose 5 for each card in your sleeve. Rubles break ties.'],
  ],
};
