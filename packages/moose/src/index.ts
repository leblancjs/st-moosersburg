import { paint } from './sketch.ts';
import { ART } from './art.ts';
import { portraitArt, type Portrait } from './portrait.ts';

/** Drawing instructions. Either a moose (head, eyes, mouth...) or a building. */
export interface Art {
  build?: string; head?: string; eyes?: string; mouth?: string; ant?: string; antR?: string; antK?: number; lop?: number;
  hat?: string; neck?: string; medal?: string; coat?: string; nose?: number; extra?: string[]; note?: unknown[];
  /** Personality: how it moves. */ act?: string; paper?: string; seed?: number;
}
export interface PaintOptions { /** White paper behind the drawing. */ frame?: boolean; /** One take only, no movement. */ still?: boolean }

export const drawArt = (art: Art, o: PaintOptions = {}): string => paint(art, o);
export const drawCard = (id: string, o: PaintOptions = {}): string => drawArt(ART[id.replace(/^og-/, '')] ?? {}, o);
export const drawPortrait = (p: Portrait, o: PaintOptions = {}): string => drawArt(portraitArt(p), o);
export { ART };
export * from './portrait.ts';
