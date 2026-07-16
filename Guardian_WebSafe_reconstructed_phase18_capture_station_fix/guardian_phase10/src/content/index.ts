import { startGuardianContentRuntime } from './content-script.js';

const injectedAt = performance.now();

void startGuardianContentRuntime({
  injectTime: injectedAt,
  loadTime: performance.now() - injectedAt,
}).catch(error => {
  console.error('[Guardian] Content startup failed', error);
});
