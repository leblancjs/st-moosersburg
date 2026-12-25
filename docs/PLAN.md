# St. Moosersburg: the plan

Status: proposal. Nothing here is built yet except the prototype in `prototype/`.

## The short version

- **One repository.** This one becomes a TypeScript monorepo. The React app goes, the Go web service is not carried over.
- **One deployment.** A single Cloudflare Worker serves the Svelte app and the Hono API from the same address, with D1 as the database.
- **Turns are saved, not streamed.** A game is a list of moves. You open the app, play for a minute, close it. An alert calls you back.
- **Installable web app** with push alerts, and email for devices that can't show them.
- **Eight steps,** each one playable or testable before the next begins.

### What I need from you

1. **Santracas access.** I could not reach that repository. I followed its two prototypes (phone first, plain words, English and French, one colour with one meaning) and what you told me about its stack. Its exact lint, test, folder and commit rules get copied over in step 1, once I can read it.
2. **The four decisions at the end of this page.** Each has a default, so you can also just say "go".

## The game

The Go code had rubles, points, a hand, resale values and coloured stones as phases. That reads as a moose version of the board game *Saint Petersburg*, so I kept the spirit: build an engine of workers, buildings and nobles. I changed the structure so it works when friends play hours apart.

- 2 to 4 players, 6 seasons. Everyone gets **exactly 12 turns**.
- A turn is **two actions**: buy a card, put one up your sleeve, or play one from your sleeve.
- After two rounds comes **payday**: every card you own pays rubles, prestige or both.
- Four kinds of card: Help (rubles), Estates (prestige), Nobles (both, plus 3 for each different one), Promotions (replace a card, pay the difference).
- Unsold cards get cheaper each season.

**Why 12.** It is a pacing choice, not a requirement. The original also ends, but it has you buy one card at a time through four phases each season, and each phase lasts until everyone passes. Over six seasons that is 24 phases, so at least 24 passes each plus every purchase: the game comes back to you 30 times or more. Here it comes back 12 times. The cost is tension, since you react to a pair of actions instead of each one.

At a day per turn, the worst case for four players is 48 days. At a few turns a day each, it is two to four days. That gap is why reminders and butlers matter.

**Balance so far.** I ran thousands of games between simple bots. The first version favoured whoever played last (33% of wins against 15% for the first seat, four players). A small head start of 2, 1, 0 and 0 rubles brings the seats to 27, 22, 24 and 27%. With two players it is 54 to 46. Bots are not people, so the numbers get tuned again after real games.

**Known weakness.** Players mostly affect each other by taking cards first. If playtests feel too polite, the first addition is a "Scandal" card aimed at a rival.

## Tools

| Part | Choice | Why |
|---|---|---|
| Screens | Svelte 5 with SvelteKit, built as static files | Same as Santracas. |
| Game tool | None | It is cards, menus and text. A canvas engine such as Phaser or Pixi would cost us text, accessibility and a small download, and give little back. |
| Moose | Pen sketches drawn by code as SVG, moved with CSS | Already proven in the prototype: 30 cards and every avatar from one file, no images. Two misdrawn versions alternate, so the lines wobble. |
| API | Hono on Cloudflare Workers | As asked. Typed client shared with the app. |
| Database | D1 with Drizzle | As asked. Schema and migrations in TypeScript. |
| Accounts | Better Auth: email code, passkey, guest | No passwords. A guest can later add an email and keep everything. |
| Checks on input | Zod | One definition for the app and the API. |
| Languages | Paraglide, English and French | Missing translations fail the build. |
| Tests | Vitest, plus Playwright for whole games | Rules tested without a browser or database. |

If Santracas already uses something else for one of these, Santracas wins.

## Layout

```
apps/web          Svelte app, service worker, screens
apps/api          Hono Worker, scheduled jobs, serves the built web app
packages/game     Rules, cards, butler. No dependencies, no clock, no randomness of its own
packages/moose    The bad sketch artist
packages/db       Drizzle schema and migrations
packages/shared   Request and response shapes
prototype/        This prototype, kept as the visual reference until step 6
```

`packages/game` is the heart. The server uses it to decide, the app uses it to show what a move would do. Same code, so they can't disagree.

## How a turn works

1. The app sends the move and the number of the last move it saw.
2. The API loads the game, asks the rules whether the move is legal, and works out the result.
3. It writes the move, the new state and the pending alert in one D1 batch. `(game, move number)` is unique, so if two moves race, one fails cleanly and that player sees the fresh table.
4. The alert goes out after the reply.

The deck and other players' sleeves **never leave the server**. Each player receives only their own view.

An open table checks for news every few seconds while visible, and stops when hidden. That is enough for this pace. Live updates over Durable Objects can replace it later without touching the rules.

### Main tables

| Table | Holds |
|---|---|
| `user`, `session`, `passkey` | Accounts, plus title, portrait and language |
| `friendship` | Who can invite whom |
| `table` | A named group with its pace and "keep going" setting |
| `game` | Current state, whose turn, deadline, status |
| `seat` | Player or butler, order, final score |
| `move` | Every action, in order. Makes replays and bug reports possible |
| `push_subscription`, `alert` | Devices, and alerts waiting to be sent |

A job runs every minute. It finds overdue turns, lets the butler play them, sends reminders outside quiet hours, and deals the next game for tables that keep going.

## Alerts

- **Android and computers:** work in the browser, installed or not.
- **iPhone and iPad:** only after the game is added to the Home Screen, and only after a tap on our button. The app explains this before it asks.
- **Everything else:** email, one a day at most.
- One alert per table until you play. Quiet hours by default.

## Limits and cost

The free Cloudflare plan allows 100,000 D1 rows written and 5 million read per day. At roughly 10 rows written per turn, that is about 200 four-player games finished per day. Writes run out first.

**Email is the exception.** Cloudflare's own email service only writes to strangers from the paid Workers plan. Since sign-in depends on email, choose between that plan and an outside email provider (decision 2).

## Steps

| | Step | Done when |
|---|---|---|
| 1 | **Foundation.** Monorepo, Santracas rules, checks on every push, first deployment. Old React code removed (it stays in the history). | An empty page and `/api/health` answer from Cloudflare. |
| 2 | **Rules.** Game package, cards, butler, balance runs. | A thousand full games run in the tests, every rule has one. |
| 3 | **Accounts.** Email code, passkey, guest, portrait maker. | You sign in on two devices and see the same moose. |
| 4 | **First real game.** Host, link, lobby, table, results. | Two phones finish a game. |
| 5 | **Play all day.** Alerts, reminders, quiet hours, deadlines, butlers, tables that keep going. | A game lasts two days without anyone having to ask whose turn it is. |
| 6 | **Charm.** All animations, sounds, honks, replay of what you missed. | It matches or beats the prototype, and runs smoothly on a mid-range Android phone. |
| 7 | **French and polish.** Both languages, screen readers, weak connections, data export and deletion. | A full game in French, and one with a keyboard only. |
| 8 | **Friends' beta.** Real games, new balance numbers, more cards. | You want to play again. |

Each step is one pull request, or a few small ones.

## Risks

- **People drift away mid-game.** The biggest risk for any slow game. Butlers, reminders and a fixed length are there for it, and step 5 comes before the charm.
- **iPhone alerts need the Home Screen.** We can't remove that step, only explain it well. Email covers the rest.
- **Closeness to *Saint Petersburg*.** Names, art, numbers and turn structure here are original. If this ever goes public or earns money, have someone check it first.
- **Too many moving moose.** Only visible cards move, using cheap properties. We measure on a real phone in step 6.

## The old repositories

- `st-moosersburg`: becomes the monorepo.
- `st-moosersburg-web-service`: nothing to keep beyond the card fields, already used here. Add a note pointing to this repository, then archive it.
- `stmoosersburg-api` (2019, Go accounts service): also replaced. Same treatment, if you agree.

## Decisions

1. **Rules:** the 12-turn version in the prototype (default), or smaller turns closer to the original: more tension, 30 or more trips back to the app, and automatic passes for anyone who can't afford a card. A third way is to offer the smaller turns only for live games.
2. **Email:** Cloudflare's paid Workers plan (default, everything in one place), or an outside provider's free tier.
3. **Guests:** friends can play from a link without an account (default), or everyone signs up first.
4. **Look:** black pen on white paper, badly drawn, with one yellow highlighter that only means "your turn" (default). Say what still feels too clean.
