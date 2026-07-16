export interface LifecycleCallbacks {
  onInstalled?(): Promise<void> | void;
  onStartup?(): Promise<void> | void;
  onIdleStateChanged?(state: chrome.idle.IdleState): Promise<void> | void;
}

export class LifecycleManager {
  constructor(private readonly callbacks: LifecycleCallbacks) {}

  register(): void {
    chrome.runtime.onInstalled.addListener(() => void this.callbacks.onInstalled?.());
    chrome.runtime.onStartup.addListener(() => void this.callbacks.onStartup?.());
    chrome.idle.onStateChanged.addListener(state => void this.callbacks.onIdleStateChanged?.(state));
  }
}
