import { z } from 'zod';
import type { Happening, Level, Mode, View } from '@moose/game';

/* What the app and the server say to each other. */

export const PACES = {
  live: { name: 'Two minutes per turn', blurb: 'Everyone at once.', ms: 2 * 60_000 },
  hours: { name: 'Four hours per turn', blurb: 'Several turns a day. Good for a lunch rivalry.', ms: 4 * 3600_000 },
  day: { name: 'A day per turn', blurb: 'A few minutes at a time, over a few days.', ms: 24 * 3600_000 },
  none: { name: 'No limit', blurb: 'For patient families.', ms: null },
} as const;
export type Pace = keyof typeof PACES;

const portrait = z.object({ seed: z.number().int().positive().max(99_999), head: z.string(), eyes: z.string(), mouth: z.string(), ant: z.string(), hat: z.string(), neck: z.string(), flaw: z.string(), coat: z.string() });
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const prefsSchema = z.object({ turn: z.boolean(), nudge: z.enum(['0', '2', '4']), invite: z.boolean(), ended: z.boolean(), honks: z.boolean(), quiet: z.boolean(), from: clock, to: clock, tz: z.string().max(60), sound: z.boolean(), confirm: z.boolean(), motion: z.enum(['full', 'calm', 'none']) });
export type Prefs = z.infer<typeof prefsSchema>;
export const DEFAULT_PREFS: Prefs = { turn: true, nudge: '4', invite: true, ended: true, honks: false, quiet: true, from: '22:00', to: '08:00', tz: 'UTC', sound: true, confirm: false, motion: 'full' };

const name = z.string().trim().min(1, 'You need a name. Even a bad one.').max(16);
const mode = z.enum(['paced', 'bitty', 'og']) satisfies z.ZodType<Mode>;
const level = z.enum(['random', 'basic', 'sharp']) satisfies z.ZodType<Level>;
export const meSchema = z.object({ name, title: z.string().trim().max(28), portrait, prefs: prefsSchema }).partial();
export const newGameSchema = z.object({ name: z.string().trim().min(1).max(28), seats: z.number().int().min(2).max(4), mode, pace: z.enum(['live', 'hours', 'day', 'none']), again: z.boolean(), fillBots: z.boolean(), level });
export const soloSchema = z.object({ bots: z.number().int().min(1).max(3), level, mode });
const id = z.string().min(1).max(40);
export const moveSchema = z.object({ v: z.number().int().min(0), move: z.discriminatedUnion('do', [z.object({ do: z.literal('buy'), key: id, over: id.optional() }), z.object({ do: z.literal('keep'), key: id }), z.object({ do: z.literal('play'), id, over: id.optional() }), z.object({ do: z.literal('end') }), z.object({ do: z.literal('peek'), pile: z.enum(['help', 'estate', 'court', 'promo']) }), z.object({ do: z.literal('toss') }), z.object({ do: z.literal('points'), n: z.number().int().min(0).max(10) })]) });
export const PASSWORD = { min: 8, max: 128 };
export const passwordSchema = z.object({ current: z.string().max(PASSWORD.max).optional(), password: z.string().min(PASSWORD.min, `At least ${PASSWORD.min} characters.`).max(PASSWORD.max, 'Too long. Calm down.') });
export const joinSchema = z.object({ code: z.string().trim().toUpperCase().max(12) });
export const pushSchema = z.object({ endpoint: z.url({ protocol: /^https$/ }).max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) });
export type NewGame = z.infer<typeof newGameSchema>;
export type Solo = z.infer<typeof soloSchema>;

export type Portrait = z.infer<typeof portrait>;
export interface Person { name: string; title: string; portrait: Portrait }
export interface Me extends Person { id: string; email: string | null; guest: boolean; hasPassword: boolean; drawn: boolean; friendCode: string; prefs: Prefs }
export interface SeatInfo extends Person { bot: Level | null; userId: string | null }
export interface GameSummary { id: string; name: string; code: string; status: 'lobby' | 'active' | 'done'; seats: SeatInfo[]; you: number; season: number; /** Null when nobody knows yet. */ of: number | null; now: number | null; deadline: number | null; winner: number | null; margin: number; updatedAt: number }
/** One thing that happened, and the table right after it. */
export interface Frame { happening: Happening; view: View }
export interface GameDetail extends GameSummary {
  v: number; size: number; mode: Mode; pace: Pace; again: boolean; fillBots: boolean; level: Level; host: boolean; view: View | null;
  /** What happened since the version you asked about, oldest first. */ frames: Frame[];
  honk: { seat: number; text: string; at: number } | null; nextId: string | null; nextAt: number | null;
}
export interface Friend extends Person { id: string; seenAt: number }
export interface Home { games: GameSummary[]; invites: { id: string; code: string; name: string; from: string }[] }
export interface InvitePreview { name: string; host: Person; seats: Person[]; size: number; mode: Mode; pace: Pace; open: boolean; member: boolean; id: string }
export interface Config { pushKey: string | null; email: boolean }
