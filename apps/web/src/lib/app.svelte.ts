import type { Config, Me, Prefs } from '@moose/shared';
import { ApiError, api, messageOf } from './api.ts';

/** Who is playing, and the one line of text at the bottom of the screen. */
class App {
  me = $state.raw<Me | null>(null);
  config = $state.raw<Config | null>(null);
  toast = $state('');
  /** Android and desktop browsers hand us their install prompt. */
  installer = $state.raw<{ prompt(): Promise<unknown> } | null>(null);
  #timer: ReturnType<typeof setTimeout> | undefined;

  async load() {
    this.config ??= await api<Config>('/config');
    try { this.me = await api<Me>('/me'); } catch (e) { if (!(e instanceof ApiError) || e.status !== 401) throw e; this.me = null; }
    return this.me;
  }
  /** Signs in as a guest if nobody is signed in. */
  async anyone(): Promise<Me> {
    if (!this.me) { await api('/auth/sign-in/anonymous', {}); await this.load(); }
    return this.me!;
  }
  async save(change: Partial<Pick<Me, 'name' | 'title' | 'portrait' | 'prefs'>>) { this.me = await api<Me>('/me', change, 'PATCH'); }
  async pref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    if (!this.me) return;
    const before = this.me;
    this.me = { ...before, prefs: { ...before.prefs, [key]: value } };
    try { await this.save({ prefs: this.me.prefs }); } catch (e) { this.me = before; this.say(messageOf(e)); }
  }
  say(text: string) { this.toast = text; clearTimeout(this.#timer); this.#timer = setTimeout(() => (this.toast = ''), 3000); }
  get still() { return this.me?.prefs.motion === 'none' || matchMedia('(prefers-reduced-motion: reduce)').matches; }
}
export const app = new App();
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function timeLeft(until: number, now = Date.now()) {
  const m = Math.max(0, Math.ceil((until - now) / 60_000));
  return m < 1 ? 'no time' : m < 60 ? count(m, 'minute') : m < 48 * 60 ? count(Math.round(m / 60), 'hour') : count(Math.round(m / 1440), 'day');
}
export const ago = (at: number) => { const ms = Date.now() - at; return ms < 6 * 60_000 ? 'Here now' : ms > 60 * 864e5 ? 'Not seen in ages' : `Seen ${timeLeft(at + 2 * ms, Date.now())} ago`; };

export async function share(url: string, text: string) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ url, text }); } catch { /* They changed their mind. */ } return; }
  try { await navigator.clipboard.writeText(url); app.say('Link copied.'); } catch { app.say(url); }
}
