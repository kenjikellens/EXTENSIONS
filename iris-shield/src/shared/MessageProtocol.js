/**
 * Defines message targets, action types, and envelope constructors for extension IPC.
 */
export class MessageProtocol {
  static TARGETS = Object.freeze({
    BACKGROUND: 'background',
    OFFSCREEN: 'offscreen',
    CONTENT: 'content',
  });

  static TYPES = Object.freeze({
    ENSURE_OFFSCREEN: 'ENSURE_OFFSCREEN',
    PING_OFFSCREEN: 'PING_OFFSCREEN',
    FETCH_IMAGE_BASE64: 'FETCH_IMAGE_BASE64',
    ANALYZE_FRAME: 'ANALYZE_FRAME',
    UPDATE_TAB_STATS: 'UPDATE_TAB_STATS',
    GET_TAB_STATS: 'GET_TAB_STATS',
    UPDATE_ENGINE_STATUS: 'UPDATE_ENGINE_STATUS',
    GET_ENGINE_STATUS: 'GET_ENGINE_STATUS',
  });

  /**
   * Builds a routed IPC message object containing target, type, and optional payload fields.
   * Pure helper used by senders across content, background, offscreen, and UI contexts.
   */
  static createMessage(target, type, payload = {}) {
    return { target, type, ...payload };
  }

  /**
   * Checks whether an incoming runtime message is addressed to the specified target context.
   * Prevents unrelated listeners from consuming or responding to another context's messages.
   */
  static isTarget(message, expectedTarget) {
    return Boolean(message && typeof message === 'object' && message.target === expectedTarget);
  }
}
