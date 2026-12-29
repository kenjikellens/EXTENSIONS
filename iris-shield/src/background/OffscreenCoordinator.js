import { MessageProtocol } from '../shared/MessageProtocol.js';

/**
 * Manages the singleton MV3 offscreen document used for local WebGL/CPU face and iris inference.
 */
export class OffscreenCoordinator {
  static OFFSCREEN_PATH = 'offscreen/offscreen.html';
  static READY_RETRY_COUNT = 20;
  static READY_RETRY_DELAY_MS = 50;

  /**
   * Initializes the OffscreenCoordinator with an empty creation lock.
   * Ensures concurrent callers share one pending creation promise instead of racing.
   */
  constructor(documentPath = OffscreenCoordinator.OFFSCREEN_PATH) {
    this.documentPath = documentPath;
    this.creatingPromise = null;
  }

  /**
   * Ensures the offscreen document exists and its message listener is ready before returning.
   * Guards chrome.offscreen.createDocument against concurrent races and polls readiness via PING_OFFSCREEN.
   */
  async ensureDocument() {
    const offscreenUrl = chrome.runtime.getURL(this.documentPath);
    if (!(await this.hasActiveDocument(offscreenUrl))) {
      if (!this.creatingPromise) {
        this.creatingPromise = chrome.offscreen.createDocument({
          url: this.documentPath,
          reasons: ['WORKERS'],
          justification: 'Run local face, gender, and iris neural networks off the webpage main thread.',
        });
      }

      try {
        await this.creatingPromise;
      } finally {
        this.creatingPromise = null;
      }
    }

    await this.waitUntilListenerReady();
  }

  /**
   * Polls the offscreen document with PING_OFFSCREEN until its ES module listener responds.
   * Prevents early ANALYZE_FRAME messages from failing while the 2 MB inference bundle parses.
   */
  async waitUntilListenerReady() {
    for (let attempt = 0; attempt < OffscreenCoordinator.READY_RETRY_COUNT; attempt++) {
      try {
        const response = await chrome.runtime.sendMessage(
          MessageProtocol.createMessage(MessageProtocol.TARGETS.OFFSCREEN, MessageProtocol.TYPES.PING_OFFSCREEN),
        );
        if (response?.ok) return;
      } catch {
        // Offscreen script is still initializing; retry after brief delay.
      }
      await new Promise((resolve) => setTimeout(resolve, OffscreenCoordinator.READY_RETRY_DELAY_MS));
    }
  }

  /**
   * Checks whether an offscreen document at offscreenUrl is already open in this extension.
   * Queries Chrome's runtime context registry without modifying state.
   */
  async hasActiveDocument(offscreenUrl) {
    if (typeof chrome.runtime.getContexts !== 'function') return false;
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [offscreenUrl],
    });
    return contexts.length > 0;
  }
}
