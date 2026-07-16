import type { AuthenticationService } from '../auth/authentication-service.js';
import type { ConfigurationService } from '../config/configuration-service.js';
import type { TokenService } from '../background/services/token-service.js';
import type {
  GuardianWebSocketMessage,
  WebSocketMessageListener,
  WebSocketOpenSubscriber,
  WebSocketServiceOptions,
} from './websocket-types.js';
import { WireMessageCodec } from './wire-message-codec.js';

export type SuspiciousModeProvider = () => Promise<boolean>;

export class GuardianWebSocketService {
  static readonly HEARTBEAT_ALARM_NAME = 'wss-heartbeat';

  private socket: WebSocket | null = null;
  private connectingPromise: Promise<void> | null = null;
  private reconnectAttempts = 0;
  private consecutiveDrops = 0;
  private listenerSequence = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly listeners = new Map<string, WebSocketMessageListener>();
  private readonly openSubscribers = new Set<WebSocketOpenSubscriber>();
  private readonly pendingMessages: GuardianWebSocketMessage[] = [];
  private readonly maximumPendingMessages = 250;
  private readonly codec = new WireMessageCodec();
  private healthListenersInstalled = false;

  private readonly connectTimeoutMs: number;
  private readonly maximumReconnectDelayMs: number;
  private readonly connectingPollIntervalMs: number;
  private readonly maximumConnectingPolls: number;

  constructor(
    private readonly configurationService: ConfigurationService,
    private readonly tokenService: TokenService,
    private readonly authenticationService: AuthenticationService,
    private readonly suspiciousModeProvider: SuspiciousModeProvider,
    options: WebSocketServiceOptions = {},
  ) {
    this.connectTimeoutMs = options.connectTimeoutMs ?? 30_000;
    this.maximumReconnectDelayMs = options.maximumReconnectDelayMs ?? 20_000;
    this.connectingPollIntervalMs = options.connectingPollIntervalMs ?? 100;
    this.maximumConnectingPolls = options.maximumConnectingPolls ?? 50;
  }

  get connected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  get dropCount(): number {
    return this.consecutiveDrops;
  }

  onOpen(subscriber: WebSocketOpenSubscriber): () => void {
    this.openSubscribers.add(subscriber);
    return () => this.openSubscribers.delete(subscriber);
  }

  addListener(listener: WebSocketMessageListener): string {
    const id = listener.id ?? `wss-listener-${++this.listenerSequence}`;
    this.listeners.set(id, { ...listener, id });
    return id;
  }

  removeListener(id: string): void {
    this.listeners.delete(id);
  }

  disconnect(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = undefined;
    this.connectingPromise = null;
    const socket = this.socket;
    this.socket = null;
    socket?.close();
  }

  async initializeHealthMonitoring(): Promise<void> {
    if (this.healthListenersInstalled || !(await this.suspiciousModeProvider())) return;
    this.healthListenersInstalled = true;

    chrome.windows.onFocusChanged.addListener(windowId => {
      if (windowId !== chrome.windows.WINDOW_ID_NONE) void this.ensureHealthy();
    });
    chrome.idle.setDetectionInterval(60);
    chrome.idle.onStateChanged.addListener(state => {
      if (state === 'active') void this.ensureHealthy();
    });
    chrome.alarms.create(GuardianWebSocketService.HEARTBEAT_ALARM_NAME, {
      delayInMinutes: 0.5,
      periodInMinutes: 0.5,
    });
  }

  async handleHeartbeatAlarm(): Promise<void> {
    if (await this.suspiciousModeProvider()) await this.ensureHealthy();
  }

  async ensureHealthy(): Promise<void> {
    if (this.connectingPromise || !(await this.suspiciousModeProvider())) return;
    if (this.socket?.readyState === WebSocket.OPEN) {
      try {
        this.socket.send(JSON.stringify({ eventType: 'Heartbeat' }));
        return;
      } catch {
        this.socket.close();
        this.socket = null;
      }
    }
    if (!this.socket || this.socket.readyState >= WebSocket.CLOSING) await this.connect();
  }

  connect(): Promise<void> {
    if (this.connectingPromise) return this.connectingPromise;
    if (this.socket?.readyState === WebSocket.OPEN) return Promise.resolve();

    const operation = this.connectInternal();
    this.connectingPromise = operation;
    void operation.finally(() => {
      if (this.connectingPromise === operation) this.connectingPromise = null;
    }).catch(() => undefined);
    return operation;
  }

  async send(message: GuardianWebSocketMessage): Promise<boolean> {
    try {
      await this.connect();
    } catch {
      this.enqueueMessage(message);
      return false;
    }

    let polls = 0;
    while (this.socket?.readyState === WebSocket.CONNECTING && polls < this.maximumConnectingPolls) {
      await delay(this.connectingPollIntervalMs);
      polls += 1;
    }

    if (this.socket?.readyState !== WebSocket.OPEN) {
      this.enqueueMessage(message);
      console.warn('[Guardian WebSocket] Message queued because the socket is not open', {
        type: message.type,
        actionType: message.actionType,
        queued: this.pendingMessages.length,
      });
      return false;
    }

    this.socket.send(JSON.stringify(this.codec.encode(message)));
    this.consecutiveDrops = 0;
    return true;
  }


  private enqueueMessage(message: GuardianWebSocketMessage): void {
    if (this.pendingMessages.length >= this.maximumPendingMessages) {
      this.pendingMessages.shift();
    }
    this.pendingMessages.push(message);
    this.recordDrop();
  }

  private flushPendingMessages(): void {
    if (this.socket?.readyState !== WebSocket.OPEN || this.pendingMessages.length === 0) return;

    const queued = this.pendingMessages.splice(0);
    for (const message of queued) {
      try {
        this.socket.send(JSON.stringify(this.codec.encode(message)));
      } catch {
        this.enqueueMessage(message);
        break;
      }
    }
    this.consecutiveDrops = 0;
  }

  private async connectInternal(): Promise<void> {
    if (!(await this.suspiciousModeProvider())) return;

    let user = await this.tokenService.getUser();
    if (!user?.accessToken) {
      await this.authenticationService.login();
      user = await this.tokenService.getUser();
    }
    if (!user?.accessToken) throw new Error('WebSocket connection requires an access token');

    const configuration = await this.configurationService.load();
    const configuredWebSocketUrl = configuration.wss ?? configuration.webSocketUrl;
    if (!configuredWebSocketUrl) throw new Error('Configuration is missing a WebSocket URL');
    const endpointUrl = new URL(configuredWebSocketUrl);
    endpointUrl.searchParams.set('access_token', user.accessToken);
    const endpoint = endpointUrl.toString();

    await new Promise<void>((resolve, reject) => {
      let opened = false;
      let settled = false;
      const socket = new WebSocket(endpoint);
      this.socket = socket;

      const timeout = setTimeout(() => {
        if (settled) return;
        settled = true;
        socket.close();
        if (this.socket === socket) this.socket = null;
        this.scheduleReconnect();
        reject(new Error('WebSocket connect timed out'));
      }, this.connectTimeoutMs);

      socket.onopen = () => {
        if (settled) return;
        settled = true;
        opened = true;
        clearTimeout(timeout);
        this.reconnectAttempts = 0;
        resolve();
        this.flushPendingMessages();
        for (const subscriber of this.openSubscribers) {
          Promise.resolve(subscriber()).catch(() => undefined);
        }
      };

      socket.onmessage = event => this.handleIncomingFrame(event.data);

      socket.onerror = event => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        reject(event);
      };

      socket.onclose = () => {
        clearTimeout(timeout);
        if (this.socket === socket) this.socket = null;
        if (!settled) {
          settled = true;
          reject(new Error('WebSocket closed before opening'));
        }
        void this.recoverAfterClose(opened);
      };
    });
  }

  private handleIncomingFrame(rawFrame: unknown): void {
    if (typeof rawFrame !== 'string') return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawFrame);
    } catch {
      return;
    }

    let message: GuardianWebSocketMessage;
    try {
      message = this.codec.decode(parsed);
    } catch {
      return;
    }

    for (const listener of this.listeners.values()) {
      if (listener.condition && !listener.condition.check(message)) continue;
      Promise.resolve(listener.action(message)).catch(() => undefined);
    }
  }

  private async recoverAfterClose(opened: boolean): Promise<void> {
    this.reconnectAttempts += 1;
    const reconnectDelay = this.getReconnectDelay();

    if (!opened) {
      const user = await this.tokenService.getUser();
      if (user?.accessToken && user.refreshToken) {
        try {
          await this.authenticationService.refresh();
          this.scheduleReconnect(reconnectDelay);
          return;
        } catch {
          // Fall through to a clean login, matching the original bundle.
        }
      }
      await this.tokenService.clearUser();
      try {
        await this.authenticationService.login();
      } catch (error) {
        console.error('[Guardian WebSocket] Re-login failed', error);
      }
    }

    this.scheduleReconnect(reconnectDelay);
  }

  private scheduleReconnect(delayMs = this.getReconnectDelay()): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = undefined;
      void this.connect().catch(() => undefined);
    }, delayMs);
  }

  private getReconnectDelay(): number {
    return Math.min(1_000 * 2 ** Math.max(this.reconnectAttempts - 1, 0), this.maximumReconnectDelayMs);
  }

  private recordDrop(): void {
    this.consecutiveDrops += 1;
  }
}

function delay(milliseconds: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}
