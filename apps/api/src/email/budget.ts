import type { Env } from '../env.ts';

/* Brevo's free plan sends 300 emails a day, for everyone together. These limits keep one bored person from using them all. */
const HOUR = 3_600_000;
export const LIMITS = { address: 5, visitor: 20, day: 280 };

/** Counts one more use of a key. False once it is over its limit. */
async function take(env: Env, key: string, max: number, ms: number, now: number) {
  const row = await env.DB.prepare('insert into mail_limit (key, count, until) values (?1, 1, ?2) on conflict (key) do update set count = case when until <= ?3 then 1 else count + 1 end, until = case when until <= ?3 then excluded.until else until end returning count').bind(key, now + ms, now).first<{ count: number }>();
  return row!.count <= max;
}
/** A visitor on IPv6 owns a whole /64, so that counts as one. */
export function network(ip: string) {
  if (!ip.includes(':')) return ip;
  const [a = '', b] = ip.split('::'), head = a.split(':'), tail = b ? b.split(':') : [];
  return (b === undefined ? head : [...head, ...Array<string>(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail]).slice(0, 4).map((x) => x || '0').join(':');
}
/** May we send one more? Never looks at whether the address has an account, so the answer gives nothing away. */
export async function mayEmail(env: Env, to: string, ip: string | null, now = Date.now()): Promise<'yes' | 'slow down' | 'full'> {
  /* On your own computer everyone shares one address, and Mailpit has no allowance. */
  const local = env.LOCAL === 'true';
  if (ip && !local && !(await take(env, `ip:${network(ip)}`, LIMITS.visitor, HOUR, now))) return 'slow down';
  if (!(await take(env, `to:${to.trim().toLowerCase()}`, LIMITS.address, HOUR, now))) return 'slow down';
  if (!local && !(await take(env, 'day', LIMITS.day, 24 * HOUR, now))) return 'full';
  return 'yes';
}
