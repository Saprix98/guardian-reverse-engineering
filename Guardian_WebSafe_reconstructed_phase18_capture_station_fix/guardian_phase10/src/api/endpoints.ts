export const API_ENDPOINTS = {
  token: '/api/Account/Connect/Token',
  extensionConnect: '/api/public/extension/connect',
  extensionRefresh: '/api/public/extension/refresh',
  extensionMe: '/api/public/extension/me',
  extensionDisconnect: '/api/public/extension/disconnect',
  registerUser: 'api/Account/Users/Register',
  graphql: 'graphql',
  media: '/api/Media',
  supportConversation: '/api/Notifications/Support/Conversation',
  supportMessage: '/api/Notifications/Support/Message',
  stationInfo: 'api/Stations/Info',
  activatedForms: 'api/Stations/Activated',
  stationParameters: 'api/Stations/Peraments',
  stationProgress: 'api/Stations/Progress',
  createTabState: 'api/Stations/State',
  tabStates: 'api/Stations/States',
  updateTabState: 'api/Stations/States/{id}',
  updateCommand: '/api/public/extension/command-event',
} as const;

export function endpointWithId(template: string, id: string): string {
  return template.replace('{id}', encodeURIComponent(id));
}
