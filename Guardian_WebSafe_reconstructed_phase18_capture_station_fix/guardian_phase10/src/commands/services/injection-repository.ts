import type { ChromeStorageRepository } from '../../storage/chrome-storage.js';
import type { CommandData, SiteDefinition } from '../command-types.js';

const SITES_KEY = 'locals';
const STATION_INJECTIONS_KEY = 'details';

export class InjectionRepository {
  constructor(private readonly storage: ChromeStorageRepository) {}

  async getSites(): Promise<SiteDefinition[]> {
    return (await this.storage.get<SiteDefinition[]>(SITES_KEY)) ?? [];
  }

  async replaceSites(sites: SiteDefinition[]): Promise<void> {
    await this.storage.set(SITES_KEY, sites);
  }

  async getStationInjections(): Promise<CommandData[]> {
    return (await this.storage.get<CommandData[]>(STATION_INJECTIONS_KEY)) ?? [];
  }

  async upsertStationInjection(injection: CommandData): Promise<void> {
    const current = await this.getStationInjections();
    const index = current.findIndex(item =>
      injection.id ? item.id === injection.id : item.injectionId === injection.injectionId,
    );
    if (index >= 0) current[index] = injection;
    else current.push(injection);
    await this.storage.set(STATION_INJECTIONS_KEY, current);
  }

  async removeStationInjection(injectionId: string): Promise<CommandData | undefined> {
    const current = await this.getStationInjections();
    const removed = current.find(item => item.injectionId === injectionId);
    await this.storage.set(
      STATION_INJECTIONS_KEY,
      current.filter(item => item.injectionId !== injectionId),
    );
    return removed;
  }
}
