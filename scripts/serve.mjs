/**
 * Runs the whole game on this computer: the real Worker, a local D1 database, and the built app.
 *   pnpm serve               build, then serve on this computer and, if Tailscale is running, on your tailnet
 *   pnpm serve --local       same, but never touches Tailscale
 *   pnpm dev                 also starts Vite, which reloads as you edit
 */
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), api = `${root}apps/api`, web = `${root}apps/web`;
const args = process.argv.slice(2), dev = args.includes('--dev'), port = process.env.PORT ?? '8787';
const children = [];
const start = (cmd, a, o = {}) => { const c = spawn(cmd, a, { stdio: 'inherit', ...o }); children.push(c); return c; };
const must = (cmd, a, o = {}) => { if (spawnSync(cmd, a, { stdio: 'inherit', ...o }).status !== 0) process.exit(1); };
function stop(code = 0) { for (const c of children) c.kill('SIGTERM'); process.exit(code); }
process.on('SIGINT', () => stop()); process.on('SIGTERM', () => stop());

/* Secrets for this computer only. Kept between runs so sign-ins and alerts keep working. Never committed. */
const vars = `${api}/.dev.vars`;
if (!existsSync(vars)) {
  const k = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const pub = Buffer.from(await webcrypto.subtle.exportKey('raw', k.publicKey)).toString('base64url'), priv = (await webcrypto.subtle.exportKey('jwk', k.privateKey)).d;
  writeFileSync(vars, `BETTER_AUTH_SECRET=${randomBytes(32).toString('hex')}\nVAPID_PUBLIC_KEY=${pub}\nVAPID_PRIVATE_KEY=${priv}\n# There is no email locally, so sign-in codes show on screen.\nSHOW_CODES=true\n`, { mode: 0o600 });
  console.log('Made local secrets in apps/api/.dev.vars');
}

if (!args.includes('--no-build')) must('pnpm', ['--filter', '@moose/web', 'build'], { cwd: root });
must('pnpm', ['exec', 'wrangler', 'd1', 'migrations', 'apply', 'DB', '--local'], { cwd: api, env: { ...process.env, CI: '1' } });
start('pnpm', ['exec', 'wrangler', 'dev', '--port', port, '--ip', '127.0.0.1', '--show-interactive-dev-session=false', '--log-level', 'warn'], { cwd: api, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } }).on('exit', (c) => stop(c ?? 1));

const here = `http://localhost:${port}`;
for (let i = 0; ; i++) {
  try { if ((await fetch(`${here}/api/health`)).ok) break; } catch { /* Not up yet. */ }
  if (i > 120) { console.error('The server did not start.'); stop(1); }
  await new Promise((r) => setTimeout(r, 500));
}
/* Cloudflare runs the every-minute job by itself. Here we have to poke it. */
setInterval(() => { fetch(`${here}/cdn-cgi/local/scheduled`).catch(() => {}); }, 60_000);
if (dev) start('pnpm', ['--filter', '@moose/web', 'dev'], { cwd: root });

console.log(`\n  On this computer:  ${dev ? 'see the Vite address below' : here}`);
if (!args.includes('--local')) tailscale();
console.log('  Stop with Ctrl+C.\n');

function tailscale() {
  const mac = '/Applications/Tailscale.app/Contents/MacOS/Tailscale', bin = existsSync(mac) ? mac : 'tailscale';
  const ask = (...a) => { try { return JSON.parse(execFileSync(bin, [...a, '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) || '{}'); } catch { return null; } };
  const me = ask('status');
  if (!me?.Self?.DNSName || me.BackendState !== 'Running') { console.log('  Tailscale:         not running here. Start it, then run this again.'); return; }
  /* Never take over an address another project is already using. */
  const used = JSON.stringify(ask('serve', 'status') ?? {}), https = ['443', '8443', '10000'].find((p) => !used.includes(`"${p}"`) && !used.includes(`:${p}"`));
  if (!https) { console.log('  Tailscale:         ports 443, 8443 and 10000 are all taken. See `tailscale serve status`.'); return; }
  /* In the foreground, so it goes away when this script does. */
  const c = start(bin, ['serve', `--https=${https}`, port], { stdio: ['ignore', 'ignore', 'inherit'] });
  c.on('exit', (code) => { if (code) console.log('  Tailscale refused. HTTPS and Serve must be enabled for your tailnet: https://login.tailscale.com/admin/dns'); });
  console.log(`  On your tailnet:   https://${me.Self.DNSName.replace(/\.$/, '')}${https === '443' ? '' : `:${https}`}`);
}
