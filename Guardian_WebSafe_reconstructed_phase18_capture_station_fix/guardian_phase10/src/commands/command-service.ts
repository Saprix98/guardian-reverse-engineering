import type { RemoteCommand } from '../shared/types.js';
import type { CommandRouter } from './command-router.js';

export class CommandService {
  constructor(private readonly router: CommandRouter) {}

  execute(command: RemoteCommand): Promise<RemoteCommand> {
    return this.router.execute(command);
  }
}
