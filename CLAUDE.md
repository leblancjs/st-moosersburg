# St. Moosersburg

Read `README.md` for the layout and commands.

- `packages/game` stays pure and deterministic: no dates, no `Math.random` in the rules, no imports beyond itself. The server replays games from their moves.
- The server decides everything. Never send the deck, the seed or another player's sleeve: go through `viewFor` and `hideFrom`.
- Black pen on white. Yellow means "your turn" and nothing else.
- Text is short, plain and deadpan. Drawings may be ugly. Text must be readable.
- Before committing: `npm run check && npm test && npm run e2e`. After changing rules or cards, also `npm run balance`.
- npm, not pnpm. Local services run in Docker through `compose.yaml`. Never ask people to install them another way.
