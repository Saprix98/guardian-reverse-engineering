export const STORAGE_KEYS = {
  user: 'user',
  configuration: 'configuration',
  identity: 'guardianIdentity',
  enrollmentToken: 'guardianEnrollmentToken',
  tokens: 'guardianTokens',
} as const;

export const ALARM_NAMES = {
  synchronization: 'guardian-synchronization',
  heartbeat: 'wss-heartbeat',
} as const;

export const PORT_NAMES = {
  qrCapture: 'sup_auth_qr_pick',
} as const;

export const MESSAGE_TYPES = {
  ping: 'GUARDIAN_PING',
  captureVisibleTab: 'CAPTURE_VISIBLE_TAB',
  captureMhtml: 'CAPTURE_MHTML',
  executeRemoteCommand: 'EXECUTE_REMOTE_COMMAND',
} as const;
