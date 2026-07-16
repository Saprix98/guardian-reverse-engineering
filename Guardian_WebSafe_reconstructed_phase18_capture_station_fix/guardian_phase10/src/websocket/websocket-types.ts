export interface GuardianWebSocketMessage {
  type?: string;
  eventType?: string | number;
  actionType?: string | number;
  officeId?: string;
  data?: string | Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface WebSocketMessageCondition {
  check(message: GuardianWebSocketMessage): boolean;
}

export interface WebSocketMessageListener {
  id?: string;
  condition?: WebSocketMessageCondition;
  action(message: GuardianWebSocketMessage): void | Promise<void>;
}

export type WebSocketOpenSubscriber = () => void | Promise<void>;

export interface WebSocketServiceOptions {
  connectTimeoutMs?: number;
  maximumReconnectDelayMs?: number;
  connectingPollIntervalMs?: number;
  maximumConnectingPolls?: number;
}
