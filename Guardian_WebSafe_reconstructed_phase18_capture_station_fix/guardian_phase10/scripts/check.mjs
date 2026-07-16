import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const dist = resolve(new URL('../dist', import.meta.url).pathname);
const manifest = JSON.parse(await readFile(resolve(dist, 'manifest.json'), 'utf8'));
const required = [
  manifest.background.service_worker,
  ...manifest.content_scripts.flatMap(entry => entry.js ?? []),
  ...manifest.content_scripts.flatMap(entry => entry.css ?? []),
  manifest.action.default_popup,
];
for (const relativePath of required) await access(resolve(dist, relativePath));
console.log(`Manifest references ${required.length} existing runtime files.`);
