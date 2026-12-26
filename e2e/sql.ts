import { execFileSync } from 'node:child_process';
/** Reaches into the local database, for things that would take hours to happen by themselves. */
export const sql = (q: string) => execFileSync('../../node_modules/.bin/wrangler', ['d1', 'execute', 'DB', '--local', '--command', q], { cwd: 'apps/api', env: { ...process.env, CI: '1' } });
