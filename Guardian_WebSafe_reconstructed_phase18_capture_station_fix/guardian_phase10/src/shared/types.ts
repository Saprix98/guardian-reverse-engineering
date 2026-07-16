export interface GuardianConfiguration {
  baseUrl: string;
  webSocketUrl?: string;
  wss?: string;
  stationId?: string;
  office?: string;
  username?: string;
  password?: string;
  [key: string]: unknown;
}

export interface StoredUser {
  accessToken: string;
  refreshToken: string;
  tokenType?: string;
  scopes?: string[];
  sub?: string;
  mayAct?: unknown;
  name?: string;
  sjwk?: string;
  jwk?: string;
  email?: string;
  userId?: string;
  organizationId?: string;
}

export interface RemoteCommand {
  id: string;
  eventType: string | number;
  actionType: string | number;
  data: string | Record<string, unknown>;
  status?: string | number;
  statusDescription?: string;
  result?: Record<string, unknown>;
}

export interface ExtensionIdentity {
  installationId: string;
  paired: boolean;
  stationId?: string;
  userId?: string;
  organizationId?: string;
  email?: string;
  name?: string;
}
