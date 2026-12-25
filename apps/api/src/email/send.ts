import nodemailer from 'nodemailer';
import type { ReactElement } from 'react';
import { render } from 'react-email';
import type { Env } from '../env.ts';

type Mail = { to: string; subject: string; html: string; text: string };

/** Mailpit locally, Cloudflare Email Sending when deployed. */
function transport(env: Env): ((m: Mail) => Promise<unknown>) | null {
  const from = env.MAIL_FROM;
  if (!from) return null;
  if (env.SMTP_HOST) {
    const smtp = nodemailer.createTransport({ host: env.SMTP_HOST, port: Number(env.SMTP_PORT ?? 1025), secure: false, ignoreTLS: true });
    return (m) => smtp.sendMail({ ...m, from: { name: 'St. Moosersburg', address: from } });
  }
  return env.EMAIL ? (m) => env.EMAIL!.send({ ...m, from: { name: 'St. Moosersburg', email: from } }) : null;
}
export const canEmail = (env: Env) => transport(env) !== null;

export async function sendEmail(env: Env, to: string, subject: string, letter: ReactElement) {
  const send = transport(env);
  if (!send) throw new Error('Email is not set up: MAIL_FROM plus SMTP_HOST or the EMAIL binding.');
  const [html, text] = await Promise.all([render(letter), render(letter, { plainText: true })]);
  await send({ to, subject, html, text });
}
