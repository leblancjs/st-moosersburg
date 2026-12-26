import { randomPortrait } from '@moose/moose';
import { DEFAULT_PREFS, type Me, type Prefs } from '@moose/shared';
import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema.ts';

export interface Env {
  DB: D1Database;
  BETTER_AUTH_SECRET: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  /** Brevo, when deployed. The key and the address are secrets, the name is in wrangler.jsonc. */
  BREVO_API_KEY?: string;
  EMAIL_FROM_ADDRESS?: string;
  EMAIL_FROM_NAME?: string;
  /** Mailpit, on your own computer. Wins over Brevo, so testing never uses up the allowance. */
  MAILPIT_URL?: string;
  /** Set by `npm run serve`. Turns off sign-in rate limits, since everyone arrives from the same address. */
  LOCAL?: string;
}
export const open = (env: Env) => drizzle(env.DB, { schema });
export type Db = ReturnType<typeof open>;
export type User = typeof schema.user.$inferSelect;
export type Later = (p: Promise<unknown>) => void;

const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const code = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ABC[b % ABC.length]).join('');
export const newId = () => code(14);
export const prefsOf = (u: { prefs: Partial<Prefs> | null }): Prefs => ({ ...DEFAULT_PREFS, ...u.prefs });
/** A user who has not drawn themselves yet still needs a face. Always the same one. */
export const faceOf = (u: Pick<User, 'id' | 'portrait'>) => { let s = [...u.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); return u.portrait ?? randomPortrait(() => ((s = (s * 48271) % 2147483647) / 2147483647)); };
export const meOf = (u: User, hasPassword: boolean): Me => ({ hasPassword, id: u.id, name: u.name, title: u.title, portrait: faceOf(u), email: u.isAnonymous ? null : u.email, guest: !!u.isAnonymous, drawn: !!u.portrait, friendCode: u.friendCode ?? '', prefs: prefsOf(u) });
