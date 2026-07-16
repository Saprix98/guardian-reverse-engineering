export const ROUTE_CHANGE_EVENT = 'sup-route-change-window';

export interface RouteChangeDetail {
  newUrl: string;
  oldUrl: string;
  source: 'pushState' | 'replaceState' | 'popstate' | 'hashchange' | 'polling';
}

/**
 * Receives route notifications from the MAIN-world bridge and provides a
 * polling fallback for pages that replace or lock browser APIs.
 */
export class RouteObserver {
  private currentUrl = window.location.href;
  private pollTimer?: number;
  private started = false;

  start(): void {
    if (this.started) return;
    this.started = true;
    window.addEventListener(ROUTE_CHANGE_EVENT, this.handleMainWorldRouteChange);
    this.pollTimer = window.setInterval(() => {
      if (window.location.href !== this.currentUrl) {
        this.emit(window.location.href, 'polling');
      }
    }, 500);
  }

  stop(): void {
    window.removeEventListener(ROUTE_CHANGE_EVENT, this.handleMainWorldRouteChange);
    if (this.pollTimer !== undefined) window.clearInterval(this.pollTimer);
    this.pollTimer = undefined;
    this.started = false;
  }

  private readonly handleMainWorldRouteChange = (event: Event): void => {
    const detail = (event as CustomEvent<RouteChangeDetail>).detail;
    if (!detail?.newUrl) return;
    this.emit(detail.newUrl, detail.source, detail.oldUrl);
  };

  private emit(
    newUrl: string,
    source: RouteChangeDetail['source'],
    reportedOldUrl?: string,
  ): void {
    if (newUrl === this.currentUrl) return;
    const oldUrl = reportedOldUrl ?? this.currentUrl;
    this.currentUrl = newUrl;

    void chrome.runtime.sendMessage({
      action: 'routeChange',
      data: { actionType: 11, url: newUrl, oldUrl, timestamp: Date.now(), source },
    }).catch(() => undefined);
  }
}
