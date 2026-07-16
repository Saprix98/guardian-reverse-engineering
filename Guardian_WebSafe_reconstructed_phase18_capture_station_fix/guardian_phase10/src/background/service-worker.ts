import { AuthenticationService } from '../auth/authentication-service.js';
import { CaptureHtmlCommandHandler } from '../commands/handlers/capture-html-command-handler.js';
import { InjectionCommandHandler } from '../commands/handlers/injection-command-handler.js';
import { TabCommandHandler } from '../commands/handlers/tab-command-handler.js';
import { ScreenCaptureCommandHandler } from '../commands/handlers/screen-capture-command-handler.js';
import { CommandCoordinator } from '../commands/command-coordinator.js';
import { CommandRouter } from '../commands/command-router.js';
import { CommandService } from '../commands/command-service.js';
import { CommandApiService } from '../commands/services/command-api-service.js';
import { InjectionRepository } from '../commands/services/injection-repository.js';
import { SiteCatalogService } from '../commands/services/site-catalog-service.js';
import { ConfigurationService } from '../config/configuration-service.js';
import type { RemoteCommand } from '../shared/types.js';
import { ChromeStorageRepository } from '../storage/chrome-storage.js';
import { GuardianWebSocketService } from '../websocket/websocket-service.js';
import { AlarmManager } from './core/alarm-manager.js';
import { LifecycleManager } from './core/lifecycle-manager.js';
import { QrCaptureHandler } from './handlers/qr-capture-handler.js';
import { RuntimeMessageRouter } from './handlers/runtime-message-router.js';
import { CaptureService } from './services/capture-service.js';
import { CryptoService } from './services/crypto-service.js';
import { GuardianHttpClient } from './services/http-client.js';
import { MediaService } from './services/media-service.js';
import { ModeService } from './services/mode-service.js';
import { TokenService } from './services/token-service.js';
import { TabSyncService } from './services/tab-sync-service.js';
import { ensureInstallationIdentity } from '../auth/authentication-service.js';
import { STORAGE_KEYS } from '../shared/constants.js';
import type { ExtensionIdentity } from '../shared/types.js';

export class GuardianBackgroundApplication {
  private readonly storage = new ChromeStorageRepository(chrome.storage.local);
  private readonly configurationService = new ConfigurationService(this.storage);
  private readonly tokenService = new TokenService(this.storage);
  private readonly cryptoService = new CryptoService();
  private readonly authenticationService = new AuthenticationService(
    this.configurationService,
    this.tokenService,
    this.cryptoService,
    this.storage,
  );
  private readonly modeService = new ModeService(this.storage, this.configurationService);
  private readonly webSocketService = new GuardianWebSocketService(
    this.configurationService,
    this.tokenService,
    this.authenticationService,
    () => this.modeService.isMonitoringEnabled(),
  );

  private readonly captureService = new CaptureService();
  private readonly tabSyncService = new TabSyncService(this.webSocketService);
  private readonly alarms = new AlarmManager();
  private readonly lifecycle = new LifecycleManager({
    onInstalled: () => this.handleInstalled(),
    onStartup: () => this.handleStartup(),
    onIdleStateChanged: state => this.handleIdleStateChanged(state),
  });
  private commandCoordinator?: CommandCoordinator;

  async start(): Promise<void> {
    await ensureInstallationIdentity(this.storage);
    this.registerExternalEnrollmentListener();
    await chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' });
    chrome.idle.setDetectionInterval(60);

    const configuration = await this.configurationService.load();
    const httpClient = new GuardianHttpClient(configuration, this.tokenService, this.authenticationService);
    const mediaService = new MediaService(configuration, httpClient);
    const injectionRepository = new InjectionRepository(this.storage);
    const siteCatalog = new SiteCatalogService(httpClient, injectionRepository);
    const commandRouter = new CommandRouter([
      new TabCommandHandler(),
      new CaptureHtmlCommandHandler(this.captureService, mediaService),
      new ScreenCaptureCommandHandler(this.captureService, mediaService),
      new InjectionCommandHandler(injectionRepository, siteCatalog),
    ]);
    const commandService = new CommandService(commandRouter);
    this.commandCoordinator = new CommandCoordinator(
      new CommandApiService(configuration, httpClient),
      commandService,
    );

    new QrCaptureHandler(this.captureService).register();
    new RuntimeMessageRouter(this.captureService, commandService).register();
    this.registerCommandBroadcastListener();
    this.tabSyncService.register();
    this.webSocketService.onOpen(async () => {
      await this.tabSyncService.sendInitialSnapshot();
      await this.commandCoordinator?.synchronizeAndExecute();
    });
    this.lifecycle.register();

    this.alarms.register(
      GuardianWebSocketService.HEARTBEAT_ALARM_NAME,
      () => this.webSocketService.handleHeartbeatAlarm(),
    );
    this.alarms.register('symptoms', async () => {
      // WebSocket is the primary command-delivery channel. Poll GraphQL only
      // as a recovery fallback while the real-time connection is unavailable.
      if (!this.webSocketService.connected) {
        await this.commandCoordinator?.synchronizeAndExecute();
      }
    });
    this.alarms.createPeriodic('symptoms', 5);
    this.alarms.start();

    await this.webSocketService.initializeHealthMonitoring();
    const identity = await this.storage.get<ExtensionIdentity>(STORAGE_KEYS.identity);
    if (identity?.paired) {
      void this.webSocketService.connect().catch(() =>
        this.commandCoordinator?.synchronizeAndExecute(),
      );
    }
  }


  private registerExternalEnrollmentListener(): void {
    chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
      const senderOrigin = sender.url ? new URL(sender.url).origin : '';
      if (senderOrigin !== 'https://pixel-perfect-clone-05722.lovable.app') {
        sendResponse({ ok: false, error: 'UNAUTHORIZED_ORIGIN' });
        return false;
      }
      if (message?.type === 'GUARDIAN_EXTENSION_STATUS') {
        void this.storage.get<ExtensionIdentity>(STORAGE_KEYS.identity).then(identity => {
          sendResponse({ ok: true, installed: true, paired: Boolean(identity?.paired), identity });
        });
        return true;
      }
      if (message?.type !== 'GUARDIAN_COMPLETE_ENROLLMENT' || typeof message.enrollmentToken !== 'string') {
        sendResponse({ ok: false, error: 'INVALID_REQUEST' });
        return false;
      }
      void this.authenticationService.acceptEnrollmentToken(message.enrollmentToken)
        .then(async identity => {
          await this.webSocketService.connect();
          sendResponse({ ok: true, paired: true, identity });
        })
        .catch(error => sendResponse({ ok: false, error: error instanceof Error ? error.message : String(error) }));
      return true;
    });
  }

  private registerCommandBroadcastListener(): void {
    this.webSocketService.addListener({
      id: 'command-broadcast-listener',
      condition: {
        check: message => message.type === 'WSS_BROADCAST' && Boolean(message.data),
      },
      action: async message => {
        const data = normalizeRecord(message.data);
        const commands = Array.isArray(data?.commands) ? data.commands : [];
        for (const command of commands) {
          const normalizedCommand = normalizeRemoteCommand(command);
          if (normalizedCommand) await this.commandCoordinator?.executeAndReport(normalizedCommand);
        }
      },
    });
  }

  private async handleInstalled(): Promise<void> {
    await this.ensureRealtimeOrFallback();
  }

  private async handleStartup(): Promise<void> {
    await this.ensureRealtimeOrFallback();
  }

  private async handleIdleStateChanged(state: chrome.idle.IdleState): Promise<void> {
    if (state === 'active') await this.ensureRealtimeOrFallback();
  }

  private async ensureRealtimeOrFallback(): Promise<void> {
    try {
      await this.webSocketService.ensureHealthy();
    } catch {
      await this.commandCoordinator?.synchronizeAndExecute();
    }
  }
}

function normalizeRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value) as unknown;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? parsed as Record<string, unknown>
        : undefined;
    } catch {
      return undefined;
    }
  }
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

function normalizeRemoteCommand(value: unknown): RemoteCommand | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const command = value as Record<string, unknown>;
  const id = command.id ?? command.commandId ?? command.command_id;
  const actionType = command.actionType ?? command.action_type ?? command.command;
  const eventType = command.eventType ?? command.event_type ?? 1;
  const data = command.data ?? command.payload ?? {};
  if (typeof id !== 'string' || actionType === undefined || actionType === null) return undefined;
  return {
    id,
    eventType: eventType as string | number,
    actionType: actionType as string | number,
    data: data as string | Record<string, unknown>,
    status: command.status as string | number | undefined,
    statusDescription: command.statusDescription as string | undefined,
  };
}
