import type { GuardianWebSocketMessage } from './websocket-types.js';

/**
 * Boundary for the bundle's compact enum conversion helpers.
 *
 * The observed transport is plain JSON. The original bundle normalizes enum
 * values immediately after parsing and immediately before serializing. Until
 * every enum table is catalogued, this codec preserves all values losslessly.
 */
export class WireMessageCodec {
  decode(value: unknown): GuardianWebSocketMessage {
    if (!value || typeof value !== 'object') {
      throw new Error('WebSocket frame does not contain an object');
    }
    return value as GuardianWebSocketMessage;
  }

  encode(message: GuardianWebSocketMessage): Record<string, unknown> {
    return { ...message };
  }
}
