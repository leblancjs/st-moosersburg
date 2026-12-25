import type { Art } from './index.ts';

/** Everything a player can get wrong about their own face. An empty id means "none". */
export const PARTS = {
  head: { label: 'Head', options: {potato: 'Potato', long: 'Long', wide: 'Wide', brick: 'Brick', egg: 'Egg', side: 'Side view'} },
  eyes: { label: 'Eyes', options: {dead: 'Dead inside', wired: 'Wired', wonky: 'Wonky', judge: 'Judging', cry: 'Crying', sleep: 'Asleep', angry: 'Angry', swirl: 'Mushrooms', baby: 'Baby', dots: 'Two dots'} },
  mouth: { label: 'Mouth', options: {flat: 'Nope', human: 'Human teeth', smug: 'Smug', scream: 'AAAAA', lips: 'Lips', wobble: 'Wobble', drool: 'Drool', tiny: 'Tiny'} },
  ant: { label: 'Antlers', options: {palm: 'Normal-ish', mitten: 'Mittens', sad: 'Sad', twig: 'Twigs', fork: 'Forks', wifi: 'Wi-Fi', stub: 'Stubs'} },
  hat: { label: 'Hat', options: {none: 'None', crown: 'Crown', wig: 'Wig', tower: 'Bigger wig', bicorne: 'Napoleon', nightcap: 'Nightcap', frog: 'Frog', mushroom: 'Mushroom', feather: 'Fancy', cap: 'Cap'} },
  neck: { label: 'Neck', options: {none: 'None', ruff: 'Coffee filter', pearls: 'Pearls', bow: 'Bow', medal: '6th place'} },
  flaw: { label: 'What’s wrong with it', options: {none: 'Nothing (lie)', stache: 'Moustache', mono: 'Monocle', flies: 'Flies', wart: 'Wart', hair: 'Nose hair', sweat: 'Sweating'} },
  coat: { label: 'Coat', options: {hatch: 'Scribbles', black: 'Black', fur: 'Expensive', buttons: 'Buttons', none: 'Forgot'} },
} as const;

export type Part = keyof typeof PARTS;
export type Portrait = Record<Part, string> & { seed: number };

const pick = <T>(a: T[], r: () => number) => a[Math.floor(r() * a.length)]!;
export function randomPortrait(r: () => number = Math.random): Portrait {
  const p = { seed: 1 + Math.floor(r() * 9999) } as Portrait;
  for (const k of Object.keys(PARTS) as Part[]) p[k] = pick(Object.keys(PARTS[k].options), r);
  return p;
}
export function isPortrait(x: unknown): x is Portrait {
  if (!x || typeof x !== 'object') return false;
  const p = x as Portrait;
  return Number.isInteger(p.seed) && p.seed > 0 && p.seed < 1e5 && (Object.keys(PARTS) as Part[]).every((k) => Object.hasOwn(PARTS[k].options, p[k]));
}
export function portraitArt(p: Portrait): Art {
  const none = (v: string) => (v === 'none' ? undefined : v);
  return { seed: p.seed, head: p.head, eyes: p.eyes, mouth: p.mouth, ant: p.ant, coat: p.coat, hat: none(p.hat), neck: none(p.neck), extra: p.flaw === 'none' ? [] : [p.flaw], antK: ['tower', 'crown'].includes(p.hat) ? 0.82 : 1 };
}

/** The computer players. */
export const BOTS: { name: string; title: string; portrait: Portrait }[] = [
  { name: 'Lord Beepington', title: 'Runs on hay', portrait: {head: 'potato', eyes: 'load', mouth: 'lips', ant: 'wifi', hat: 'tower', neck: 'pearls', flaw: 'none', coat: 'black', seed: 31} },
  { name: 'Duchess Ctrl-Alt', title: 'Have you tried turning it off', portrait: {head: 'egg', eyes: 'judge', mouth: 'human', ant: 'palm', hat: 'none', neck: 'bow', flaw: 'sweat', coat: 'buttons', seed: 12} },
  { name: 'Baron von Printer', title: 'Out of ink', portrait: {head: 'brick', eyes: 'wired', mouth: 'smug', ant: 'fork', hat: 'frog', neck: 'ruff', flaw: 'none', coat: 'hatch', seed: 77} },
];
