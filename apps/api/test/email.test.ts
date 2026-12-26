import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LIMITS, mayEmail, network } from '../src/email/budget.ts';
import { canEmail, sendEmail } from '../src/email/send.ts';
import { SignInCode } from '../src/email/templates.tsx';
import type { Env } from '../src/env.ts';

const brevo = { BREVO_API_KEY: 'key-very-secret', EMAIL_FROM_ADDRESS: 'me@gmail.example', EMAIL_FROM_NAME: 'Moose' } as Env;
const go = (env = brevo) => sendEmail(env, 'jo@example.com', '123456 is your moose code', SignInCode({ origin: 'https://moose.workers.dev', code: '123456' }));
const net = vi.fn<typeof fetch>();
beforeEach(() => { vi.stubGlobal('fetch', net); }); afterEach(() => { vi.unstubAllGlobals(); net.mockReset(); });
const says = (status: number, body: unknown) => net.mockImplementation(async () => new Response(JSON.stringify(body), { status }));

describe('sending', () => {
  it('asks Brevo the way it wants to be asked', async () => {
    says(201, { messageId: '<1@x>' }); await go();
    const [url, o] = net.mock.calls[0]!, h = new Headers(o!.headers), b = JSON.parse(o!.body as string);
    expect(url).toBe('https://api.brevo.com/v3/smtp/email'); expect(o!.method).toBe('POST'); expect(h.get('api-key')).toBe('key-very-secret'); expect(h.get('accept')).toBe('application/json'); expect(h.get('content-type')).toBe('application/json');
    expect(b).toMatchObject({ sender: { name: 'Moose', email: 'me@gmail.example' }, to: [{ email: 'jo@example.com' }], subject: '123456 is your moose code' });
    expect(b.htmlContent).toContain('123456'); expect(b.textContent).toContain('123456'); expect(b.textContent).not.toContain('<');
    expect(b.htmlContent).not.toMatch(/<a\s/); /* Nothing for click tracking to rewrite. */
  });
  it.each([[401, { code: 'unauthorized', message: 'Key not found' }, 'Brevo refused, 401: unauthorized: Key not found'], [429, { code: 'too_many_requests' }, 'Brevo refused, 429: too_many_requests'], [402, { code: 'not_enough_credits', message: 'No credits' }, 'Brevo refused, 402: not_enough_credits: No credits'], [400, { code: 'invalid_parameter', message: 'jo@example.com is bad' }, 'Brevo refused, 400: invalid_parameter: (address) is bad'], [500, 'oops', 'Brevo refused, 500']])('fails once, out loud and without secrets on %i', async (status, body, text) => {
    says(status, body); const e = await go().catch((x: Error) => x) as Error;
    expect(e.message).toBe(text); expect(`${e.message}${e.stack}`).not.toMatch(/jo@example|123456|very-secret/); expect(net).toHaveBeenCalledTimes(1);
  });
  it('fails when the network does, without trying twice', async () => {
    net.mockRejectedValue(new TypeError('fetch failed')); await expect(go()).rejects.toThrow('Could not reach Brevo.');
    net.mockRejectedValue(new DOMException('slow', 'TimeoutError')); await expect(go()).rejects.toThrow('Brevo did not answer in time.'); expect(net).toHaveBeenCalledTimes(2);
  });
  it('never touches Brevo while Mailpit is there', async () => { says(200, { ID: 'x' }); await go({ ...brevo, MAILPIT_URL: 'http://mail' } as Env); expect(net.mock.calls.map((c) => c[0])).toEqual(['http://mail/api/v1/send']); });
  it('knows when it is not set up', async () => { const env = { BREVO_API_KEY: 'x' } as Env; expect(canEmail(env)).toBe(false); await expect(go(env)).rejects.toThrow('not set up'); expect(net).not.toHaveBeenCalled(); });
});

describe('the allowance', () => {
  const fresh = (more = {}) => {
    const db = new DatabaseSync(':memory:'), dir = new URL('../migrations/', import.meta.url);
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(f, dir), 'utf8'));
    return { DB: { prepare: (q: string) => ({ bind: (...v: (string | number)[]) => ({ first: async () => db.prepare(q).get(...v) }) }) }, ...more } as unknown as Env;
  };
  it('limits one address, whatever its spelling, for an hour', async () => {
    const env = fresh(); for (let i = 0; i < LIMITS.address; i++) expect(await mayEmail(env, 'Jo@example.com', `1.1.1.${i}`, 0)).toBe('yes');
    expect(await mayEmail(env, 'jo@example.com', '2.2.2.2', 1)).toBe('slow down'); expect(await mayEmail(env, 'al@example.com', '2.2.2.2', 1)).toBe('yes'); expect(await mayEmail(env, 'jo@example.com', '2.2.2.2', 3_600_001)).toBe('yes');
  });
  it('limits one visitor, whatever the address', async () => {
    const env = fresh(); for (let i = 0; i < LIMITS.visitor; i++) expect(await mayEmail(env, `${i}@example.com`, '1.1.1.1', 0)).toBe('yes'); expect(await mayEmail(env, 'z@example.com', '1.1.1.1', 0)).toBe('slow down');
  });
  it('stops before Brevo’s daily limit, except on your own computer', async () => {
    const run = async (env: Env) => { let last = ''; for (let i = 0; i <= LIMITS.day; i++) last = await mayEmail(env, `${i}@example.com`, `9.9.${i >> 8}.${i & 255}`, 0); return last; };
    expect(LIMITS.day).toBeLessThan(300); expect(await run(fresh())).toBe('full'); expect(await run(fresh({ LOCAL: 'true' }))).toBe('yes');
  });
  it('sees an IPv6 network as one visitor', () => { expect(network('2001:db8:0:1:a:b:c:d')).toBe(network('2001:db8:0:1::9')); expect(network('2001:db8::1')).toBe('2001:db8:0:0'); expect(network('2001:db8:0:2::9')).not.toBe(network('2001:db8:0:1::9')); });
});
