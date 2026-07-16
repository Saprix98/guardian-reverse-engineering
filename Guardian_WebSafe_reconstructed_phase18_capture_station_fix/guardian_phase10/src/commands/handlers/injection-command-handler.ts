import { completeCommand, failCommand } from '../command-result.js';
import type {
  CommandData,
  CommandExecutionContext,
  CommandHandler,
  InjectionActionDefinition,
  InjectionDefinition,
  SiteDefinition,
} from '../command-types.js';
import type { InjectionRepository } from '../services/injection-repository.js';
import type { SiteCatalogService } from '../services/site-catalog-service.js';

export class InjectionCommandHandler implements CommandHandler {
  readonly actions = ['CREATE_INJECTION', 'UPDATE_INJECTION', 'DELETE_INJECTION'] as const;

  constructor(
    private readonly repository: InjectionRepository,
    private readonly siteCatalog: SiteCatalogService,
  ) {}

  async execute(context: CommandExecutionContext) {
    return context.action === 'DELETE_INJECTION'
      ? this.deleteInjection(context)
      : this.createOrUpdateInjection(context);
  }

  private async createOrUpdateInjection({ command, data }: CommandExecutionContext) {
    await this.repository.upsertStationInjection(data);
    let sites = await this.repository.getSites();
    if (data.injectionId) {
      try {
        sites = await this.siteCatalog.refresh();
      } catch {
        // The original implementation keeps the cached site catalog on refresh failure.
      }
    }

    const site = findSiteForInjection(sites, data.injectionId);
    const injection = site?.injections?.find(item => item.id === data.injectionId);
    if (injection && hasMissingRequiredParameter(data, injection)) {
      return failCommand(
        command,
        'Dropped CreateInjection: stationInjection has empty values for required parameters',
      );
    }

    if (site && injection) {
      await sendToMatchingTabs(site, {
        actionType: command.actionType,
        data: { stationInjection: data, injection, site },
      });
    }
    return completeCommand(command, 'Station recieved request successfully');
  }

  private async deleteInjection({ command, data }: CommandExecutionContext) {
    if (!data.injectionId) return failCommand(command, 'Injection ID is required for deletion');
    const removed = await this.repository.removeStationInjection(data.injectionId);
    const site = findSiteForInjection(await this.repository.getSites(), data.injectionId);
    const message = {
      actionType: command.actionType,
      data: { stationInjection: removed, injectionId: data.injectionId, id: data.id },
    };
    if (site) await sendToMatchingTabs(site, message);
    else await sendToAllTabs(message);
    return completeCommand(command, 'Injection deleted successfully');
  }
}

function findSiteForInjection(sites: SiteDefinition[], injectionId?: string): SiteDefinition | undefined {
  return sites.find(site => site.injections?.some(injection => injection.id === injectionId));
}

function hasMissingRequiredParameter(stationInjection: CommandData, injection: InjectionDefinition): boolean {
  const values = new Map(
    (stationInjection.parameters ?? [])
      .filter(parameter => parameter.injectionParameterId)
      .map(parameter => [parameter.injectionParameterId as string, parameter]),
  );

  const actionHasMissingValue = (action: InjectionActionDefinition): boolean => {
    for (const definition of action.parameters ?? []) {
      if (!definition.key || !definition.id) continue;
      const supplied = values.get(definition.id);
      const suppliedValue = supplied?.value ?? supplied?.actionValue ?? null;
      const effectiveValue = suppliedValue !== null && suppliedValue !== ''
        ? suppliedValue
        : (definition.value ?? null);
      if (effectiveValue === null || effectiveValue === '') return true;
    }
    return (action.subActions ?? []).some(actionHasMissingValue);
  };

  return (injection.actions ?? []).some(actionHasMissingValue);
}

async function sendToMatchingTabs(site: SiteDefinition, message: unknown): Promise<void> {
  const patterns = (site.urls ?? [])
    .map(item => toMatchPattern(item.url))
    .filter((pattern): pattern is string => Boolean(pattern));
  if (!patterns.length) return;
  const tabs = await chrome.tabs.query({ url: patterns });
  await Promise.all(tabs.map(tab => tab.id === undefined ? undefined : safeSend(tab.id, message)));
}

async function sendToAllTabs(message: unknown): Promise<void> {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map(tab => tab.id === undefined ? undefined : safeSend(tab.id, message)));
}

async function safeSend(tabId: number, message: unknown): Promise<void> {
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch {
    // Tabs without the content script are expected and ignored by the original bundle.
  }
}

function toMatchPattern(url?: string): string | undefined {
  if (!url) return undefined;
  if (url.includes('*')) return url;
  try {
    return `*://${new URL(url).hostname}/*`;
  } catch {
    return undefined;
  }
}
