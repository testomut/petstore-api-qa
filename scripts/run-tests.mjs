import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cli = require.resolve('@playwright/test/cli');
const mode = process.argv[2] ?? 'all';
const invoke = (args, extra = {}) => spawnSync(process.execPath, [cli, 'test', ...args], {
  stdio: 'inherit', ...extra,
});
let args = [];
if (mode === 'smoke') args = ['--grep', '@smoke'];
else if (mode === 'selected') {
  const ids = [...new Set((process.argv[3] ?? process.env.TEST_IDS ?? '').split(',').map(s => s.trim().toUpperCase()))];
  if (ids.some(id => !/^(PET|STORE)-\d{3}$/.test(id))) throw new Error('Use comma-separated IDs, e.g. PET-001,STORE-001');
  const result = invoke(['--list', '--reporter=json'], { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', env: { ...process.env, QASE_MODE: 'off' } });
  if (result.status !== 0) throw new Error('Could not list tests');
  const entries = [];
  function visit(suite) {
    entries.push(...(suite.specs ?? []));
    for (const child of suite.suites ?? []) visit(child);
  }
  for (const suite of JSON.parse(result.stdout).suites) visit(suite);
  for (const id of ids) {
    const count = entries.filter(s => s.title.startsWith(id + ' ')).length;
    if (count !== 1) throw new Error('Unknown or duplicated test ID: ' + id);
  }
  args = ['--grep', '\\b(?:' + ids.join('|') + ')\\b'];
} else if (mode !== 'all') throw new Error('Unknown mode: ' + mode);
process.exit(invoke(args).status ?? 1);
