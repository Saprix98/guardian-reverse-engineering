import type { RemoteCommand } from '../shared/types.js';

export function completeCommand(
  command: RemoteCommand,
  statusDescription: string,
  result?: Record<string, unknown>,
): RemoteCommand {
  return { ...command, status: 'COMPLETED', statusDescription, ...(result ? { result } : {}) };
}

export function failCommand(command: RemoteCommand, statusDescription: string): RemoteCommand {
  return { ...command, status: 'FAILED', statusDescription };
}
