import type { RemoteCommand } from '../shared/types.js';
import type { CommandApiService } from './services/command-api-service.js';
import type { CommandService } from './command-service.js';

export class CommandCoordinator {
  private executing = false;

  constructor(
    private readonly commandApi: CommandApiService,
    private readonly commandService: CommandService,
  ) {}

  async synchronizeAndExecute(): Promise<void> {
    if (this.executing) return;
    this.executing = true;
    try {
      const commands = await this.commandApi.fetchPendingCommands();
      for (const command of commands) await this.executeAndReport(command);
    } finally {
      this.executing = false;
    }
  }

  async executeAndReport(command: RemoteCommand): Promise<RemoteCommand> {
    const result = await this.commandService.execute(command);
    await this.commandApi.updateCommand(result).catch(() => undefined);
    return result;
  }
}
