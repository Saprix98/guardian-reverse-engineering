import { RootGuardian } from './core/root-guardian.js';
import { ROUTE_CHANGE_EVENT, RouteObserver, type RouteChangeDetail } from './core/route-observer.js';
import { InjectionRuntime, type ContentInjectionState } from './injections/injection-runtime.js';
import { CryptoAddressMonitor } from './security/crypto-address-detector.js';

export interface ContentStartupMetrics { injectTime: number; loadTime: number; }

type LegacyContentMessage = {
  action?: string;
  data?: Record<string, unknown>;
};

/** New readable content runtime reconstructed from the distribution bundle. */
export async function startGuardianContentRuntime(metrics: ContentStartupMetrics): Promise<void> {
  const routeObserver = new RouteObserver();
  const injectionRuntime = new InjectionRuntime();
  const rootGuardian = new RootGuardian('sup-root', root => { root.hidden = true; });
  const addressMonitor = new CryptoAddressMonitor(addresses => {
    void chrome.runtime.sendMessage({ action: 'checkMaliciousAddresses', data: { addresses, url: location.href } })
      .catch(() => undefined);
  });

  routeObserver.start();
  rootGuardian.start();
  addressMonitor.start();

  window.addEventListener('sup-self-init', event => {
    const detail = (event as CustomEvent<ContentInjectionState>).detail;
    if (detail?.site) injectionRuntime.initialize(detail);
  });

  window.addEventListener(ROUTE_CHANGE_EVENT, event => {
    const detail = (event as CustomEvent<RouteChangeDetail>).detail;
    injectionRuntime.routeChanged();
  });

  chrome.runtime.onMessage.addListener((message: LegacyContentMessage, _sender, sendResponse) => {
    try {
      if (message?.action === 'GUARDIAN_PING' || message?.data?.type === 'GUARDIAN_PING') {
        sendResponse({ ok: true, url: location.href, metrics });
        return;
      }
      if (message?.action === 'siteLoaded' && message.data) {
        injectionRuntime.initialize(message.data as unknown as ContentInjectionState);
      } else if (message?.action === 'injectionAdded' || message?.action === 'injectionUpdated') {
        injectionRuntime.updateStationInjection(message.data ?? {});
      } else if (message?.action === 'injectionDeleted') {
        const id = String(message.data?.id ?? message.data?.injectionId ?? '');
        if (id) injectionRuntime.deleteStationInjection(id);
      }
      sendResponse({ ok: true });
    } catch (error) {
      sendResponse({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });
}
