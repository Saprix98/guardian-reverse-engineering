import type { ConfigurationService } from '../../config/configuration-service.js';
import type { ChromeStorageRepository } from '../../storage/chrome-storage.js';

/**
 * The distributed bundle spells this concept "suspicied mode". Its storage
 * accessor is minified, so this adapter accepts the known historical key
 * variants while preserving an explicit API for the reconstructed code.
 */
export class ModeService {
  constructor(
    private readonly storage: ChromeStorageRepository,
    private readonly configurationService: ConfigurationService,
  ) {}

  async isMonitoringEnabled(): Promise<boolean> {
    const directValues = await Promise.all([
      this.storage.get<boolean>('suspiciedMode'),
      this.storage.get<boolean>('suspiciousMode'),
      this.storage.get<boolean>('redMode'),
    ]);
    const explicitValue = directValues.find(value => typeof value === 'boolean');
    if (typeof explicitValue === 'boolean') return explicitValue;

    const configuration = await this.configurationService.load();
    for (const key of ['suspiciedMode', 'suspiciousMode', 'isEnabled']) {
      const value = configuration[key];
      if (typeof value === 'boolean') return value;
    }

    // Existing installations with a configured station were treated as active
    // by the surrounding legacy flow after installation/pairing completed.
    return Boolean(configuration.stationId);
  }
}
