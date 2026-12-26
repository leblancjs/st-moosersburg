import { waitUntil } from 'cloudflare:workers';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { anonymous, emailOTP } from 'better-auth/plugins';
import { eq } from 'drizzle-orm';
import { PASSWORD } from '@moose/shared';
import { mayEmail } from './email/budget.ts';
import { sendEmail } from './email/send.ts';
import { PasswordChanged, ResetCode, SignInCode } from './email/templates.tsx';
import { code, open, type Env } from './env.ts';
import * as t from './schema.ts';

/** The address people see. Behind `tailscale serve` the Worker itself is reached over plain http. */
export function originOf(req: Request) {
  const url = new URL(req.url), proto = req.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', ''), host = req.headers.get('host') ?? url.host;
  return `${proto === 'https' ? 'https' : 'http'}://${host}`;
}

/** Compares hosts, not schemes: `wrangler dev` rewrites the origin of same-host requests to http. */
export const sameHost = (req: Request, origin: string) => { try { return new URL(origin).host === new URL(originOf(req)).host; } catch { return false; } };

/** A courtesy, so never a reason to fail the change itself. */
export async function tellPasswordChanged(env: Env, req: Request, email: string) {
  try { if ((await mayEmail(env, email, null)) === 'yes') await sendEmail(env, email, 'Your password was changed', PasswordChanged({ origin: originOf(req) })); }
  catch (e) { console.error('Password notice', e); }
}

/** One permission to email a code, given out by the route after checking the limits. */
export interface Outbox { /** Set when it is safe to tell the visitor how the sending went. */ sent?: Promise<void> }

export function authFor(env: Env, req: Request, outbox?: Outbox) {
  const db = open(env), origin = originOf(req);
  return betterAuth({
    appName: 'St. Moosersburg', baseURL: origin, basePath: '/api/auth', trustedOrigins: [origin, origin.replace(/^https:/, 'http:')], secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'sqlite', schema: t }),
    session: { expiresIn: 60 * 60 * 24 * 90, updateAge: 60 * 60 * 24 * 7 },
    rateLimit: { enabled: env.LOCAL !== 'true', storage: 'database' },
    /* Accounts start with an emailed code, which proves the address. The password comes after. Signing up with a password first would let anyone claim an address that isn't theirs. */
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: PASSWORD.min, maxPasswordLength: PASSWORD.max, revokeSessionsOnPasswordReset: true, onPasswordReset: ({ user }) => tellPasswordChanged(env, req, user.email) },
    /* Other ways to make us send an email, which the app doesn't use. */
    disabledPaths: ['/forget-password/email-otp', '/email-otp/request-email-change'],
    /* Emails go out after we answer, so timing never tells who has an account. */
    advanced: { backgroundTasks: { handler: waitUntil }, useSecureCookies: origin.startsWith('https'), ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
    databaseHooks: { user: { create: { before: async (u) => ({ data: { ...u, name: u.name && u.name !== 'Anonymous' ? u.name : 'Some Moose', friendCode: code(8) } }) } } },
    user: { additionalFields: { friendCode: { type: 'string', required: false, input: false } } },
    plugins: [
      emailOTP({
        otpLength: 6, expiresIn: 600, allowedAttempts: 5, storeOTP: 'hashed',
        async sendVerificationOTP({ email, otp, type }) {
          if (!outbox) throw new Error('Codes only go out through the limited routes.');
          if (type === 'forget-password') await sendEmail(env, email, `${otp} resets your password`, ResetCode({ origin, code: otp }));
          else {
            const sent = sendEmail(env, email, `${otp} is your moose code`, SignInCode({ origin, code: otp }));
            /* Everyone gets this one, account or not, so a failure gives nothing away. A failed reset only goes in the log. */
            if (type === 'sign-in') outbox.sent = sent;
            await sent;
          }
        },
      }),
      anonymous({
        emailDomainName: 'guest.invalid',
        /* A guest who signs in keeps their games, friends and alerts. */
        async onLinkAccount({ anonymousUser, newUser }) {
          const from = anonymousUser.user.id, to = newUser.user.id;
          const [guest] = await db.select().from(t.user).where(eq(t.user.id, from)), [real] = await db.select().from(t.user).where(eq(t.user.id, to));
          const run = (q: string, ...v: string[]) => env.DB.prepare(q).bind(...v);
          await env.DB.batch([
            /* Sat at one table as both? Keep the real seat, the butler takes the other. */
            run('update seat set user_id = null where user_id = ?1 and game_id in (select game_id from seat where user_id = ?2)', from, to),
            run('update seat set user_id = ?2 where user_id = ?1', from, to),
            run('update game set host_id = ?2 where host_id = ?1', from, to),
            run('update push set user_id = ?2 where user_id = ?1', from, to),
            run('insert or ignore into friendship select ?2, friend_id from friendship where user_id = ?1 and friend_id <> ?2', from, to),
            run('insert or ignore into friendship select user_id, ?2 from friendship where friend_id = ?1 and user_id <> ?2', from, to),
            run('insert or ignore into invite select game_id, ?2, from_name from invite where user_id = ?1', from, to),
          ]);
          if (guest && real && !real.portrait) await db.update(t.user).set({ name: guest.name, title: guest.title, portrait: guest.portrait, prefs: guest.prefs }).where(eq(t.user.id, to));
        },
      }),
    ],
  });
}
