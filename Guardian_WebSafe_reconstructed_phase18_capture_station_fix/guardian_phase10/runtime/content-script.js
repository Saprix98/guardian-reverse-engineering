/** Loads the original content runtime while preserving document_start timing. */
const injectedAt = performance.now();

void import(chrome.runtime.getURL('assets/s388d7614-D_1LdGfr.js'))
  .then(({ onExecute }) => onExecute?.({
    perf: {
      injectTime: injectedAt,
      loadTime: performance.now() - injectedAt,
    },
  }))
  .catch((error) => console.error('[Guardian content] startup failed', error));
