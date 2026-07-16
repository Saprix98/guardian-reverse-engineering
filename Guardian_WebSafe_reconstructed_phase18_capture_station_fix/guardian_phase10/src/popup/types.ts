export type ThreatCategory = 'phishing' | 'malware' | 'crypto-scam' | 'tracking' | 'fraud';

export interface BlockedSite {
  id: string;
  url: string;
  category: ThreatCategory;
  reason: string;
  blockedAt: string;
}

export interface BlockedCryptoAddress {
  id: string;
  address: string;
  network: string;
  symbol?: string;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  detectedAt: string;
  serverId?: string;
}

export interface TrustedSite {
  id: string;
  url: string;
  notes?: string;
  addedAt: string;
}

export interface ProtectionSettings {
  realTimeProtection: boolean;
  cryptoScamDetection: boolean;
  phishingProtection: boolean;
  malwareProtection: boolean;
  autoBlockThreats: boolean;
  notifications: boolean;
}

export interface PopupState {
  blockedSites: BlockedSite[];
  blockedCryptoAddresses: BlockedCryptoAddress[];
  trustedSites: TrustedSite[];
  settings: ProtectionSettings;
  databaseUpdatedAt?: string;
}
