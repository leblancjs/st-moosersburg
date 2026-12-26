import type { ReactElement } from 'react';
import { render, toPlainText } from 'react-email';
import type { Env } from '../env.ts';

/** Says what went wrong without the address, the code or the key, so it is safe to log. */
export class EmailError extends Error {}
const TIMEOUT = 10_000;

export const canEmail = (env: Env) => !!env.MAILPIT_URL || !!(env.BREVO_API_KEY && env.EMAIL_FROM_ADDRESS);

/** Mailpit locally, Brevo when deployed. Sends once: after a timeout nobody knows if it went, and a second code would cancel the first. */
export async function sendEmail(env: Env, to: string, subject: string, letter: ReactElement) {
  if (!canEmail(env)) throw new EmailError('Email is not set up. It needs BREVO_API_KEY and EMAIL_FROM_ADDRESS.');
  const html = await render(letter), text = toPlainText(html), name = env.EMAIL_FROM_NAME ?? 'St. Moosersburg';
  if (env.MAILPIT_URL) await post('Mailpit', `${env.MAILPIT_URL}/api/v1/send`, {}, { From: { Name: name, Email: 'moose@moosersburg.test' }, To: [{ Email: to }], Subject: subject, HTML: html, Text: text });
  else await post('Brevo', 'https://api.brevo.com/v3/smtp/email', { 'api-key': env.BREVO_API_KEY! }, { sender: { name, email: env.EMAIL_FROM_ADDRESS }, to: [{ email: to }], subject, htmlContent: html, textContent: text });
}

async function post(who: string, url: string, headers: Record<string, string>, body: unknown) {
  let res: Response;
  try { res = await fetch(url, { method: 'POST', headers: { ...headers, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT) }); }
  catch (e) { throw new EmailError(e instanceof Error && e.name === 'TimeoutError' ? `${who} did not answer in time.` : `Could not reach ${who}.`); }
  if (res.ok) { await res.body?.cancel(); return; }
  const why = await res.json().catch(() => null) as { code?: unknown; message?: unknown } | null;
  const said = [why?.code, why?.message].filter((x) => typeof x === 'string').join(': ').replace(/\S+@\S+/g, '(address)').slice(0, 200);
  throw new EmailError(`${who} refused, ${res.status}${said ? `: ${said}` : ''}`);
}
