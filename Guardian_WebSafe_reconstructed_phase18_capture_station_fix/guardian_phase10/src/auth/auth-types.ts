import type { StoredUser } from '../shared/types.js';

export interface AuthenticationKeyBox {
  publicKeyBase64: string;
  privateKeyBase64: string;
}

export interface AuthenticationKeyProvider {
  createKeyBox(): Promise<AuthenticationKeyBox>;
}

export interface RawStationIdentity {
  id?: string;
  userId?: string;
  user_id?: string;
  organizationId?: string;
  organization_id?: string;
  email?: string;
  name?: string;
}

export interface RawUserIdentity {
  id?: string;
  name?: string;
  email?: string;
}

/**
 * Raw authentication response accepted from the server.
 * Both camelCase and snake_case are supported for backwards compatibility.
 */
export interface TokenResponse {
  accessToken?: string;
  access_token?: string;
  refreshToken?: string;
  refresh_token?: string;
  tokenType?: string;
  token_type?: string;
  scope?: string;
  expiresIn?: number;
  expires_in?: number;
  sub?: string;
  mayAct?: unknown;
  name?: string;
  email?: string;
  organizationId?: string;
  organization_id?: string;
  stationId?: string;
  station_id?: string;
  userId?: string;
  user_id?: string;
  sjwk?: string;
  station?: RawStationIdentity;
  user?: RawUserIdentity;
}

export type EnrollmentConnectResponse = TokenResponse;

export interface NormalizedTokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType?: string;
  scope?: string;
  expiresIn?: number;
  stationId: string;
  userId?: string;
  organizationId: string;
  email?: string;
  name?: string;
  sub?: string;
  mayAct?: unknown;
  sjwk?: string;
}

export function normalizeTokenResponse(response: TokenResponse): NormalizedTokenResponse {
  const accessToken = response.accessToken ?? response.access_token;
  const refreshToken = response.refreshToken ?? response.refresh_token;
  const stationId = response.station?.id ?? response.stationId ?? response.station_id ?? response.sub;
  const userId =
    response.station?.userId ??
    response.station?.user_id ??
    response.userId ??
    response.user_id ??
    response.user?.id;
  const organizationId =
    response.station?.organizationId ??
    response.station?.organization_id ??
    response.organizationId ??
    response.organization_id ??
    (typeof response.mayAct === 'string' ? response.mayAct : undefined);
  const email = response.station?.email ?? response.user?.email ?? response.email;
  const name = response.station?.name ?? response.user?.name ?? response.name;

  if (!accessToken) throw new Error('CONNECT_RESPONSE_MISSING_ACCESS_TOKEN');
  if (!refreshToken) throw new Error('CONNECT_RESPONSE_MISSING_REFRESH_TOKEN');
  if (!stationId) throw new Error('CONNECT_RESPONSE_MISSING_STATION_ID');
  if (!organizationId) throw new Error('CONNECT_RESPONSE_MISSING_ORGANIZATION_ID');

  return {
    accessToken,
    refreshToken,
    tokenType: response.tokenType ?? response.token_type,
    scope: response.scope,
    expiresIn: response.expiresIn ?? response.expires_in,
    stationId,
    userId,
    organizationId,
    email,
    name,
    sub: response.sub,
    mayAct: response.mayAct,
    sjwk: response.sjwk,
  };
}

export function mapTokenResponse(
  response: TokenResponse | NormalizedTokenResponse,
  privateKeyBase64?: string,
): StoredUser {
  const normalized = 'stationId' in response && 'accessToken' in response && response.accessToken
    ? response as NormalizedTokenResponse
    : normalizeTokenResponse(response as TokenResponse);

  return {
    accessToken: normalized.accessToken,
    refreshToken: normalized.refreshToken,
    tokenType: normalized.tokenType,
    scopes: normalized.scope?.split(' ').filter(Boolean) ?? [],
    sub: normalized.stationId,
    mayAct: normalized.organizationId,
    name: normalized.name,
    email: normalized.email,
    userId: normalized.userId,
    organizationId: normalized.organizationId,
    sjwk: normalized.sjwk,
    jwk: privateKeyBase64,
  };
}
