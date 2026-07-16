export async function sendMessageToTab<TRequest, TResponse = unknown>(
  tabId: number,
  message: TRequest,
): Promise<TResponse | undefined> {
  try {
    return await chrome.tabs.sendMessage(tabId, message) as TResponse;
  } catch (error) {
    const text = String((error as Error)?.message ?? error);
    if (!text.includes('Receiving end does not exist')) {
      console.warn('[Guardian] tab message failed', { tabId, error });
    }
    return undefined;
  }
}

export function urlToChromeMatchPattern(rawUrl: string): string | null {
  if (!rawUrl) return null;
  if (rawUrl.includes('*')) return rawUrl;
  try {
    return `*://${new URL(rawUrl).hostname}/*`;
  } catch {
    return null;
  }
}
