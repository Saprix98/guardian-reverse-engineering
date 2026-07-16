import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const runtimeBuild = resolve(root, 'runtime-build');
const popupBuild = resolve(root, 'reconstructed-popup');

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const filename of ['configuration.json', 'overlay.css', 'logo192.png', 'logo512.png', 'favicon.ico']) {
  await cp(resolve(root, 'public/legacy', filename), resolve(dist, filename));
}

await cp(resolve(root, 'manifest.json'), resolve(dist, 'manifest.json'));
await cp(resolve(runtimeBuild, 'background/service-worker.js'), resolve(dist, 'service-worker.js'));
await cp(resolve(runtimeBuild, 'background/service-worker.js.map'), resolve(dist, 'service-worker.js.map'));
await cp(resolve(runtimeBuild, 'content/content-script.js'), resolve(dist, 'content-script.js'));
await cp(resolve(runtimeBuild, 'content/content-script.js.map'), resolve(dist, 'content-script.js.map'));
await cp(resolve(runtimeBuild, 'page-context/main-world-bridge.js'), resolve(dist, 'main-world-bridge.js'));
await cp(resolve(runtimeBuild, 'page-context/main-world-bridge.js.map'), resolve(dist, 'main-world-bridge.js.map'));

const popupHtmlPath = resolve(popupBuild, 'popup.html');
let popupHtml = await readFile(popupHtmlPath, 'utf8');
popupHtml = popupHtml.replace(/<title>.*?<\/title>/, '<title>Guardian WebSafe</title>');
await writeFile(resolve(dist, 'index.html'), popupHtml);
await cp(resolve(popupBuild, 'assets'), resolve(dist, 'assets'), { recursive: true });

await writeFile(resolve(dist, 'BUILD_INFO.txt'), [
  'Guardian WebSafe reconstructed Phase 12 CSP-safe MAIN-world bridge build.',
  'Active runtime uses only the reconstructed TypeScript/React implementation.',
  'No original minified JavaScript bundle is included.',
  '',
].join('\n'));
console.log(`Built reconstructed extension at ${dist}`);
