import type { CaptureService } from '../services/capture-service.js';
import { PORT_NAMES } from '../../shared/constants.js';

export class QrCaptureHandler {
  constructor(private readonly captureService: CaptureService) {}

  register(): void {
    chrome.runtime.onConnect.addListener(port => {
      if (port.name !== PORT_NAMES.qrCapture) return;
      const windowId = port.sender?.tab?.windowId;

      port.onMessage.addListener(message => {
        if (message?.type !== 'CAPTURE') return;
        void this.captureService.captureVisibleTab(windowId)
          .then(dataUrl => port.postMessage({ ok: true, dataUrl }))
          .catch(error => port.postMessage({ ok: false, error: this.errorMessage(error) }));
      });
    });
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
