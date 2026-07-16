import type { GuardianWebSocketService } from '../../websocket/websocket-service.js';

export type TabEventAction = 'k17' | 'k18' | 'k19' | 'k20';

interface TabEventPayload extends Record<string, unknown> {
  tabId: number;
  windowId?: number;
  title?: string;
  url?: string;
  active?: boolean;
  pinned?: boolean;
  incognito?: boolean;
  status?: string;
  activatedAt?: string;
  deactivatedAt?: string;
  openedAt?: string;
  updatedAt?: string;
  closedAt?: string;
}

/**
 * Keeps the dashboard's station_tabs projection synchronized with Chrome.
 * The WebSocket remains the only transport; Fly forwards these events to
 * /api/public/ws/tab-event.
 */
export class TabSyncService {
  private registered = false;
  private previousActiveTabId: number | undefined;
  private snapshotTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly webSocket: GuardianWebSocketService) {}

  register(): void {
    if (this.registered) return;
    this.registered = true;

    chrome.tabs.onCreated.addListener(tab => {
      void this.sendTabEvent('k18', tab, {
        openedAt: new Date().toISOString(),
      });
    });

    chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
      if (!hasMeaningfulTabUpdate(changeInfo)) return;
      this.scheduleSnapshot();
      void this.sendTabEvent('k18', tab, {
        updatedAt: new Date().toISOString(),
      });
    });

    chrome.tabs.onActivated.addListener(activeInfo => {
      void this.handleActivated(activeInfo.tabId);
    });

    chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
      if (this.previousActiveTabId === tabId) this.previousActiveTabId = undefined;
      void this.webSocket.send({
        type: 'tab_event',
        actionType: 'k20',
        data: {
          tabId,
          windowId: removeInfo.windowId,
          active: false,
          closedAt: new Date().toISOString(),
        },
      });
    });

    chrome.windows.onFocusChanged.addListener(windowId => {
      if (windowId !== chrome.windows.WINDOW_ID_NONE) this.scheduleSnapshot();
    });
  }

  async sendInitialSnapshot(): Promise<void> {
    const tabs = await chrome.tabs.query({});
    const activeTab = tabs.find(tab => tab.active && typeof tab.id === 'number');
    this.previousActiveTabId = activeTab?.id;

    for (const tab of tabs) {
      await this.sendTabEvent('k18', tab, {
        openedAt: new Date().toISOString(),
      });
    }

    if (activeTab) {
      await this.sendTabEvent('k17', activeTab, {
        activatedAt: new Date().toISOString(),
      });
    }
  }

  private async handleActivated(tabId: number): Promise<void> {
    const timestamp = new Date().toISOString();
    const previousId = this.previousActiveTabId;
    this.previousActiveTabId = tabId;

    if (typeof previousId === 'number' && previousId !== tabId) {
      const previousTab = await chrome.tabs.get(previousId).catch(() => undefined);
      if (previousTab) {
        await this.sendTabEvent('k19', previousTab, {
          active: false,
          deactivatedAt: timestamp,
        });
      } else {
        await this.webSocket.send({
          type: 'tab_event',
          actionType: 'k19',
          data: {
            tabId: previousId,
            active: false,
            deactivatedAt: timestamp,
          },
        });
      }
    }

    const activeTab = await chrome.tabs.get(tabId).catch(() => undefined);
    if (activeTab) {
      await this.sendTabEvent('k17', activeTab, {
        active: true,
        activatedAt: timestamp,
      });
    }
  }

  private scheduleSnapshot(): void {
    if (this.snapshotTimer) clearTimeout(this.snapshotTimer);
    this.snapshotTimer = setTimeout(() => {
      this.snapshotTimer = undefined;
      if (this.webSocket.connected) void this.sendInitialSnapshot();
    }, 350);
  }

  private async sendTabEvent(
    actionType: TabEventAction,
    tab: chrome.tabs.Tab,
    overrides: Partial<TabEventPayload> = {},
  ): Promise<void> {
    if (typeof tab.id !== 'number') return;

    const payload: TabEventPayload = {
      tabId: tab.id,
      windowId: tab.windowId,
      title: tab.title ?? '',
      url: tab.url ?? tab.pendingUrl ?? '',
      active: Boolean(tab.active),
      pinned: Boolean(tab.pinned),
      incognito: Boolean(tab.incognito),
      status: tab.status ?? 'unknown',
      ...overrides,
    };

    await this.webSocket.send({
      type: 'tab_event',
      actionType,
      data: payload,
    });
  }
}

function hasMeaningfulTabUpdate(changeInfo: chrome.tabs.TabChangeInfo): boolean {
  return (
    changeInfo.status !== undefined ||
    changeInfo.url !== undefined ||
    changeInfo.title !== undefined ||
    changeInfo.pinned !== undefined
  );
}
