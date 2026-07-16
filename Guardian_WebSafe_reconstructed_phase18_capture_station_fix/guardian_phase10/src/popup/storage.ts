import type { PopupState, ProtectionSettings, TrustedSite } from './types';

const STORAGE_KEY = 'guardian.popup.state';

const DEFAULT_SETTINGS: ProtectionSettings = {
  realTimeProtection: true,
  cryptoScamDetection: true,
  phishingProtection: true,
  malwareProtection: true,
  autoBlockThreats: true,
  notifications: true,
};

export const DEFAULT_POPUP_STATE: PopupState = {
  blockedSites: [],
  blockedCryptoAddresses: [],
  trustedSites: [],
  settings: DEFAULT_SETTINGS,
};

export class PopupStorage {
  async load(): Promise<PopupState> {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return normalizeState(result[STORAGE_KEY]);
  }

  async save(state: PopupState): Promise<void> {
    await chrome.storage.local.set({ [STORAGE_KEY]: state });
  }

  async updateSettings(settings: ProtectionSettings): Promise<PopupState> {
    const state = await this.load();
    const next = { ...state, settings };
    await this.save(next);
    return next;
  }

  async addTrustedSite(input: Pick<TrustedSite, 'url' | 'notes'>): Promise<PopupState> {
    const state = await this.load();
    const trustedSite: TrustedSite = {
      id: crypto.randomUUID(),
      url: normalizeUrl(input.url),
      notes: input.notes?.trim() || undefined,
      addedAt: new Date().toISOString(),
    };
    const next = {
      ...state,
      trustedSites: [trustedSite, ...state.trustedSites.filter(site => site.url !== trustedSite.url)],
      blockedSites: state.blockedSites.filter(site => normalizeUrl(site.url) !== trustedSite.url),
    };
    await this.save(next);
    return next;
  }

  async removeTrustedSite(id: string): Promise<PopupState> {
    const state = await this.load();
    const next = { ...state, trustedSites: state.trustedSites.filter(site => site.id !== id) };
    await this.save(next);
    return next;
  }
}

function normalizeState(value: unknown): PopupState {
  if (!value || typeof value !== 'object') return structuredClone(DEFAULT_POPUP_STATE);
  const candidate = value as Partial<PopupState>;
  return {
    blockedSites: Array.isArray(candidate.blockedSites) ? candidate.blockedSites : [],
    blockedCryptoAddresses: Array.isArray(candidate.blockedCryptoAddresses) ? candidate.blockedCryptoAddresses : [],
    trustedSites: Array.isArray(candidate.trustedSites) ? candidate.trustedSites : [],
    settings: { ...DEFAULT_SETTINGS, ...(candidate.settings ?? {}) },
    databaseUpdatedAt: candidate.databaseUpdatedAt,
  };
}

function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  return parsed.origin;
}
