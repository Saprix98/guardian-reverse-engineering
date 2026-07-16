import type { GuardianConfiguration } from '../shared/types.js';
import { STORAGE_KEYS } from '../shared/constants.js';
import { ChromeStorageRepository } from '../storage/chrome-storage.js';
import { DEPLOYMENT_URLS } from './deployment-urls.js';

export class ConfigurationService {
  private cachedConfigurationPromise: Promise<GuardianConfiguration> | null = null;

  constructor(private readonly storage: ChromeStorageRepository) {}

  load(): Promise<GuardianConfiguration> {
    if (!this.cachedConfigurationPromise) {
      this.cachedConfigurationPromise = this.loadUncached().catch(error => {
        this.cachedConfigurationPromise = null;
        throw error;
      });
    }

    return this.cachedConfigurationPromise;
  }

  private async loadUncached(): Promise<GuardianConfiguration> {
    const stored = await this.storage.get<GuardianConfiguration>(STORAGE_KEYS.configuration);
    const bundled = await this.loadBundledConfiguration();

    // Server endpoints are deployment constants. Persisted values from older
    // versions are deliberately ignored so the extension cannot reconnect to
    // retired infrastructure after an upgrade.
    const configuration: GuardianConfiguration = {
      ...bundled,
      ...stored,
      baseUrl: DEPLOYMENT_URLS.apiBaseUrl,
      wss: DEPLOYMENT_URLS.webSocketUrl,
      webSocketUrl: DEPLOYMENT_URLS.webSocketUrl,
    };

    await this.storage.set(STORAGE_KEYS.configuration, configuration);
    return configuration;
  }

  async update(patch: Partial<GuardianConfiguration>): Promise<GuardianConfiguration> {
    const current = await this.load();
    const updated: GuardianConfiguration = {
      ...current,
      ...patch,
      baseUrl: DEPLOYMENT_URLS.apiBaseUrl,
      wss: DEPLOYMENT_URLS.webSocketUrl,
      webSocketUrl: DEPLOYMENT_URLS.webSocketUrl,
    };
    await this.storage.set(STORAGE_KEYS.configuration, updated);
    this.cachedConfigurationPromise = Promise.resolve(updated);
    return updated;
  }

  private async loadBundledConfiguration(): Promise<GuardianConfiguration> {
    const response = await fetch(chrome.runtime.getURL('configuration.json'));
    if (!response.ok) throw new Error(`Unable to load configuration: ${response.status}`);
    return await response.json() as GuardianConfiguration;
  }
}
