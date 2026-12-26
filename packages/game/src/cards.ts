export type Kind = 'help' | 'estate' | 'court' | 'promo';
export interface Card { id: string; kind: Kind; /** Promotions only: the kind of card they replace. */ on?: Exclude<Kind, 'promo'>; name: string; cost: number; /** Rubles each payday. */ pays: number; /** Prestige each payday. */ fame: number; /** Top and bottom meme text. */ cap: [string, string];
  /** OG deck only: how many are in the pile. */ copies?: number; /** OG help only: which help it can replace, or be replaced by. */ mark?: Mark; /** What it counts for when replaced, if not its cost. */ swap?: number; perk?: Perk }
export type Mark = '◆' | '●' | '▲' | '■' | '✚' | '★';
/** What a special card does. `tag` fits on a small card, `text` explains it. */
export interface Perk { is: 'wild' | 'estates' | 'nobles' | 'points' | 'sleeve' | 'fake' | 'peek' | 'perNoble' | 'perHelp'; tag: string; text: string }

export const KINDS: Record<Kind, { name: string; many: string; blurb: string }> = {
  help: { name: 'Help', many: 'Help', blurb: 'Cheap, and they pay you rubles every payday. Hire early.' },
  estate: { name: 'Estate', many: 'Estates', blurb: 'They give prestige every payday. The earlier you buy, the longer they pay.' },
  court: { name: 'Noble', many: 'Nobles', blurb: 'A bit of both. Each different noble is worth 3 more prestige at the end.' },
  promo: { name: 'Promotion', many: 'Promotions', blurb: 'Trade in a card you own and pay only the difference.' },
};

export const CARDS: Card[] = [
  { id: 'intern', kind: 'help', name: 'Unpaid Intern', cost: 4, pays: 2, fame: 0, cap: ['PAID IN', 'EXPOSURE'] },
  { id: 'shovel', kind: 'help', name: 'Snow Shoveller', cost: 5, pays: 3, fame: 0, cap: ['STILL', 'SNOWING'] },
  { id: 'powder', kind: 'help', name: 'Wig Powderer', cost: 6, pays: 3, fame: 0, cap: ['IT’S FLOUR', 'ALWAYS WAS'] },
  { id: 'samovar', kind: 'help', name: 'Samovar Lady', cost: 7, pays: 4, fame: 0, cap: ['YOU WILL', 'HAVE TEA'] },
  { id: 'taster', kind: 'help', name: 'Mushroom Taster', cost: 5, pays: 3, fame: 0, cap: ['THIS ONE’S FINE', 'WHO SAID THAT'] },
  { id: 'watch', kind: 'help', name: 'Night Watchmoose', cost: 3, pays: 2, fame: 0, cap: ['ZERO INCIDENTS', 'NOTICED'] },
  { id: 'outhouse', kind: 'estate', name: 'Gilded Outhouse', cost: 5, pays: 0, fame: 1, cap: ['THE ORIGINAL', 'THRONE ROOM'] },
  { id: 'barn', kind: 'estate', name: 'Suspicious Barn', cost: 8, pays: 0, fame: 2, cap: ['DO NOT ASK', 'ABOUT THE BARN'] },
  { id: 'bath', kind: 'estate', name: 'Lukewarm Bathhouse', cost: 10, pays: 1, fame: 2, cap: ['TEMPERATURE:', 'YES'] },
  { id: 'hermit', kind: 'estate', name: 'Hermitage (Occupied)', cost: 12, pays: 0, fame: 3, cap: ['COMES WITH', 'A GUY'] },
  { id: 'opera', kind: 'estate', name: 'Bog Opera House', cost: 15, pays: 0, fame: 4, cap: ['SINKS WHEN', 'THEY SING'] },
  { id: 'cathedral', kind: 'estate', name: 'Unfinished Cathedral', cost: 19, pays: 0, fame: 5, cap: ['90% DONE', 'SINCE 1703'] },
  { id: 'heir', kind: 'court', name: 'The Heir, Aged Four', cost: 5, pays: 1, fame: 0, cap: ['I AM FOUR', 'THIS IS MY ARMY'] },
  { id: 'mid', kind: 'court', name: 'Archduke of Mid', cost: 7, pays: 2, fame: 0, cap: ['HE WAS', 'THERE'] },
  { id: 'sideye', kind: 'court', name: 'Countess Sideye', cost: 9, pays: 1, fame: 1, cap: ['SAW IT', 'TOLD EVERYONE'] },
  { id: 'regret', kind: 'court', name: 'Prince Regretsky', cost: 10, pays: 2, fame: 1, cap: ['TEXTED HIS', 'EX-DUCHY AGAIN'] },
  { id: 'decaf', kind: 'court', name: 'Count Decaf', cost: 11, pays: 4, fame: 0, cap: ['IT WAS DECAF', 'THE WHOLE TIME'] },
  { id: 'nope', kind: 'court', name: 'Duke of Nope', cost: 12, pays: 1, fame: 2, cap: ['COUNTER-OFFER', 'NO'] },
  { id: 'buffer', kind: 'court', name: 'Viscount Buffering', cost: 13, pays: 3, fame: 1, cap: ['MY OPINION IS', 'LOADING'] },
  { id: 'seen', kind: 'court', name: 'Dowager Seen-at-2:14', cost: 14, pays: 2, fame: 2, cap: ['READ 2:14', 'NO COMMENT'] },
  { id: 'baron', kind: 'court', name: 'Baron von Mooseache', cost: 16, pays: 3, fame: 2, cap: ['IT HAS ITS', 'OWN BEDROOM'] },
  { id: 'reply', kind: 'court', name: 'Lady Reply-All', cost: 17, pays: 1, fame: 3, cap: ['PER MY', 'LAST LETTER'] },
  { id: 'chonk', kind: 'court', name: 'Grand Duchess Chonk', cost: 19, pays: 2, fame: 4, cap: ['SMALL FACE', 'BIG PLANS'] },
  { id: 'tsarina', kind: 'court', name: 'Tsarina the Adequate', cost: 22, pays: 3, fame: 5, cap: ['MEETS', 'EXPECTATIONS'] },
  { id: 'butler', kind: 'promo', on: 'help', name: 'Butler With Opinions', cost: 11, pays: 6, fame: 0, cap: ['DINNER IS SERVED', 'UNFORTUNATELY'] },
  { id: 'union', kind: 'promo', on: 'help', name: 'Union Representative', cost: 14, pays: 7, fame: 1, cap: ['I READ THE', 'WHOLE HANDBOOK'] },
  { id: 'gift', kind: 'promo', on: 'estate', name: 'Exit Through Gift Shop', cost: 14, pays: 3, fame: 3, cap: ['EXIT THROUGH', 'YOUR WALLET'] },
  { id: 'wing', kind: 'promo', on: 'estate', name: 'Unnecessary East Wing', cost: 21, pays: 0, fame: 7, cap: ['NOBODY ASKED', 'FOR THIS'] },
  { id: 'title', kind: 'promo', on: 'court', name: 'Title Bought Online', cost: 15, pays: 3, fame: 3, cap: ['100% REAL', 'LORD'] },
  { id: 'wedding', kind: 'promo', on: 'court', name: 'Strategic Wedding', cost: 23, pays: 4, fame: 6, cap: ['WE MET', 'AT THE TREATY'] },
];

type Row = [id: string, name: string, copies: number, cost: number, pays: number, fame: number, top: string, bottom: string, more?: Partial<Card>];
const deck = (kind: Kind, rows: Row[], on?: Card['on']): Card[] => rows.map(([id, name, copies, cost, pays, fame, top, bottom, more]) => ({ id: `og-${id}`, kind, ...(on ? { on } : {}), name, cost, pays, fame, cap: [top, bottom], copies, ...more }));
/** The OG deck. Costs, income and copies follow the first edition of the classic. Names and faces are our fault. */
export const OG_CARDS: Card[] = [
  ...deck('help', [
    ['intern', 'Unpaid Intern', 6, 3, 3, 0, 'PAID IN', 'EXPOSURE', { mark: '◆' }],
    ['watch', 'Night Watchmoose', 6, 4, 3, 0, 'ZERO INCIDENTS', 'NOTICED', { mark: '●' }],
    ['shovel', 'Snow Shoveller', 6, 5, 3, 0, 'STILL', 'SNOWING', { mark: '▲' }],
    ['taster', 'Mushroom Taster', 6, 6, 3, 0, 'THIS ONE’S FINE', 'WHO SAID THAT', { mark: '■' }],
    ['samovar', 'Samovar Lady', 6, 7, 3, 0, 'YOU WILL', 'HAVE TEA', { mark: '✚' }],
    ['powder', 'Wig Powderer', 1, 8, 3, 0, 'IT’S FLOUR', 'ALWAYS WAS', { mark: '★', perk: { is: 'wild', tag: 'any', text: 'Can become any help promotion.' } }],
  ]),
  ...deck('estate', [
    ['tavern', 'Gossip Tavern', 2, 1, 0, 0, 'HEARD IT', 'FROM A CHAIR', { perk: { is: 'points', tag: '2₽ = ★', text: 'After estates pay, buy up to 5 prestige for 2 rubles each.' } }],
    ['closet', 'Second Sleeve', 1, 2, 0, 0, 'WHY STOP', 'AT ONE', { perk: { is: 'sleeve', tag: 'holds 4', text: 'Hold 4 cards up your sleeve instead of 3.' } }],
    ['cardboard', 'Cardboard Palace', 1, 2, 0, 0, 'DO NOT', 'LEAN ON IT', { swap: 6, perk: { is: 'fake', tag: 'counts 6', text: 'Costs 2. Counts as 6 when you promote it.' } }],
    ['outhouse', 'Gilded Outhouse', 5, 5, 0, 1, 'THE ORIGINAL', 'THRONE ROOM'],
    ['tower', 'Nosy Tower', 2, 6, 0, 1, 'JUST LOOKING', 'AT YOU', { perk: { is: 'peek', tag: 'peek', text: 'Once a round, in the estates phase: draw the top card of any pile. Buy it, sleeve it or toss it. The tower then pays nothing this round.' } }],
    ['barn', 'Suspicious Barn', 5, 8, 0, 2, 'DO NOT ASK', 'ABOUT THE BARN'],
    ['bath', 'Lukewarm Bathhouse', 3, 11, 0, 3, 'TEMPERATURE:', 'YES'],
    ['hermit', 'Hermitage (Occupied)', 3, 14, 0, 4, 'COMES WITH', 'A GUY'],
    ['opera', 'Bog Opera House', 3, 17, 0, 5, 'SINKS WHEN', 'THEY SING'],
    ['cathedral', 'Unfinished Cathedral', 2, 20, 0, 6, '90% DONE', 'SINCE 1703'],
    ['uni', 'University of Mud', 1, 23, 0, 7, 'I HAVE A', 'MASTER’S IN IT'],
  ]),
  ...deck('court', [
    ['heir', 'The Heir, Aged Four', 6, 4, 1, 0, 'I AM FOUR', 'THIS IS MY ARMY'],
    ['mid', 'Archduke of Mid', 5, 7, 2, 0, 'HE WAS', 'THERE'],
    ['sideye', 'Countess Sideye', 5, 10, 3, 0, 'SAW IT', 'TOLD EVERYONE'],
    ['buffer', 'Viscount Buffering', 4, 12, 4, 0, 'MY OPINION IS', 'LOADING'],
    ['nope', 'Duke of Nope', 3, 14, 4, 1, 'COUNTER-OFFER', 'NO'],
    ['baron', 'Baron von Mooseache', 2, 16, 5, 2, 'IT HAS ITS', 'OWN BEDROOM'],
    ['chonk', 'Grand Duchess Chonk', 2, 18, 6, 3, 'SMALL FACE', 'BIG PLANS'],
  ]),
  ...deck('promo', [
    ['cousin', 'Cousin in Construction', 1, 4, 3, 0, 'IT’S LEVEL', 'IF YOU TILT', { mark: '◆', perk: { is: 'estates', tag: '−1 estates', text: 'Estates cost you 1 less, promotions included.' } }],
    ['doorman', 'Bribed Doorman', 1, 6, 3, 0, 'ONE RUBLE', 'AND YOU’RE A LORD', { mark: '●', perk: { is: 'nobles', tag: '−1 nobles', text: 'Nobles cost you 1 less, promotions included.' } }],
    ['union', 'Union Representative', 2, 8, 6, 0, 'I READ THE', 'WHOLE HANDBOOK', { mark: '▲' }],
    ['truffle', 'Truffle Influencer', 3, 10, 3, 2, 'SMASH THAT', 'MUSHROOM', { mark: '■' }],
    ['butler', 'Butler With Opinions', 3, 12, 6, 1, 'DINNER IS SERVED', 'UNFORTUNATELY', { mark: '✚' }],
  ], 'help'),
  ...deck('promo', [
    ['box', 'Box Seats', 1, 10, 0, 0, 'THERE’S A PLAY?', 'WHERE', { perk: { is: 'perNoble', tag: '1₽ / noble', text: 'When estates pay: 1 ruble for each noble you own.' } }],
    ['gift', 'Exit Through Gift Shop', 1, 13, 5, 1, 'EXIT THROUGH', 'YOUR WALLET'],
    ['fountain', 'Fountain, Leaking', 1, 14, 4, 2, 'IT’S SUPPOSED', 'TO DO THAT'],
    ['chapel', 'Second, Smaller Cathedral', 1, 15, 3, 3, 'WE HAD', 'LEFTOVER DOME'],
    ['ballroom', 'Carpeted Ballroom', 1, 16, 2, 4, 'ZERO DANCING', 'MUCH STATIC'],
    ['harbour', 'Landlocked Harbour', 1, 16, 5, 2, 'WATER ARRIVES', 'TUESDAY'],
    ['maze', 'Hedge Maze, No Exit', 1, 17, 1, 5, 'DAY 4', 'I EAT THE WALLS'],
    ['museum', 'Museum of Antlers', 1, 17, 4, 3, 'PLEASE DO NOT', 'WEAR THE ART'],
    ['moat', 'Heated Moat', 1, 18, 3, 4, 'IT’S A MOAT', 'IT’S A SPA'],
    ['wing', 'Unnecessary East Wing', 1, 19, 2, 5, 'NOBODY ASKED', 'FOR THIS'],
  ], 'estate'),
  ...deck('promo', [
    ['saint', 'Self-Appointed Saint', 1, 6, 1, 1, 'HOLIER THAN', 'MOST CHEESE'],
    ['title', 'Title Bought Online', 1, 8, 0, 2, '100% REAL', 'LORD'],
    ['decaf', 'Count Decaf', 1, 8, 4, 0, 'IT WAS DECAF', 'THE WHOLE TIME'],
    ['regret', 'Prince Regretsky', 1, 10, 5, 0, 'TEXTED HIS', 'EX-DUCHY AGAIN'],
    ['reply', 'Lady Reply-All', 1, 12, 2, 2, 'PER MY', 'LAST LETTER'],
    ['seen', 'Dowager Seen-at-2:14', 1, 16, 0, 4, 'READ 2:14', 'NO COMMENT'],
    ['tax', 'Royal Tax Moose', 1, 17, 0, 0, 'NICE ANTLERS', 'THAT’S EXTRA', { perk: { is: 'perHelp', tag: '1₽ / help', text: 'When nobles pay: 1 ruble for each help you own.' } }],
    ['admiral', 'Admiral of the Pond', 1, 18, 3, 3, 'UNDEFEATED', 'VS. DUCKS'],
    ['wedding', 'Strategic Wedding', 1, 20, 2, 4, 'WE MET', 'AT THE TREATY'],
    ['tsarina', 'Tsarina the Adequate', 1, 24, 0, 6, 'MEETS', 'EXPECTATIONS'],
  ], 'court'),
];

const byId = new Map([...CARDS, ...OG_CARDS].map((c) => [c.id, c]));
export function card(id: string): Card {
  const c = byId.get(id);
  if (!c) throw new Error(`Unknown card: ${id}`);
  return c;
}
