import { access, readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const dist = resolve(root, 'dist');
const manifest = JSON.parse(await readFile(resolve(dist, 'manifest.json'), 'utf8'));
const required = [
  manifest.background.service_worker,
  ...manifest.content_scripts.flatMap(entry => entry.js ?? []),
  ...manifest.content_scripts.flatMap(entry => entry.css ?? []),
  manifest.action.default_popup,
  ...Object.values(manifest.icons ?? {}),
];
for (const file of required) await access(resolve(dist, file));

const files = await readdir(dist, { recursive: true });
const legacyBundlePattern = /s[0-9a-f]{8}-.*\.js$/i;
const legacyBundles = files.filter(file => legacyBundlePattern.test(file));
if (legacyBundles.length) throw new Error(`Legacy bundles found: ${legacyBundles.join(', ')}`);

for (const entry of ['service-worker.js', 'content-script.js', 'main-world-bridge.js']) {
  const code = await readFile(resolve(dist, entry), 'utf8');
  if (code.includes('sd0ca4297-DODERWi') || code.includes('s388d7614-D_1LdGfr')) {
    throw new Error(`${entry} still references the original bundle`);
  }
}
console.log(`Phase 9 validation passed: ${required.length} manifest assets, no original bundles.`);
