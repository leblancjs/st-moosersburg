# St. Moosersburg

A turn-by-turn card game about rich moose, drawn by nobody qualified. Play friends across the day, everyone at once, or the computer.

## Run it

Needs Node 22 or newer, and Docker running (it holds [Mailpit](https://mailpit.axllent.org), which catches the emails).

```sh
npm install
npm run serve
```

That builds the app, sets up a local database, and serves everything at http://localhost:8787. If [Tailscale](https://tailscale.com) is running on the same computer, it also prints an `https://…ts.net` address your phone can open. HTTPS matters: phones only allow alerts and "Add to Home Screen" on a secure address.

- Tailscale needs MagicDNS and HTTPS certificates turned on for your tailnet (admin console, DNS page).
- It never takes over an address you already serve something on. It picks the next free port.
- Emails never leave your computer. They land in Mailpit at http://localhost:8025. If another project's Mailpit already answers there, it gets reused. `docker compose down` stops ours.
- `npm run serve -- --local` leaves Tailscale alone. `PORT=9000 npm run serve` changes the port. `npm run dev` adds live reload.
- Local data lives in `apps/api/.wrangler`, local keys in `apps/api/.dev.vars`. Delete both to start over.

## Check it

```sh
npm run check     # types
npm test          # rules, including thousands of whole games
npm run e2e       # the real server and a real browser (needs Docker, and once: npx playwright install chromium)
npm run balance   # bots against bots: does any seat have an edge?
```

## What is where

| Folder | What |
| --- | --- |
| `packages/game` | Rules, cards, computer players. Pure functions, no network, no drawings. |
| `packages/moose` | The bad sketch artist. Every drawing is code. |
| `packages/shared` | What the app and server say to each other, checked with Zod. |
| `apps/api` | Hono on a Cloudflare Worker, with D1 (SQLite) through Drizzle and Better Auth. |
| `apps/web` | SvelteKit app, installable, served by the same Worker. |

Accounts start with an emailed code, then get a password. Forgotten passwords use a code too. Codes instead of links, because a link would open outside the installed app. The emails are React Email templates in `apps/api/src/email`, sent to Mailpit locally and through [Brevo](https://www.brevo.com) when deployed, both with plain `fetch`. Mailpit always wins when `MAILPIT_URL` is set, so nothing local touches the Brevo allowance.

Brevo's free plan sends 300 emails a day for everyone together. `apps/api/src/email/budget.ts` stops at 280, and allows 5 an hour per address and 20 an hour per visitor, on top of Better Auth's own limits. A failed sign-in code shows an error. A failed reset code only goes in the log (`npx wrangler tail`), because telling the visitor would reveal who has an account.

The server stores each move and the current table. Moves carry the version they were made from, so two at once can't both land. The app asks for news every couple of seconds while a table is open. A job runs every minute for overdue turns, reminders, and tables that keep going.

There are three modes: `paced` (big turns), `bitty` (small turns) and `og`. The first two share the house deck. `og` follows the first edition of the classic, with its own deck, and `test/og.test.ts` checks it rule by rule. It has no head start for later seats, so seats are shuffled instead. The explainer lives in `apps/web/src/lib/lesson.ts`: scenes are data, so change it along with the rules.

To change the rules, edit `packages/game`, then run `npm test` and `npm run balance`. To change the database, edit `apps/api/src/schema.ts` and run `npm run db:generate -w @moose/api`.

## Put it on Cloudflare

Made to run on a personal account, for free, at `st-moosersburg.<your-subdomain>.workers.dev`. No domain needed. This has not been tried for real yet, so expect a bump or two.

One known risk: the free Workers plan allows 10 ms of processing per request, and checking a password takes more. Cloudflare tolerates going over now and then, but passwords may fail with error 1102. Signing in with an emailed code doesn't check a password.

**1. Sign in to the right account.** If your computer is already signed in to another Cloudflare account, keep the two apart. This uses the personal one in this folder only:

```sh
npx wrangler auth create personal
npx wrangler auth activate personal .
```

**2. Deploy.** `npm run deploy` names the account and asks before the first deployment, then creates the database and the secrets. Commit the ids it writes to `apps/api/wrangler.jsonc`. After that it refuses any other account.

**3. Set up emails.** Until then, only guests can play. In [Brevo](https://app.brevo.com):

- Add and verify your sender address, under Senders. A free Gmail address works. Brevo swaps it for one on its own domain.
- Create an API key, under SMTP & API. It is not the SMTP key.
- Under Security, Authorized IPs, turn off blocking of unknown IPs for API keys. Cloudflare's addresses keep changing, so Brevo would start refusing them.

Then, pasting each value when asked:

```sh
npx wrangler secret put BREVO_API_KEY -c apps/api/wrangler.jsonc
npx wrangler secret put EMAIL_FROM_ADDRESS -c apps/api/wrangler.jsonc
```

The sender name is `EMAIL_FROM_NAME` in `wrangler.jsonc`. Brevo adds an invisible pixel that counts opens, which its free plan can't turn off. The emails have codes and no links, so there are no clicks to track.

It is safe to run again. It never replaces secrets that exist.

To deploy on every push: Cloudflare dashboard, Workers, st-moosersburg, Settings, Builds. Connect this repository, leave the build command empty, and use `npm run deploy` as the deploy command. Do the first deployment by hand.
