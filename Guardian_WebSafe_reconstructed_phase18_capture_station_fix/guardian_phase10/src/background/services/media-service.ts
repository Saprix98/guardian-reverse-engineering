import { API_ENDPOINTS } from '../../api/endpoints.js';
import type { GuardianConfiguration } from '../../shared/types.js';
import type { GuardianHttpClient } from './http-client.js';

export interface MediaUploadOptions {
  mediaId?: string;
  mediaType?: string | number;
  sourceUrl?: string;
  sourceTitle?: string;
  tabId?: number;
  commandId?: string;
  capturedAt?: string;
  retryAttempts?: number;
}

export interface MediaUploadResult { id: string }

export class MediaService {
  constructor(
    private readonly configuration: GuardianConfiguration,
    private readonly httpClient: GuardianHttpClient,
  ) {}

  async uploadDataUrl(
    dataUrl: string,
    options: MediaUploadOptions = {},
  ): Promise<MediaUploadResult> {
    const [metadata, encodedPart] = dataUrl.split(',', 2);
    const encoded = encodedPart ?? dataUrl;
    const mimeType = /^data:([^;,]+)/.exec(metadata ?? '')?.[1] ?? 'image/jpeg';
    const extension = mimeType === 'image/png' ? 'png' : 'jpg';
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    return await this.uploadBlob(new Blob([bytes], { type: mimeType }), `capture.${extension}`, options);
  }

  async uploadBlob(
    blob: Blob,
    filename: string,
    options: MediaUploadOptions = {},
  ): Promise<MediaUploadResult> {
    const stationId = this.configuration.stationId;
    if (!stationId) throw new Error('Cannot upload media without stationId');

    const attempts = options.retryAttempts ?? 1;
    let lastError: unknown;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        const formData = new FormData();
        // Support both the legacy PascalCase field and the canonical lower-case field.
        formData.append('File', blob, filename);
        formData.append('file', blob, filename);
        formData.append('stationId', stationId);
        formData.append('station_id', stationId);
        if (options.mediaType !== undefined) formData.append('mediaType', String(options.mediaType));
        if (options.sourceUrl) formData.append('sourceUrl', options.sourceUrl);
        if (options.sourceTitle) formData.append('sourceTitle', options.sourceTitle);
        if (options.tabId !== undefined) formData.append('tabId', String(options.tabId));
        if (options.commandId) formData.append('commandId', options.commandId);
        if (options.capturedAt) formData.append('capturedAt', options.capturedAt);

        const response = await this.httpClient.request<unknown>(this.buildMediaPath(options), {
          method: 'POST',
          body: formData,
          timeoutMs: 30_000,
        });
        const id = extractMediaId(response);
        if (!id) throw new Error('Media upload response did not contain a media id');
        return { id };
      } catch (error) {
        lastError = error;
        if (attempt < attempts) await delay(500 * attempt);
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Failed to upload media after retries');
  }

  private buildMediaPath(options: MediaUploadOptions): string {
    const stationId = this.configuration.stationId;
    const query = new URLSearchParams();
    if (stationId) {
      query.set('stationId', stationId);
      query.set('station_id', stationId);
    }
    if (options.mediaId) query.set('mediaId', options.mediaId);
    if (options.mediaType !== undefined) query.set('mediaType', String(options.mediaType));
    if (this.configuration.office) query.set('officeId', this.configuration.office);
    if (options.sourceUrl) query.set('sourceUrl', options.sourceUrl);
    if (options.sourceTitle) query.set('sourceTitle', options.sourceTitle);
    if (options.tabId !== undefined) query.set('tabId', String(options.tabId));
    if (options.commandId) query.set('commandId', options.commandId);
    if (options.capturedAt) query.set('capturedAt', options.capturedAt);
    const suffix = query.toString();
    return suffix ? `${API_ENDPOINTS.media}?${suffix}` : API_ENDPOINTS.media;
  }
}

function extractMediaId(response: unknown): string | undefined {
  if (typeof response === 'string') return response || undefined;
  if (!response || typeof response !== 'object' || Array.isArray(response)) return undefined;
  const record = response as Record<string, unknown>;
  const direct = record.mediaId ?? record.media_id ?? record.id;
  if (typeof direct === 'string') return direct;
  const media = record.media;
  if (media && typeof media === 'object' && !Array.isArray(media)) {
    const id = (media as Record<string, unknown>).id;
    if (typeof id === 'string') return id;
  }
  return undefined;
}

function delay(milliseconds: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}
