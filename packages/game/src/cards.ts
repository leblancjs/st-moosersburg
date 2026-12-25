export type Kind = 'help' | 'estate' | 'court' | 'promo';
export interface Card { id: string; kind: Kind; /** Promotions only: the kind of card they replace. */ on?: Exclude<Kind, 'promo'>; name: string; cost: number; /** Rubles each payday. */ pays: number; /** Prestige each payday. */ fame: number; /** Top and bottom meme text. */ cap: [string, string] }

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

const byId = new Map(CARDS.map((c) => [c.id, c]));
export function card(id: string): Card {
  const c = byId.get(id);
  if (!c) throw new Error(`Unknown card: ${id}`);
  return c;
}
