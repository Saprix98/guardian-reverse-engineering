import { completeCommand } from '../command-result.js';
import type { CommandExecutionContext, CommandHandler } from '../command-types.js';

export class TabCommandHandler implements CommandHandler {
  readonly actions = ['CLOSE_TAB', 'NAVIGATE_BACKWARDS', 'NAVIGATE_FORWARDS', 'REFRESH_TAB'] as const;

  async execute({ action, command, data }: CommandExecutionContext) {
    const tabId = requireTabId(data.tabId);
    switch (action) {
      case 'CLOSE_TAB':
        await chrome.tabs.remove(tabId);
        return completeCommand(command, 'Tab closed success');
      case 'NAVIGATE_BACKWARDS':
        await chrome.tabs.goBack(tabId);
        return completeCommand(command, 'Tab Backwards success');
      case 'NAVIGATE_FORWARDS':
        await chrome.tabs.goForward(tabId);
        return completeCommand(command, 'Tab Forwards success');
      case 'REFRESH_TAB':
        await chrome.tabs.reload(tabId);
        return completeCommand(command, 'Tab refreshed');
      default:
        throw new Error(`Unsupported tab action: ${action}`);
    }
  }
}

function requireTabId(value: unknown): number {
  const tabId = Number(value);
  if (!Number.isInteger(tabId) || tabId < 0) throw new Error('A valid tabId is required');
  return tabId;
}
