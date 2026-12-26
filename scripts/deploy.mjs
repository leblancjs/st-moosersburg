/**
 * Puts the game on Cloudflare. Safe to run again: it only creates what is missing.
 *   npx wrangler login     once
 *   npm run deploy
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { alertKeys } from './keys.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), api = `${root}apps/api`, config = `${api}/wrangler.jsonc`, NAME = 'st-moosersburg';
const wrangler = process.env.WRANGLER_BIN ?? `${root}node_modules/.bin/wrangler`;
const quit = (text) => { console.error(`\n${text}`); process.exit(1); };
const ask = (...a) => { const r = spawnSync(wrangler, a, { cwd: api, encoding: 'utf8' }); return { ok: r.status === 0, out: r.stdout ?? '', all: `${r.stdout}\n${r.stderr}` }; };
const run = (cmd, a, o = {}) => { if (spawnSync(cmd, a, { cwd: api, stdio: 'inherit', ...o }).status !== 0) quit('Stopped there. Fix that, then run this again.'); };
const json = (r, open) => { try { return JSON.parse(r.out.slice(r.out.indexOf(open))); } catch { return null; } };

const who = ask('whoami', '--json');
if (!who.ok) quit('Not signed in to Cloudflare. Run: npx wrangler login');
const accounts = json(who, '{')?.accounts ?? [], pinned = /"account_id": "(\w+)"/.exec(readFileSync(config, 'utf8'))?.[1], picked = process.env.CLOUDFLARE_ACCOUNT_ID ?? pinned;
if (pinned && picked !== pinned) quit(`CLOUDFLARE_ACCOUNT_ID is not the account in apps/api/wrangler.jsonc (${pinned}).`);
const account = accounts.find((a) => a.id === picked) ?? (picked ? null : accounts.length === 1 ? accounts[0] : null);
if (picked && !account) quit(`This login can't reach account ${picked}. You are probably signed in to the wrong one. It can reach: ${accounts.map((a) => a.name).join(', ')}`);
if (!account) quit(`You have several Cloudflare accounts. Pick one:\n${accounts.map((a) => `  CLOUDFLARE_ACCOUNT_ID=${a.id} npm run deploy   # ${a.name}`).join('\n')}`);
/* The first time, make sure this isn't somebody's work account. After that it is written down and never asked again. */
if (!picked) {
  if (!process.stdin.isTTY) quit(`Set CLOUDFLARE_ACCOUNT_ID=${account.id} to deploy to "${account.name}".`);
  const rl = createInterface({ input: process.stdin, output: process.stdout }), answer = await rl.question(`Put the game on the Cloudflare account "${account.name}"? Type yes: `); rl.close();
  if (!/^y(es)?$/i.test(answer.trim())) quit('Nothing was changed. To use another account, see "Put it on Cloudflare" in the README.');
}
if (!pinned) writeFileSync(config, readFileSync(config, 'utf8').replace('"name": "st-moosersburg",', `"name": "st-moosersburg",\n  "account_id": "${account.id}",`));
process.env.CLOUDFLARE_ACCOUNT_ID = account.id;

/* The database. Its id goes in wrangler.jsonc, which should then be committed. */
if (!readFileSync(config, 'utf8').includes('"database_id"')) {
  const find = () => { const all = json(ask('d1', 'list', '--json'), '['); if (!all) quit('Could not list your databases.'); return all.find((d) => d.name === NAME)?.uuid; };
  let id = find();
  if (!id) { run(wrangler, ['d1', 'create', NAME, '--update-config=false']); id = find(); }
  if (!id) quit('Could not find the database that was just created.');
  writeFileSync(config, readFileSync(config, 'utf8').replace(`"database_name": "${NAME}"`, `"database_name": "${NAME}", "database_id": "${id}"`));
  console.log('Wrote the account and database ids to apps/api/wrangler.jsonc. Commit that change. Neither is a secret.');
}

/* Secrets are made once. Replacing them would sign everyone out and silence every phone, so if in doubt, stop. */
const listed = ask('secret', 'list', '--format', 'json'), fresh = !listed.ok && /10007|does not exist|not found/i.test(listed.all);
if (!listed.ok && !fresh) quit(`Could not check which secrets exist:\n${listed.all}`);
const names = fresh ? [] : json(listed, '[')?.map((s) => s.name);
if (!names) quit('Could not read the list of secrets.');
const missing = { ...(names.includes('BETTER_AUTH_SECRET') ? {} : { BETTER_AUTH_SECRET: randomBytes(32).toString('hex') }), ...(names.includes('VAPID_PUBLIC_KEY') && names.includes('VAPID_PRIVATE_KEY') ? {} : await alertKeys()) };

run('npm', ['run', 'build'], { cwd: root });
run(wrangler, ['d1', 'migrations', 'apply', 'DB', '--remote'], { env: { ...process.env, CI: '1' } });
const dir = mkdtempSync(join(tmpdir(), 'moose-')), file = join(dir, 'secrets.json');
let done;
try {
  if (Object.keys(missing).length) writeFileSync(file, JSON.stringify(missing), { mode: 0o600 });
  done = spawnSync(wrangler, ['deploy', ...(Object.keys(missing).length ? ['--secrets-file', file] : [])], { cwd: api, stdio: 'inherit' }).status;
} finally { rmSync(dir, { recursive: true }); }
if (done !== 0) quit('The deployment failed. Fix that, then run this again.');
const unset = ['BREVO_API_KEY', 'EMAIL_FROM_ADDRESS'].filter((n) => !names.includes(n));
if (unset.length) console.log(`\nIt’s up, for guests only. For accounts, run this and paste each value when asked:\n${unset.map((n) => `  npx wrangler secret put ${n} -c apps/api/wrangler.jsonc`).join('\n')}`);
