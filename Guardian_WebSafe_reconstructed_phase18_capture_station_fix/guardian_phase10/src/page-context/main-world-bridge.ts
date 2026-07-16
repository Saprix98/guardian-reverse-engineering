const ROUTE_CHANGE_EVENT = 'sup-route-change-window';
const SHADOW_PATCH_SENTINEL = '__SUP_SHADOW_PATCH__';
const ROUTE_PATCH_SENTINEL = '__SUP_ROUTE_PATCH__';

type RouteSource = 'pushState' | 'replaceState' | 'popstate' | 'hashchange';

type GuardianWindow = Window & {
  __SUP_SHADOW_PATCH__?: boolean;
  __SUP_ROUTE_PATCH__?: boolean;
  __SUP_SHADOWS__?: WeakMap<Element, ShadowRoot>;
};

const guardianWindow = window as GuardianWindow;

function installShadowDomPatch(): void {
  if (guardianWindow[SHADOW_PATCH_SENTINEL]) return;
  guardianWindow[SHADOW_PATCH_SENTINEL] = true;

  const nativeAttachShadow = Element.prototype.attachShadow;
  if (typeof nativeAttachShadow !== 'function') return;

  const shadowRoots = new WeakMap<Element, ShadowRoot>();
  Object.defineProperty(guardianWindow, '__SUP_SHADOWS__', {
    value: shadowRoots,
    writable: false,
    configurable: false,
    enumerable: false,
  });

  Element.prototype.attachShadow = function attachGuardianShadow(
    init: ShadowRootInit,
  ): ShadowRoot {
    const shadowRoot = nativeAttachShadow.call(this, {
      ...(init ?? { mode: 'open' }),
      mode: 'open',
    });

    shadowRoots.set(this, shadowRoot);
    return shadowRoot;
  };
}

function dispatchRouteChange(
  oldUrl: string,
  newUrl: string,
  source: RouteSource,
): void {
  if (oldUrl === newUrl) return;

  window.dispatchEvent(new CustomEvent(ROUTE_CHANGE_EVENT, {
    detail: { oldUrl, newUrl, source },
  }));
}

function installRoutePatch(): void {
  if (guardianWindow[ROUTE_PATCH_SENTINEL]) return;
  guardianWindow[ROUTE_PATCH_SENTINEL] = true;

  const nativePushState = history.pushState.bind(history);
  const nativeReplaceState = history.replaceState.bind(history);

  history.pushState = function guardianPushState(...args): void {
    const oldUrl = location.href;
    nativePushState(...args);
    dispatchRouteChange(oldUrl, location.href, 'pushState');
  };

  history.replaceState = function guardianReplaceState(...args): void {
    const oldUrl = location.href;
    nativeReplaceState(...args);
    dispatchRouteChange(oldUrl, location.href, 'replaceState');
  };

  let lastUrl = location.href;
  const emitBrowserNavigation = (source: 'popstate' | 'hashchange'): void => {
    const newUrl = location.href;
    const oldUrl = lastUrl;
    lastUrl = newUrl;
    dispatchRouteChange(oldUrl, newUrl, source);
  };

  window.addEventListener('popstate', () => emitBrowserNavigation('popstate'));
  window.addEventListener('hashchange', () => emitBrowserNavigation('hashchange'));
}

installShadowDomPatch();
installRoutePatch();
