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
- Emails never leave your computer. They land in Mailpit at http://localhost:8025. If something already listens on port 1025, like another project's Mailpit, it gets reused. `docker compose down` stops ours.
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

Accounts start with an emailed code, then get a password. Forgotten passwords use a code too. Codes instead of links, because a link would open outside the installed app. The emails are React Email templates in `apps/api/src/email`, sent over SMTP locally and through Cloudflare's `EMAIL` binding when deployed.

The server stores each move and the current table. Moves carry the version they were made from, so two at once can't both land. The app asks for news every couple of seconds while a table is open. A job runs every minute for overdue turns, reminders, and tables that keep going.

There are three modes: `paced` (big turns), `bitty` (small turns) and `og`. The first two share the house deck. `og` follows the first edition of the classic, with its own deck, and `test/og.test.ts` checks it rule by rule. It has no head start for later seats, so seats are shuffled instead. The explainer lives in `apps/web/src/lib/lesson.ts`: scenes are data, so change it along with the rules.

To change the rules, edit `packages/game`, then run `npm test` and `npm run balance`. To change the database, edit `apps/api/src/schema.ts` and run `npm run db:generate -w @moose/api`.

## Put it on Cloudflare

Needs the paid Workers plan: the free one can't email your players or check passwords in time. This has not been tried for real yet, so expect a bump or two.

1. `npx wrangler login`, unless you are signed in already.
2. Once, for emails: `npx wrangler email sending enable moose.solutionsjsleblanc.ca`. The game sends from the `MAIL_FROM` address in `apps/api/wrangler.jsonc`. To use another domain, change both.
3. `npm run deploy`. The first time, it creates the database and the secrets. Commit the `database_id` it writes to `wrangler.jsonc`.

It is safe to run again. It never replaces secrets that exist.

To deploy on every push: Cloudflare dashboard, Workers, st-moosersburg, Settings, Builds. Connect this repository, leave the build command empty, and use `npm run deploy` as the deploy command. Do the first deployment by hand.
