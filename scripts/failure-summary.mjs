import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const categories = new Set(['connection', 'timeout', 'http-status', 'assertion', 'unknown']);
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const advisory = process.argv[2] === 'advisory';
if (!advisory) {
  const failures = new Map();
  function visit(suite) {
    for (const spec of suite.specs ?? []) {
      const id = spec.title.match(/^(?:PET|STORE)-\d{3}(?= )/)?.[0];
      if (!id) continue;
      for (const test of spec.tests ?? []) {
        const last = test.results?.at(-1);
        if (!last || !['failed', 'timedOut', 'interrupted'].includes(last.status)) continue;
        const raw = (last.errors ?? []).map(e => e.message ?? '').join(' ').replace(/\x1b\[[0-9;]*m/g, '');
        const http = raw.match(/Expected:\s*([1-5]\d{2})\s+Received:\s*([1-5]\d{2})/);
        const kind = /ECONNREFUSED|ECONNRESET|ENOTFOUND/.test(raw) ? 'connection'
          : last.status === 'timedOut' || /Timeout|timed out/.test(raw) ? 'timeout'
          : http ? 'http-status' : /expect\(/.test(raw) ? 'assertion' : 'unknown';
        failures.set(id, { id, kind, ...(http ? { expected: Number(http[1]), actual: Number(http[2]) } : {}) });
      }
    }
    for (const child of suite.suites ?? []) visit(child);
  }
  if (existsSync('test-results/results.json')) for (const suite of read('test-results/results.json').suites ?? []) visit(suite);
  mkdirSync('artifacts', { recursive: true });
  writeFileSync('artifacts/failures.json', JSON.stringify([...failures.values()], null, 2));
  process.exit(0);
}

const path = 'triage-input/artifacts/failures.json';
if (!existsSync(path)) process.exit(0);
const items = read(path).filter(x => /^(PET|STORE)-\d{3}$/.test(x.id) && categories.has(x.kind)).slice(0, 40)
  .map(({ id, kind, expected, actual }) => ({ id, kind, ...(Number.isInteger(expected) && Number.isInteger(actual)
    && expected >= 100 && expected <= 599 && actual >= 100 && actual <= 599 ? { expected, actual } : {}) }));
const grouped = Object.groupBy(items, x => x.kind);
const advice = {
  connection: 'Check container startup and port mapping first.',
  timeout: 'Check service readiness and request duration first.',
  'http-status': 'Compare the expected status with the API contract and run logs.',
  assertion: 'Inspect the failed assertion and response in the Playwright report.',
  unknown: 'Inspect the Playwright report; the root cause is not clear.',
};
let output = '<!-- petstore-triage -->\n### Petstore CI: advisory triage\n';
for (const [kind, failures] of Object.entries(grouped)) {
  output += '- ' + failures.map(f => f.id + (f.expected ? ' (' + f.expected + ' → ' + f.actual + ')' : '')).join(', ') + ': ' + advice[kind] + '\n';
}
if (!items.length) output += 'No failed test records. Check lint, typecheck, container readiness or test selection in the workflow.\n';
if (items.length && process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL) {
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL,
        messages: [
          { role: 'system', content: 'You diagnose CI failures from structured evidence. Give one likely cluster and first troubleshooting check in at most three short sentences. Acknowledge uncertainty. No commands, links, mentions or fabricated facts.' },
          { role: 'user', content: JSON.stringify(items) },
        ],
      }),
    });
    if (!response.ok) throw new Error('AI unavailable');
    const raw = (await response.json()).choices?.[0]?.message?.content;
    if (typeof raw === 'string') {
      const safe = raw.slice(0, 850).replace(/[@<>\[\]!`]/g, '').replace(/https?:\/\/\S+/gi, '').replace(/\r?\n/g, ' ').trim();
      if (safe) output += '\nAI suggestion: ' + safe + '\n';
    }
  } catch { output += '\nAI unavailable; the checks above are rule-based.\n'; }
}
const run = process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID;
if (run) output += '\n[CI report](' + process.env.GITHUB_SERVER_URL + '/' + process.env.GITHUB_REPOSITORY + '/actions/runs/' + process.env.GITHUB_RUN_ID + ')\n';
writeFileSync('triage-comment.md', output);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, output);
