export interface PopupRuntimeStatus {
  connected: boolean;
  stationId?: string;
  username?: string;
  office?: string;
}

export async function readRuntimeStatus(): Promise<PopupRuntimeStatus> {
  const stored = await chrome.storage.local.get(['configuration', 'user']);
  const configuration = asRecord(stored.configuration);
  const user = asRecord(stored.user);
  return {
    connected: Boolean(configuration.stationId || user.accessToken || user.access_token),
    stationId: asString(configuration.stationId),
    username: asString(configuration.username) ?? asString(user.username),
    office: asString(configuration.office),
  };
}

export async function pingBackground(): Promise<boolean> {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GUARDIAN_PING' });
    return response !== undefined;
  } catch {
    return false;
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}
