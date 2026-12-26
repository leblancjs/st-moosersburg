import { buildPushPayload } from '@block65/webcrypto-web-push';
import type { Prefs } from '@moose/shared';
import { eq } from 'drizzle-orm';
import { open, prefsOf, type Env, type User } from './env.ts';
import { push } from './schema.ts';

export interface Alert { title: string; body: string; url: string; /** A newer alert with the same tag replaces the old one. */ tag: string }

function minutesNow(tz: string, at: number) {
  let f: Intl.DateTimeFormat;
  try { f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch { f = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  return toMinutes(f.format(at));
}
const toMinutes = (hm: string) => { const [h, m] = hm.split(':').map(Number); return h! * 60 + m!; };

/** The first moment at or after `at` that is outside this person's quiet hours. */
export function afterQuiet(p: Prefs, at: number): number {
  if (!p.quiet) return at;
  const now = minutesNow(p.tz, at), from = toMinutes(p.from), to = toMinutes(p.to);
  const quiet = from <= to ? now >= from && now < to : now >= from || now < to;
  return quiet ? at + ((to - now + 1440) % 1440) * 60_000 : at;
}

export const canPush = (env: Env) => !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);

/** Sends to every device this person allowed. Returns how many accepted it. */
export async function ring(env: Env, userId: string, alert: Alert): Promise<number> {
  if (!canPush(env)) return 0;
  const db = open(env), subs = await db.select().from(push).where(eq(push.userId, userId));
  const vapid = { subject: env.VAPID_SUBJECT ?? 'https://github.com/leblancjs/st-moosersburg', publicKey: env.VAPID_PUBLIC_KEY!, privateKey: env.VAPID_PRIVATE_KEY! };
  const sent = await Promise.all(subs.map(async (s) => {
    try {
      const init = await buildPushPayload({ data: { ...alert }, options: { ttl: 6 * 3600, urgency: 'high' } }, { endpoint: s.endpoint, expirationTime: null, keys: { p256dh: s.p256dh, auth: s.auth } }, vapid);
      const res = await fetch(s.endpoint, init as RequestInit);
      if (res.status === 404 || res.status === 410) await db.delete(push).where(eq(push.endpoint, s.endpoint));
      else if (!res.ok) console.warn('Push refused', res.status, await res.text());
      return res.ok;
    } catch (e) { console.warn('Push failed', e); return false; }
  }));
  return sent.filter(Boolean).length;
}

/** For news that can wait or be skipped: dropped during quiet hours. */
export async function tell(env: Env, to: User, kind: 'invite' | 'ended' | 'honks', alert: Alert) {
  const p = prefsOf(to), now = Date.now();
  if (p[kind] && afterQuiet(p, now) === now) await ring(env, to.id, alert);
}
