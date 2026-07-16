import { API_ENDPOINTS } from '../../api/endpoints.js';
import type { GuardianHttpClient } from '../../background/services/http-client.js';
import type { GuardianConfiguration, RemoteCommand } from '../../shared/types.js';

interface CommandsQueryResult { commands?: { nodes?: RemoteCommand[] } }

export class CommandApiService {
  constructor(
    private readonly configuration: GuardianConfiguration,
    private readonly httpClient: GuardianHttpClient,
  ) {}

  async fetchPendingCommands(): Promise<RemoteCommand[]> {
    const stationId = this.configuration.stationId;
    if (!stationId) return [];
    const query = `
      query {
        commands(
          stationId: ${JSON.stringify(stationId)}
          where: { status: { eq: PENDING } }
          order: [{ created: ASC }]
          first: 1000
        ) {
          nodes { id officeId initiatorUserId eventType actionType data status statusDescription toUserName }
        }
      }`;
    const result = await this.httpClient.graphql<CommandsQueryResult>(query);
    return result.commands?.nodes ?? [];
  }

  async updateCommand(command: RemoteCommand): Promise<void> {
    const stationId = this.configuration.stationId;
    if (!stationId) throw new Error('Cannot report command status without stationId');

    const status = normalizeStatus(command.status);
    const eventCode = statusToEventCode(status);
    const statusDescription = typeof command.statusDescription === 'string'
      ? sanitizeStatusDescription(command.statusDescription)
      : undefined;

    await this.httpClient.request(API_ENDPOINTS.updateCommand, {
      method: 'POST',
      body: JSON.stringify({
        command_id: command.id,
        commandId: command.id,
        station_id: stationId,
        stationId,
        event_code: eventCode,
        eventCode,
        status: status.toLowerCase(),
        result: command.result ?? null,
        error: status === 'FAILED'
          ? { code: 'COMMAND_EXECUTION_FAILED', message: statusDescription ?? 'Command failed' }
          : null,
        status_description: statusDescription,
        statusDescription,
        timestamp: new Date().toISOString(),
      }),
    });
  }
}

function normalizeStatus(status: RemoteCommand['status']): 'ACKNOWLEDGED' | 'RUNNING' | 'COMPLETED' | 'FAILED' {
  const normalized = String(status ?? '').toUpperCase();
  if (normalized === 'ACKNOWLEDGED' || normalized === 'RUNNING' || normalized === 'COMPLETED') return normalized;
  return 'FAILED';
}

function statusToEventCode(status: ReturnType<typeof normalizeStatus>): 'e0' | 'e1' | 'e2' | 'e3' {
  switch (status) {
    case 'ACKNOWLEDGED': return 'e0';
    case 'RUNNING': return 'e1';
    case 'COMPLETED': return 'e2';
    case 'FAILED': return 'e3';
  }
}

function sanitizeStatusDescription(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
}
