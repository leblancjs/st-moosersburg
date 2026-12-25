import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { anonymous, emailOTP } from 'better-auth/plugins';
import { eq } from 'drizzle-orm';
import { code, open, type Env } from './env.ts';
import * as t from './schema.ts';

/** The address people see. Behind `tailscale serve` the Worker itself is reached over plain http. */
export function originOf(req: Request) {
  const url = new URL(req.url), proto = req.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', ''), host = req.headers.get('host') ?? url.host;
  return `${proto === 'https' ? 'https' : 'http'}://${host}`;
}

/** Compares hosts, not schemes: `wrangler dev` rewrites the origin of same-host requests to http. */
export const sameHost = (req: Request, origin: string) => { try { return new URL(origin).host === new URL(originOf(req)).host; } catch { return false; } };

const lastCode = new Map<string, string>();
export const peekCode = (env: Env, email: string) => (env.SHOW_CODES === 'true' ? lastCode.get(email.toLowerCase()) : undefined);
export const canEmail = (env: Env) => !!(env.EMAIL && env.MAIL_FROM);

export function authFor(env: Env, req: Request) {
  const db = open(env), origin = originOf(req);
  return betterAuth({
    appName: 'St. Moosersburg', baseURL: origin, basePath: '/api/auth', trustedOrigins: [origin, origin.replace(/^https:/, 'http:')], secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'sqlite', schema: t }),
    session: { expiresIn: 60 * 60 * 24 * 90, updateAge: 60 * 60 * 24 * 7 },
    rateLimit: { enabled: env.SHOW_CODES !== 'true', storage: 'database' },
    advanced: { useSecureCookies: origin.startsWith('https'), ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
    databaseHooks: { user: { create: { before: async (u) => ({ data: { ...u, name: u.name && u.name !== 'Anonymous' ? u.name : 'Some Moose', friendCode: code(8) } }) } } },
    user: { additionalFields: { friendCode: { type: 'string', required: false, input: false } } },
    plugins: [
      emailOTP({
        otpLength: 6, expiresIn: 600, allowedAttempts: 5,
        async sendVerificationOTP({ email, otp }) {
          if (env.SHOW_CODES === 'true') { lastCode.set(email.toLowerCase(), otp); return; }
          if (!canEmail(env)) throw new Error('Email is not set up.');
          await env.EMAIL!.send({ to: email, from: env.MAIL_FROM!, subject: `${otp} is your moose code`, text: `Your code is ${otp}. It works for 10 minutes.\n\nIf you didn't ask for it, some moose is confused. Ignore this.` });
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
