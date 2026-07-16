export type CryptoNetwork = 'BITCOIN' | 'ETHEREUM' | 'LITECOIN' | 'XRP';

export interface DetectedCryptoAddress {
  network: CryptoNetwork;
  address: string;
}

const PATTERNS: ReadonlyArray<{ network: CryptoNetwork; pattern: RegExp }> = [
  { network: 'ETHEREUM', pattern: /\b0x[a-fA-F0-9]{40}\b/g },
  { network: 'BITCOIN', pattern: /\b(?:bc1[ac-hj-np-z02-9]{25,90}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g },
  { network: 'LITECOIN', pattern: /\b(?:ltc1[ac-hj-np-z02-9]{25,90}|[LM3][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g },
  { network: 'XRP', pattern: /\br[1-9A-HJ-NP-Za-km-z]{24,34}\b/g },
];

export function detectCryptoAddresses(text: string): DetectedCryptoAddress[] {
  const unique = new Map<string, DetectedCryptoAddress>();
  for (const { network, pattern } of PATTERNS) {
    pattern.lastIndex = 0;
    for (const match of text.matchAll(pattern)) {
      const address = match[0];
      unique.set(`${network}:${address}`, { network, address });
    }
  }
  return [...unique.values()];
}

export class CryptoAddressMonitor {
  private observer?: MutationObserver;
  private timer?: number;
  private lastFingerprint = '';

  constructor(private readonly onAddresses: (addresses: DetectedCryptoAddress[]) => void) {}

  start(): void {
    const schedule = (): void => {
      if (this.timer !== undefined) window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.scan(), 250);
    };
    this.observer = new MutationObserver(schedule);
    this.observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    schedule();
  }

  stop(): void {
    this.observer?.disconnect();
    if (this.timer !== undefined) window.clearTimeout(this.timer);
  }

  private scan(): void {
    const addresses = detectCryptoAddresses(document.body?.innerText ?? '');
    const fingerprint = addresses.map(item => `${item.network}:${item.address}`).sort().join('|');
    if (fingerprint === this.lastFingerprint) return;
    this.lastFingerprint = fingerprint;
    if (addresses.length > 0) this.onAddresses(addresses);
  }
}
