import type { MediaService } from '../../background/services/media-service.js';
import type { CaptureService } from '../../background/services/capture-service.js';
import { completeCommand } from '../command-result.js';
import type { CommandExecutionContext, CommandHandler } from '../command-types.js';

export class CaptureHtmlCommandHandler implements CommandHandler {
  readonly actions = ['CAPTURE_HTML'] as const;

  constructor(
    private readonly captureService: CaptureService,
    private readonly mediaService: MediaService,
  ) {}

  async execute({ command, data }: CommandExecutionContext) {
    const tabId = Number(data.tabId);
    if (!Number.isInteger(tabId) || tabId < 0) throw new Error('A valid tabId is required');
    const capture = await this.captureService.captureTabAsMhtml(tabId);
    await this.mediaService.uploadBlob(
      new Blob([capture.bytes], { type: 'multipart/related' }),
      capture.filename,
      {
        mediaType: 'STATION_HTML_CAPTURE',
        tabId,
        commandId: command.id,
        capturedAt: new Date().toISOString(),
        sourceUrl: capture.sourceUrl,
        sourceTitle: capture.sourceTitle,
        retryAttempts: 3,
      },
    );
    return completeCommand(command, 'Html captured', { tabId, captured: true, uploaded: true });
  }
}
