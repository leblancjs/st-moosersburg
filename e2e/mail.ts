import { expect } from '@playwright/test';

const UI = process.env.MAILPIT_UI ?? 'http://localhost:8025';
export interface Mail { Subject: string; HTML: string; Text: string }
/** Every email Mailpit holds for this address, newest first. Waits until there are at least `n`. */
export async function mails(to: string, n = 1): Promise<Mail[]> {
  let found: { ID: string }[] = [];
  await expect.poll(async () => { found = ((await (await fetch(`${UI}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json()) as { messages: { ID: string }[] }).messages; return found.length; }, { timeout: 15_000 }).toBeGreaterThanOrEqual(n);
  return Promise.all(found.map(async (m) => (await fetch(`${UI}/api/v1/message/${m.ID}`)).json() as Promise<Mail>));
}
export const codeFor = async (to: string, n = 1) => /\d{6}/.exec((await mails(to, n))[0]!.Subject)![0];
