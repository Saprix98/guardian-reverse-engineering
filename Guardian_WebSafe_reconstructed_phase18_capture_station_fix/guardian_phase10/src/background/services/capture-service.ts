export interface CapturedMhtml {
  bytes: ArrayBuffer;
  filename: string;
  sourceUrl?: string;
  sourceTitle?: string;
}

export interface CapturedVisibleTab {
  dataUrl: string;
  sourceUrl?: string;
  sourceTitle?: string;
  tabId: number;
  windowId: number;
}

export class CaptureService {
  async captureVisibleTab(windowId?: number): Promise<string> {
    return windowId === undefined
      ? chrome.tabs.captureVisibleTab({ format: 'png' })
      : chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
  }

  async captureSpecificTab(
    tabId: number,
    format: 'jpeg' | 'png' = 'jpeg',
    quality = 90,
  ): Promise<CapturedVisibleTab> {
    const tab = await chrome.tabs.get(tabId);
    if (typeof tab.windowId !== 'number') throw new Error('Target tab has no windowId');

    if (!tab.active) await chrome.tabs.update(tabId, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
    await delay(150);

    const options: chrome.extensionTypes.ImageDetails = format === 'jpeg'
      ? { format: 'jpeg', quality }
      : { format: 'png' };
    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, options);
    return {
      dataUrl,
      sourceUrl: tab.url,
      sourceTitle: tab.title,
      tabId,
      windowId: tab.windowId,
    };
  }

  async captureTabAsMhtml(tabId: number): Promise<CapturedMhtml> {
    const tab = await chrome.tabs.get(tabId);
    const blob = await new Promise<Blob>((resolve, reject) => {
      chrome.pageCapture.saveAsMHTML({ tabId }, result => {
        const error = chrome.runtime.lastError;
        if (error) reject(new Error(error.message));
        else if (!result) reject(new Error('MHTML capture returned no data'));
        else resolve(result);
      });
    });
    const timestamp = new Date().toISOString().replace(/:/g, '-').replace(/\..+/, '');
    return {
      bytes: await blob.arrayBuffer(),
      filename: `page_${timestamp}.mhtml`,
      sourceUrl: tab.url,
      sourceTitle: tab.title,
    };
  }
}

function delay(milliseconds: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}
