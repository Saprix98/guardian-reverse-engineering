import type { CommandService } from '../services/command-service.js';
import type { CaptureService } from '../services/capture-service.js';
import { MESSAGE_TYPES } from '../../shared/constants.js';
import type { RemoteCommand } from '../../shared/types.js';

export class RuntimeMessageRouter {
  constructor(
    private readonly captureService: CaptureService,
    private readonly commandService: CommandService,
  ) {}

  register(): void {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      void this.handle(message, sender)
        .then(result => sendResponse({ ok: true, result }))
        .catch(error => sendResponse({ ok: false, error: this.errorMessage(error) }));
      return true;
    });
  }

  private async handle(message: unknown, sender: chrome.runtime.MessageSender): Promise<unknown> {
    if (!message || typeof message !== 'object') throw new Error('Invalid runtime message');
    const input = message as Record<string, unknown>;

    const messageType = input.type ?? input.action;
    switch (messageType) {
      case MESSAGE_TYPES.ping:
        return { pong: true, tabId: sender.tab?.id };
      case MESSAGE_TYPES.captureVisibleTab:
        return this.captureService.captureVisibleTab(sender.tab?.windowId);
      case MESSAGE_TYPES.captureMhtml:
        return this.captureService.captureTabAsMhtml(this.requireTabId(input.tabId, sender));
      case MESSAGE_TYPES.executeRemoteCommand:
        return this.commandService.execute(input.command as RemoteCommand);
      case 'routeChange':
        return { accepted: true, tabId: sender.tab?.id, route: input.data };
      case 'checkMaliciousAddresses':
        return { accepted: true, tabId: sender.tab?.id, scan: input.data };
      default:
        throw new Error(`Unsupported runtime message: ${String(messageType)}`);
    }
  }

  private requireTabId(value: unknown, sender: chrome.runtime.MessageSender): number {
    const tabId = typeof value === 'number' ? value : sender.tab?.id;
    if (tabId === undefined) throw new Error('The operation requires a tab ID');
    return tabId;
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
