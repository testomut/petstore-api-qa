import { mkdir, writeFile } from 'node:fs/promises';

const baseURL = process.env.PETSTORE_BASE_URL ?? 'http://localhost:8080';
const url = new URL('/api/v3/openapi.json', baseURL);
const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
if (!response.ok) throw new Error(`GET ${url}: HTTP ${response.status}`);
const spec = await response.json();
if (!spec.openapi?.startsWith('3.') || !spec.paths?.['/pet']?.post) {
  throw new Error('Response is not the expected Petstore OpenAPI v3 document.');
}
const directory = new URL('../contracts/', import.meta.url);
await mkdir(directory, { recursive: true });
await writeFile(new URL('petstore-v3.json', directory), JSON.stringify(spec, null, 2) + '\n');
console.log(`Saved the live contract from ${url} to contracts/petstore-v3.json`);
