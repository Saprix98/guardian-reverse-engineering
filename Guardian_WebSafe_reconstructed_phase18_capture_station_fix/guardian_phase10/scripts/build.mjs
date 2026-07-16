import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(resolve(root, 'public/legacy'), dist, { recursive: true });
await cp(resolve(root, 'manifest.json'), resolve(dist, 'manifest.json'));
await cp(resolve(root, 'runtime/service-worker.js'), resolve(dist, 'service-worker.js'));
await cp(resolve(root, 'runtime/content-script.js'), resolve(dist, 'content-script.js'));
await cp(resolve(root, 'runtime/index.html'), resolve(dist, 'index.html'));
await cp(resolve(root, 'runtime/popup-entry.js'), resolve(dist, 'popup-entry.js'));
await writeFile(resolve(dist, 'BUILD_INFO.txt'), 'Compatibility build preserving Guardian WebSafe 1.0.30 behavior.\n');
console.log(`Built extension at ${dist}`);
