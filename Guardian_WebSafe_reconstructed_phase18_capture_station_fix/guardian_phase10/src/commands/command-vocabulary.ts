export const COMMAND_ACTION_NAMES = [
  'APP_LOG',
  'CAPTURE_HTML',
  'CLOSE_TAB',
  'COMMAND_STATUS',
  'CONNECTED',
  'CREATE_INJECTION',
  'DELETE_INJECTION',
  'DIS_CONNECTED',
  'NAVIGATE_BACKWARDS',
  'NAVIGATE_FORWARDS',
  'NON_SITE_TRIGGER',
  'REACT_READY',
  'REFRESH_TAB',
  'REQUEST_SCREEN_CAPTURE',
  'REQUEST_SCREEN_CAPTURE_AS_MEDIA',
  'SCREEN_CAPTURE',
  'SITE_TRIGGER',
  'TAB_ACTIVATED',
  'TAB_ADDED',
  'TAB_DE_ACTIVATED',
  'TAB_REMOVED',
  'UPDATE_INJECTION',
] as const;

export const COMMAND_EVENT_NAMES = [
  'BROADCAST_MESSAGE',
  'BROADCAST_MESSAGE_TO_STATION',
  'STATION_CONNECTION_STATUS',
  'SUBSCRIBE_PRICE_CHANGE',
  'SUBSCRIBE_STATION',
  'UN_SUBSCRIBE_PRICE_CHANGE',
  'UN_SUBSCRIBE_STATION',
] as const;

export type CommandActionName = (typeof COMMAND_ACTION_NAMES)[number];
export type CommandEventName = (typeof COMMAND_EVENT_NAMES)[number];

export const CommandAction = Object.freeze(
  Object.fromEntries(COMMAND_ACTION_NAMES.map((name, index) => [name, index])) as Record<CommandActionName, number>,
);

export const CommandEvent = Object.freeze(
  Object.fromEntries(COMMAND_EVENT_NAMES.map((name, index) => [name, index])) as Record<CommandEventName, number>,
);

export function resolveActionName(value: string | number): CommandActionName | undefined {
  if (typeof value === 'number') return COMMAND_ACTION_NAMES[value];
  if (/^k\d+$/.test(value)) return COMMAND_ACTION_NAMES[Number(value.slice(1))];
  if (/^\d+$/.test(value)) return COMMAND_ACTION_NAMES[Number(value)];
  return COMMAND_ACTION_NAMES.find(name => name === value);
}

export function resolveEventName(value: string | number): CommandEventName | undefined {
  if (typeof value === 'number') return COMMAND_EVENT_NAMES[value];
  if (/^e\d+$/.test(value)) return COMMAND_EVENT_NAMES[Number(value.slice(1))];
  if (/^\d+$/.test(value)) return COMMAND_EVENT_NAMES[Number(value)];
  return COMMAND_EVENT_NAMES.find(name => name === value);
}
