# St. Moosersburg

A turn-by-turn card game about rich moose, drawn by nobody qualified. Play friends across the day, everyone at once, or the computer.

## Run it

Needs Node 22 or newer and [pnpm](https://pnpm.io) 10.

```sh
pnpm install
pnpm serve
```

That builds the app, sets up a local database, and serves everything at http://localhost:8787. If [Tailscale](https://tailscale.com) is running on the same computer, it also prints an `https://…ts.net` address your phone can open. HTTPS matters: phones only allow alerts and "Add to Home Screen" on a secure address.

- Tailscale needs MagicDNS and HTTPS certificates turned on for your tailnet (admin console, DNS page).
- It never takes over an address you already serve something on. It picks the next free port.
- There is no email locally, so **sign-in codes show on the screen**. Anyone on your tailnet can therefore sign in as anyone. Fine for testing, not for the internet.
- `pnpm serve --local` leaves Tailscale alone. `PORT=9000 pnpm serve` changes the port. `pnpm dev` adds live reload.
- Local data lives in `apps/api/.wrangler`, local keys in `apps/api/.dev.vars`. Delete both to start over.

## Check it

```sh
pnpm check     # types
pnpm test      # rules, including thousands of whole games
pnpm e2e       # the real server and a real browser (first: pnpm exec playwright install chromium)
pnpm balance   # bots against bots: does any seat have an edge?
```

## What is where

| Folder | What |
| --- | --- |
| `packages/game` | Rules, cards, computer players. Pure functions, no network, no drawings. |
| `packages/moose` | The bad sketch artist. Every drawing is code. |
| `packages/shared` | What the app and server say to each other, checked with Zod. |
| `apps/api` | Hono on a Cloudflare Worker, with D1 (SQLite) through Drizzle and Better Auth. |
| `apps/web` | SvelteKit app, installable, served by the same Worker. |

The server stores each move and the current table. Moves carry the version they were made from, so two at once can't both land. The app asks for news every couple of seconds while a table is open. A job runs every minute for overdue turns, reminders, and tables that keep going.

To change the rules, edit `packages/game`, then run `pnpm test` and `pnpm balance`. To change the database, edit `apps/api/src/schema.ts` and run `pnpm --filter @moose/api db:generate`.

## Put it on Cloudflare

Not done yet, so expect a bump or two.

1. In `apps/api`: `pnpm wrangler login`, then `pnpm wrangler d1 create st-moosersburg`. Put the `database_id` it prints in `wrangler.jsonc`.
2. Add the secrets with `pnpm wrangler secret put NAME`: `BETTER_AUTH_SECRET` (long and random), `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (copy from your `.dev.vars`). Never set `SHOW_CODES` there.
3. From the root: `pnpm run deploy`.
4. For automatic deployments: Cloudflare dashboard, Workers, st-moosersburg, Settings, Builds. Connect this repository. Build command `pnpm build`, deploy command `pnpm --filter @moose/api run deploy`.

Until email is set up (see the end of `wrangler.jsonc`), people can only play as guests there.
