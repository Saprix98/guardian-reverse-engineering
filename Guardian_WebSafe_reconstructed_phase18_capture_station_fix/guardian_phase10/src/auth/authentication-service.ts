import { API_ENDPOINTS } from '../api/endpoints.js';
import type { ConfigurationService } from '../config/configuration-service.js';
import { STORAGE_KEYS } from '../shared/constants.js';
import type { ExtensionIdentity } from '../shared/types.js';
import type { ChromeStorageRepository } from '../storage/chrome-storage.js';
import type { TokenService } from '../background/services/token-service.js';
import type { AuthenticationKeyProvider, EnrollmentConnectResponse, TokenResponse } from './auth-types.js';
import { mapTokenResponse, normalizeTokenResponse } from './auth-types.js';

export class AuthenticationService {
  private connectInFlight?: Promise<TokenResponse>;
  private refreshInFlight?: Promise<TokenResponse>;

  constructor(
    private readonly configurationService: ConfigurationService,
    private readonly tokenService: TokenService,
    private readonly keyProvider: AuthenticationKeyProvider,
    private readonly storage: ChromeStorageRepository,
  ) {}

  async ensureAccessToken(): Promise<string> {
    const user = await this.tokenService.getUser();
    if (user?.accessToken) return user.accessToken;
    return normalizeTokenResponse(await this.login()).accessToken;
  }

  login(): Promise<TokenResponse> {
    if (this.connectInFlight) return this.connectInFlight;
    const operation = this.connectWithEnrollmentToken();
    this.connectInFlight = operation;
    void operation.finally(() => { if (this.connectInFlight === operation) this.connectInFlight = undefined; }).catch(() => undefined);
    return operation;
  }

  refresh(): Promise<TokenResponse> {
    if (this.refreshInFlight) return this.refreshInFlight;
    const operation = this.refreshUsingStoredCredentials();
    this.refreshInFlight = operation;
    void operation.finally(() => { if (this.refreshInFlight === operation) this.refreshInFlight = undefined; }).catch(() => undefined);
    return operation;
  }

  async acceptEnrollmentToken(enrollmentToken: string): Promise<ExtensionIdentity> {
    const token = enrollmentToken.trim();
    if (token.length < 20) throw new Error('Invalid enrollment token');
    await this.storage.set(STORAGE_KEYS.enrollmentToken, token);
    const response = await this.login();
    const identity = await this.storage.get<ExtensionIdentity>(STORAGE_KEYS.identity);
    if (!identity?.paired) throw new Error('Enrollment did not return a valid identity');
    return identity;
  }

  private async connectWithEnrollmentToken(): Promise<TokenResponse> {
    const enrollmentToken = await this.storage.get<string>(STORAGE_KEYS.enrollmentToken);
    if (!enrollmentToken) throw new Error('EXTENSION_NOT_ENROLLED');

    const identity = await ensureInstallationIdentity(this.storage);
    const keyBox = await this.keyProvider.createKeyBox();
    const response = await this.postJson<EnrollmentConnectResponse>(API_ENDPOINTS.extensionConnect, {
      enrollmentToken,
      installationId: identity.installationId,
      extensionId: chrome.runtime.id,
      extensionVersion: chrome.runtime.getManifest().version,
      userAgent: navigator.userAgent,
      publicKey: keyBox.publicKeyBase64,
    });

    const normalized = normalizeTokenResponse(response);
    const storedUser = mapTokenResponse(normalized, keyBox.privateKeyBase64);
    const nextIdentity: ExtensionIdentity = {
      installationId: identity.installationId,
      paired: true,
      stationId: normalized.stationId,
      userId: normalized.userId,
      organizationId: normalized.organizationId,
      email: normalized.email,
      name: normalized.name,
    };

    // Persist authentication only after the response has passed full validation.
    await this.tokenService.saveUser(storedUser);
    await this.storage.set(STORAGE_KEYS.tokens, {
      accessToken: normalized.accessToken,
      refreshToken: normalized.refreshToken,
    });
    await this.storage.set(STORAGE_KEYS.identity, nextIdentity);
    await this.configurationService.update({
      stationId: normalized.stationId,
      office: normalized.organizationId,
    });
    await this.storage.remove(STORAGE_KEYS.enrollmentToken);
    return response;
  }

  private async refreshUsingStoredCredentials(): Promise<TokenResponse> {
    const currentUser = await this.tokenService.getUser();
    const identity = await ensureInstallationIdentity(this.storage);
    if (!currentUser?.refreshToken) return await this.login();
    const keyBox = await this.keyProvider.createKeyBox();
    const response = await this.postJson<TokenResponse>(API_ENDPOINTS.extensionRefresh, {
      refreshToken: currentUser.refreshToken,
      installationId: identity.installationId,
      extensionId: chrome.runtime.id,
      publicKey: keyBox.publicKeyBase64,
    }, currentUser.accessToken);
    const normalized = normalizeTokenResponse(response);
    await this.tokenService.saveUser(mapTokenResponse(normalized, keyBox.privateKeyBase64));
    await this.storage.set(STORAGE_KEYS.tokens, {
      accessToken: normalized.accessToken,
      refreshToken: normalized.refreshToken,
    });
    return response;
  }

  private async postJson<T>(path: string, body: unknown, bearerToken?: string): Promise<T> {
    const configuration = await this.configurationService.load();
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (bearerToken) headers.set('Authorization', `Bearer ${bearerToken}`);
    const response = await fetch(new URL(path, configuration.baseUrl), {
      method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`Authentication request failed: ${response.status}${text ? ` — ${text}` : ''}`);
    }
    return await response.json() as T;
  }
}

export async function ensureInstallationIdentity(storage: ChromeStorageRepository): Promise<ExtensionIdentity> {
  const current = await storage.get<ExtensionIdentity>(STORAGE_KEYS.identity);
  if (current?.installationId) return current;
  const identity: ExtensionIdentity = { installationId: crypto.randomUUID(), paired: false };
  await storage.set(STORAGE_KEYS.identity, identity);
  return identity;
}
