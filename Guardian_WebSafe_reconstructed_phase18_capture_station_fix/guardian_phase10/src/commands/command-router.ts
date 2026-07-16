import type { RemoteCommand } from '../shared/types.js';
import { failCommand } from './command-result.js';
import type { CommandData, CommandHandler } from './command-types.js';
import { resolveActionName, resolveEventName } from './command-vocabulary.js';

export interface CommandFailureLogger {
  logFailure(command: RemoteCommand, error: unknown): Promise<void>;
}

export class CommandRouter {
  private readonly handlers = new Map<string, CommandHandler>();

  constructor(
    handlers: readonly CommandHandler[],
    private readonly failureLogger?: CommandFailureLogger,
  ) {
    for (const handler of handlers) {
      for (const action of handler.actions) {
        if (this.handlers.has(action)) throw new Error(`Duplicate command handler for ${action}`);
        this.handlers.set(action, handler);
      }
    }
  }

  async execute(command: RemoteCommand): Promise<RemoteCommand> {
    try {
      const event = resolveEventName(command.eventType);
      if (event !== 'BROADCAST_MESSAGE_TO_STATION') {
        return failCommand(command, `Unknown eventType: ${String(command.eventType)}`);
      }

      const action = resolveActionName(command.actionType);
      if (!action) return failCommand(command, `Unknown actionType: ${String(command.actionType)}`);
      const handler = this.handlers.get(action);
      if (!handler) return failCommand(command, `Action ${action} is not migrated yet`);

      const data = parseCommandData(command.data);
      return await handler.execute({ command, action, data });
    } catch (error) {
      await this.failureLogger?.logFailure(command, error).catch(() => undefined);
      return failCommand(command, error instanceof Error ? error.message : String(error));
    }
  }
}

function parseCommandData(value: RemoteCommand['data']): CommandData {
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Command data must be a JSON object');
      }
      return parsed as CommandData;
    } catch (error) {
      throw new Error(`Command pre-parse failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Command data must be an object');
  }
  return value as CommandData;
}
