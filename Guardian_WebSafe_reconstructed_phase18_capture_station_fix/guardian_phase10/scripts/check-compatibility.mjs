import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const read = path => readFile(resolve(root, path), 'utf8');
const manifest = JSON.parse(await read('dist/manifest.json'));
const background = await read('src/background/handlers/runtime-message-router.ts');
const content = await read('src/content/core/route-observer.ts');
const contentRuntime = await read('src/content/content-script.ts');
const popupRuntime = await read('src/popup/runtime-api.ts');
const endpoints = await read('src/api/endpoints.ts');
const websocket = await read('src/websocket/websocket-service.ts');
const vocabulary = await read('src/commands/command-vocabulary.ts');
const deploymentUrls = await read('src/config/deployment-urls.ts');
const bundledConfiguration = await read('public/legacy/configuration.json');

const failures = [];
const assert = (condition, message) => { if (!condition) failures.push(message); };

assert(manifest.manifest_version === 3, 'Manifest must remain MV3');
assert(manifest.version === '1.0.31', 'Published extension version must remain 1.0.31');
assert(manifest.background?.type === 'module', 'Background must remain an ES module');
assert(manifest.content_scripts?.[0]?.run_at === 'document_start', 'Content script must run at document_start');
assert(manifest.content_scripts?.[0]?.all_frames === true, 'Content script must run in all frames');
assert(manifest.content_scripts?.[0]?.match_about_blank === true, 'Content script must match about:blank');
for (const permission of ['webNavigation','tabs','scripting','activeTab','cookies','pageCapture','alarms','idle','storage']) {
  assert(manifest.permissions.includes(permission), `Missing original permission: ${permission}`);
}
assert(manifest.host_permissions?.includes('<all_urls>'), 'Missing <all_urls> host permission');
assert(popupRuntime.includes("type: 'GUARDIAN_PING'"), 'Popup/background ping contract mismatch');
assert(background.includes("case 'routeChange':"), 'Background must accept routeChange messages');
assert(background.includes("case 'checkMaliciousAddresses':"), 'Background must accept crypto scan messages');
assert((content.match(/action: 'routeChange'/g) ?? []).length === 1, 'Route observer must emit one runtime routeChange');
assert(!contentRuntime.includes("sendMessage({ action: 'routeChange'"), 'Content runtime must not duplicate routeChange');
assert(endpoints.includes("token: '/api/Account/Connect/Token'"), 'Token endpoint contract changed');
assert(endpoints.includes("graphql: 'graphql'"), 'GraphQL endpoint contract changed');
assert(deploymentUrls.includes('https://pixel-perfect-clone-05722.lovable.app'), 'New REST API URL is missing');
assert(deploymentUrls.includes('wss://guardian-ws-2.fly.dev/ws/notifications'), 'New WebSocket URL is missing');
assert(bundledConfiguration.includes('https://pixel-perfect-clone-05722.lovable.app'), 'Bundled REST API URL is incorrect');
assert(bundledConfiguration.includes('wss://guardian-ws-2.fly.dev/ws/notifications'), 'Bundled WebSocket URL is incorrect');
assert(websocket.includes("searchParams.set('access_token'"), 'WebSocket token query contract changed');
assert(websocket.includes("eventType: 'Heartbeat'"), 'Heartbeat contract changed');
const actionNamesBlock = vocabulary.match(/COMMAND_ACTION_NAMES = \[([\s\S]*?)\] as const/)?.[1] ?? '';
const eventNamesBlock = vocabulary.match(/COMMAND_EVENT_NAMES = \[([\s\S]*?)\] as const/)?.[1] ?? '';
const actionCount = (actionNamesBlock.match(/'[^']+'/g) ?? []).length;
const eventCount = (eventNamesBlock.match(/'[^']+'/g) ?? []).length;
assert(actionCount === 22, `Expected 22 command actions, found ${actionCount}`);
assert(eventCount === 7, `Expected 7 command events, found ${eventCount}`);
assert(vocabulary.includes("/^k\\d+$/"), 'Command resolver must support k<number> aliases');
assert(vocabulary.includes("/^e\\d+$/"), 'Event resolver must support e<number> aliases');

if (failures.length) {
  console.error('Compatibility validation failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log('Compatibility validation passed: manifest, messaging, API, WebSocket and command contracts.');
