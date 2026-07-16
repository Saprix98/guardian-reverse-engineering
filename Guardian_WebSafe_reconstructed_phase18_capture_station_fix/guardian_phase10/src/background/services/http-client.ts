import { API_ENDPOINTS } from '../../api/endpoints.js';
import type { GuardianConfiguration } from '../../shared/types.js';
import type { TokenService } from './token-service.js';
import type { AuthenticationService } from '../../auth/authentication-service.js';

export interface GraphQlError {
  message?: string;
  extensions?: { code?: string; [key: string]: unknown };
}

export interface GraphQlEnvelope<T> {
  data?: T;
  errors?: GraphQlError[];
}

export interface GuardianRequestOptions extends RequestInit {
  timeoutMs?: number;
  skipAuthentication?: boolean;
  retryAfterAuthentication?: boolean;
}

export class GuardianHttpClient {
  constructor(
    private readonly configuration: GuardianConfiguration,
    private readonly tokenService: TokenService,
    private readonly authenticationService?: AuthenticationService,
  ) {}

  async graphql<T>(
    query: string,
    variables?: Record<string, unknown>,
    timeoutMs?: number,
  ): Promise<T> {
    const execute = () => this.request<GraphQlEnvelope<T>>(API_ENDPOINTS.graphql, {
      method: 'POST',
      body: JSON.stringify({ query, ...(variables ? { variables } : {}) }),
      timeoutMs,
    });

    let envelope = await execute();
    if (containsUnauthorizedGraphQlError(envelope) && this.authenticationService) {
      await this.authenticationService.refresh().catch(() => this.authenticationService!.login());
      envelope = await execute();
    }
    if (envelope.errors?.length) {
      throw new Error(envelope.errors.map(item => item.message).filter(Boolean).join('; '));
    }
    if (!envelope.data) throw new Error('GraphQL response did not contain data');
    return envelope.data;
  }

  async request<T>(path: string, options: GuardianRequestOptions = {}): Promise<T> {
    const {
      timeoutMs,
      skipAuthentication = false,
      retryAfterAuthentication = true,
      ...init
    } = options;
    const response = await this.performRequest(path, init, timeoutMs, skipAuthentication);

    if (response.status === 401 && retryAfterAuthentication && this.authenticationService) {
      await this.authenticationService.refresh().catch(() => this.authenticationService!.login());
      return await this.request<T>(path, {
        ...options,
        retryAfterAuthentication: false,
      });
    }
    return await parseResponse<T>(response);
  }

  private async performRequest(
    path: string,
    init: RequestInit,
    timeoutMs: number | undefined,
    skipAuthentication: boolean,
  ): Promise<Response> {
    const headers = new Headers(init.headers);
    if (!headers.has('Content-Type') && init.body !== undefined && !(init.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    if (!skipAuthentication) {
      const user = await this.tokenService.getUser();
      if (user?.accessToken) headers.set('Authorization', `Bearer ${user.accessToken}`);
    }
    return await fetch(new URL(path, this.configuration.baseUrl), {
      ...init,
      headers,
      signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : init.signal,
    });
  }
}

function containsUnauthorizedGraphQlError(envelope: GraphQlEnvelope<unknown>): boolean {
  return envelope.errors?.some(error => error.extensions?.code === 'AUTH_NOT_AUTHORIZED') ?? false;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const responseText = await response.text().catch(() => '');
    throw new Error(
      `Guardian request failed: ${response.status} ${response.statusText}` +
      (responseText ? ` — ${responseText}` : ''),
    );
  }
  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return await response.text() as T;
  return await response.json() as T;
}
