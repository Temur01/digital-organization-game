/**
 * Ma’lumotlar bazasi qoidalarini mahalliy sinash: `bun run db:test`
 * Vaqtinchalik PostgreSQL ishga tushiradi (Supabase’ga ulanmaydi), hamma migratsiyani qo‘llaydi va supabase/tests/*.sql ni bajaradi.
 * PostgreSQL o‘rnatilgan bo‘lishi kerak (initdb, pg_ctl, psql).
 */
import { $ } from 'bun';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const root = join(import.meta.dir, '..', 'supabase');
const files = async (dir: string) => (await readdir(join(root, dir))).filter((f) => f.endsWith('.sql')).sort().map((f) => join(root, dir, f));
// Unix soket yo‘li qisqa bo‘lishi shart
const dir = await mkdtemp('/tmp/rq-db-');
const data = join(dir, 'data');
const env = { ...process.env, LC_ALL: 'C', PGOPTIONS: '' };

try {
  await $`initdb -D ${data} -U postgres -A trust -E UTF8`.env(env).quiet();
  await $`pg_ctl -D ${data} -w -l ${join(dir, 'log')} -o ${`-k ${dir} -c listen_addresses=''`} start`.env(env).quiet();
  const [stub, ...tests] = await files('tests');
  for (const file of [stub!, ...(await files('migrations')), ...tests]) {
    const res = await $`psql -h ${dir} -U postgres -d postgres -v ON_ERROR_STOP=1 -q -1 -f ${file}`.env(env).nothrow().quiet();
    if (res.exitCode !== 0) {
      console.error(`✗ ${file.split('/').slice(-2).join('/')}\n${res.stderr.toString()}`);
      process.exitCode = 1;
      break;
    }
    console.log(`✓ ${file.split('/').slice(-2).join('/')}`);
  }
} finally {
  await $`pg_ctl -D ${data} -m immediate stop`.env(env).nothrow().quiet();
  await rm(dir, { recursive: true, force: true });
}
