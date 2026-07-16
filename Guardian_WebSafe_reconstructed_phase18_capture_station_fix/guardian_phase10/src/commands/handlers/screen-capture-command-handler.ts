import type { CaptureService } from '../../background/services/capture-service.js';
import type { MediaService } from '../../background/services/media-service.js';
import { completeCommand } from '../command-result.js';
import type { CommandExecutionContext, CommandHandler } from '../command-types.js';

export class ScreenCaptureCommandHandler implements CommandHandler {
  readonly actions = ['REQUEST_SCREEN_CAPTURE', 'REQUEST_SCREEN_CAPTURE_AS_MEDIA'] as const;

  constructor(
    private readonly captureService: CaptureService,
    private readonly mediaService: MediaService,
  ) {}

  async execute({ action, command, data }: CommandExecutionContext) {
    const tabId = requireTabId(data.tabId);
    const format = data.format === 'png' ? 'png' : 'jpeg';
    const quality = clampQuality(data.quality);
    const capture = await this.captureService.captureSpecificTab(tabId, format, quality);

    if (action === 'REQUEST_SCREEN_CAPTURE_AS_MEDIA') {
      const uploaded = await this.mediaService.uploadDataUrl(capture.dataUrl, {
        mediaType: 'STATION_SCREEN_CAPTURE',
        sourceUrl: capture.sourceUrl,
        sourceTitle: capture.sourceTitle,
        tabId,
        commandId: command.id,
        capturedAt: new Date().toISOString(),
        retryAttempts: 3,
      });
      return completeCommand(command, 'Screen capture uploaded', {
        tabId,
        captured: true,
        uploaded: true,
        mediaId: uploaded.id,
        format,
      });
    }

    return completeCommand(command, 'Screen captured', {
      tabId,
      captured: true,
      uploaded: false,
      format,
      dataUrl: capture.dataUrl,
      sourceUrl: capture.sourceUrl,
      sourceTitle: capture.sourceTitle,
    });
  }
}

function requireTabId(value: unknown): number {
  const tabId = Number(value);
  if (!Number.isInteger(tabId) || tabId < 0) throw new Error('A valid tabId is required');
  return tabId;
}

function clampQuality(value: unknown): number {
  const quality = Number(value ?? 90);
  if (!Number.isFinite(quality)) return 90;
  return Math.max(1, Math.min(100, Math.round(quality)));
}
