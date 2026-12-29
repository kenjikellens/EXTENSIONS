// src/shared/MessageProtocol.js
var MessageProtocol = class {
  static TARGETS = Object.freeze({
    BACKGROUND: "background",
    OFFSCREEN: "offscreen",
    CONTENT: "content"
  });
  static TYPES = Object.freeze({
    ENSURE_OFFSCREEN: "ENSURE_OFFSCREEN",
    PING_OFFSCREEN: "PING_OFFSCREEN",
    FETCH_IMAGE_BASE64: "FETCH_IMAGE_BASE64",
    ANALYZE_FRAME: "ANALYZE_FRAME",
    UPDATE_TAB_STATS: "UPDATE_TAB_STATS",
    GET_TAB_STATS: "GET_TAB_STATS",
    UPDATE_ENGINE_STATUS: "UPDATE_ENGINE_STATUS",
    GET_ENGINE_STATUS: "GET_ENGINE_STATUS"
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
    return Boolean(message && typeof message === "object" && message.target === expectedTarget);
  }
};

// src/background/OffscreenCoordinator.js
var OffscreenCoordinator = class _OffscreenCoordinator {
  static OFFSCREEN_PATH = "offscreen/offscreen.html";
  static READY_RETRY_COUNT = 20;
  static READY_RETRY_DELAY_MS = 50;
  /**
   * Initializes the OffscreenCoordinator with an empty creation lock.
   * Ensures concurrent callers share one pending creation promise instead of racing.
   */
  constructor(documentPath = _OffscreenCoordinator.OFFSCREEN_PATH) {
    this.documentPath = documentPath;
    this.creatingPromise = null;
  }
  /**
   * Ensures the offscreen document exists and its message listener is ready before returning.
   * Guards chrome.offscreen.createDocument against concurrent races and polls readiness via PING_OFFSCREEN.
   */
  async ensureDocument() {
    const offscreenUrl = chrome.runtime.getURL(this.documentPath);
    if (!await this.hasActiveDocument(offscreenUrl)) {
      if (!this.creatingPromise) {
        this.creatingPromise = chrome.offscreen.createDocument({
          url: this.documentPath,
          reasons: ["WORKERS"],
          justification: "Run local face, gender, and iris neural networks off the webpage main thread."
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
    for (let attempt = 0; attempt < _OffscreenCoordinator.READY_RETRY_COUNT; attempt++) {
      try {
        const response = await chrome.runtime.sendMessage(
          MessageProtocol.createMessage(MessageProtocol.TARGETS.OFFSCREEN, MessageProtocol.TYPES.PING_OFFSCREEN)
        );
        if (response?.ok) return;
      } catch {
      }
      await new Promise((resolve) => setTimeout(resolve, _OffscreenCoordinator.READY_RETRY_DELAY_MS));
    }
  }
  /**
   * Checks whether an offscreen document at offscreenUrl is already open in this extension.
   * Queries Chrome's runtime context registry without modifying state.
   */
  async hasActiveDocument(offscreenUrl) {
    if (typeof chrome.runtime.getContexts !== "function") return false;
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
      documentUrls: [offscreenUrl]
    });
    return contexts.length > 0;
  }
};

// src/background/CrossOriginImageFetcher.js
var CrossOriginImageFetcher = class _CrossOriginImageFetcher {
  static MAX_IMAGE_BYTES = 15 * 1024 * 1024;
  static CHUNK_SIZE = 32768;
  /**
   * Downloads an HTTP/HTTPS image URL and encodes it as a base64 data URL.
   * Enforces protocol, status, MIME type, and byte-size checks before encoding.
   */
  async fetchAsDataUrl(imageUrl) {
    const parsedUrl = this.parseAllowedUrl(imageUrl);
    const response = await fetch(parsedUrl.href, { credentials: "include" });
    if (!response.ok) {
      throw new Error(`Afbeelding ophalen mislukt (${response.status})`);
    }
    const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (contentType && !contentType.startsWith("image/") && contentType !== "application/octet-stream") {
      throw new Error(`Geen geldige afbeelding (${contentType})`);
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0 || buffer.byteLength > _CrossOriginImageFetcher.MAX_IMAGE_BYTES) {
      throw new Error("Afbeelding is leeg of te groot");
    }
    const mimeType = contentType.startsWith("image/") ? contentType : "image/png";
    return `data:${mimeType};base64,${this.arrayBufferToBase64(buffer)}`;
  }
  /**
   * Validates that an image URL uses http or https before the service worker fetches it.
   * Throws an error for unsupported or unsafe URI schemes.
   */
  parseAllowedUrl(rawUrl) {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error(`Niet-ondersteund protocol: ${url.protocol}`);
    }
    return url;
  }
  /**
   * Converts an ArrayBuffer to a base64 string using bounded chunks to avoid stack overflow.
   * Pure encoding helper with no external side effects.
   */
  arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunks = [];
    for (let offset = 0; offset < bytes.length; offset += _CrossOriginImageFetcher.CHUNK_SIZE) {
      const slice = bytes.subarray(offset, offset + _CrossOriginImageFetcher.CHUNK_SIZE);
      chunks.push(String.fromCharCode(...slice));
    }
    return btoa(chunks.join(""));
  }
};

// src/background/AutoReloader.js
var AutoReloader = class _AutoReloader {
  static CHECK_ALARM_NAME = "iris-shield-update-check";
  static CHECK_PERIOD_MINUTES = 0.5;
  /**
   * Initializes the AutoReloader with injectable runtime and fetch dependencies for testability.
   * Uses chrome.runtime and global fetch by default inside the MV3 service worker.
   */
  constructor(runtime = chrome?.runtime, alarms = chrome?.alarms, fetchFn = globalThis.fetch) {
    this.runtime = runtime;
    this.alarms = alarms;
    this.fetchFn = fetchFn;
  }
  /**
   * Registers the periodic update alarm along with startup and install checks.
   * Schedules a 30-second chrome.alarms interval so disk updates from install.bat apply automatically.
   */
  register() {
    this.alarms.create(_AutoReloader.CHECK_ALARM_NAME, {
      periodInMinutes: _AutoReloader.CHECK_PERIOD_MINUTES
    });
    this.alarms.onAlarm.addListener(async (alarm) => {
      if (alarm.name === _AutoReloader.CHECK_ALARM_NAME) {
        await this.checkForUpdate();
      }
    });
    this.runtime.onStartup.addListener(async () => {
      await this.checkForUpdate();
    });
    this.runtime.onInstalled.addListener(async () => {
      await this.checkForUpdate();
    });
  }
  /**
   * Fetches the uncached manifest.json from disk and reloads the extension if its version changed.
   * Silently ignores transient read errors so the next alarm cycle can retry cleanly.
   */
  async checkForUpdate() {
    try {
      const response = await this.fetchFn(this.runtime.getURL("manifest.json"), { cache: "no-store" });
      const diskManifest = await response.json();
      const runningVersion = this.runtime.getManifest()?.version;
      if (diskManifest?.version && diskManifest.version !== runningVersion) {
        this.runtime.reload();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }
};

// src/background/BackgroundService.js
var BackgroundService = class _BackgroundService {
  static STATS_SESSION_KEY = "irisShieldTabStats";
  static ENGINE_STATUS_SESSION_KEY = "irisShieldEngineStatus";
  /**
   * Initializes the BackgroundService with offscreen, image-fetch, and auto-reload collaborators.
   * Stores no volatile state in memory; per-tab stats persist in chrome.storage.session.
   */
  constructor(offscreenCoordinator = new OffscreenCoordinator(), imageFetcher = new CrossOriginImageFetcher(), autoReloader = new AutoReloader()) {
    this.offscreenCoordinator = offscreenCoordinator;
    this.imageFetcher = imageFetcher;
    this.autoReloader = autoReloader;
  }
  /**
   * Registers Chrome runtime and tab event listeners for the MV3 service worker.
   * Injects content.js into already-open tabs on install/update so pages work without manual refresh.
   */
  register() {
    this.autoReloader.register();
    chrome.runtime.onInstalled.addListener(async () => {
      await this.injectOpenTabs();
    });
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!MessageProtocol.isTarget(message, MessageProtocol.TARGETS.BACKGROUND)) return false;
      this.dispatchAsyncMessage(message, sender, sendResponse);
      return true;
    });
    chrome.tabs.onRemoved.addListener(async (tabId) => {
      await this.clearTabStats(tabId);
    });
    chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
      if (changeInfo.status === "loading") {
        await this.clearTabStats(tabId);
      }
    });
  }
  /**
   * Injects content.js into all currently open HTTP/HTTPS tabs after install or extension reload.
   * Silently skips restricted browser pages or frames where scripting is not permitted.
   */
  async injectOpenTabs() {
    try {
      const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
      await Promise.all(
        tabs.filter((tab) => typeof tab.id === "number").map(async (tab) => {
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id, allFrames: true },
              files: ["content.js"]
            });
          } catch {
          }
        })
      );
    } catch {
    }
  }
  /**
   * Executes async message handling and safely returns structured success or error responses.
   * Keeps the Chrome runtime message channel alive until sendResponse is invoked.
   */
  async dispatchAsyncMessage(message, sender, sendResponse) {
    try {
      const result = await this.handleMessage(message, sender);
      sendResponse({ ok: true, ...result });
    } catch (error) {
      sendResponse({ ok: false, error: error?.message ?? "Onbekende achtergrondfout" });
    }
  }
  /**
   * Routes background-targeted messages by MessageProtocol.TYPES using a handler lookup table.
   * Aggregates frame statistics per tab so top frames and iframes never overwrite each other.
   */
  async handleMessage(message, sender) {
    const handlers = {
      [MessageProtocol.TYPES.ENSURE_OFFSCREEN]: async () => {
        await this.offscreenCoordinator.ensureDocument();
        return {};
      },
      [MessageProtocol.TYPES.FETCH_IMAGE_BASE64]: async () => {
        const dataUrl = await this.imageFetcher.fetchAsDataUrl(message.imageUrl);
        return { dataUrl };
      },
      [MessageProtocol.TYPES.UPDATE_TAB_STATS]: async () => {
        const tabId = sender?.tab?.id;
        const frameId = sender?.frameId ?? 0;
        if (typeof tabId !== "number") return {};
        const frameStats = {
          femaleFaces: Number(message.femaleFaces ?? 0),
          maskedIrises: Number(message.maskedIrises ?? 0),
          protectedMedia: Number(message.protectedMedia ?? 0),
          discoveredImages: Number(message.discoveredImages ?? 0),
          discoveredVideos: Number(message.discoveredVideos ?? 0),
          lastError: String(message.lastError ?? "")
        };
        await this.saveFrameStats(tabId, frameId, frameStats);
        return {};
      },
      [MessageProtocol.TYPES.GET_TAB_STATS]: async () => {
        const tabId = message.tabId ?? sender?.tab?.id;
        const stats = typeof tabId === "number" ? await this.readTabStats(tabId) : null;
        return {
          stats: stats ?? {
            femaleFaces: 0,
            maskedIrises: 0,
            protectedMedia: 0,
            discoveredImages: 0,
            discoveredVideos: 0,
            lastError: ""
          }
        };
      },
      [MessageProtocol.TYPES.UPDATE_ENGINE_STATUS]: async () => {
        const status = {
          activeBackend: String(message.activeBackend ?? "onbekend"),
          inferenceMs: Number(message.inferenceMs ?? 0),
          lastError: String(message.lastError ?? ""),
          updatedAt: Date.now()
        };
        await chrome.storage.session.set({ [_BackgroundService.ENGINE_STATUS_SESSION_KEY]: status });
        return {};
      },
      [MessageProtocol.TYPES.GET_ENGINE_STATUS]: async () => {
        const data = await chrome.storage.session.get(_BackgroundService.ENGINE_STATUS_SESSION_KEY);
        return {
          status: data?.[_BackgroundService.ENGINE_STATUS_SESSION_KEY] ?? {
            activeBackend: "stand-by",
            inferenceMs: 0,
            lastError: ""
          }
        };
      }
    };
    const handler = handlers[message.type];
    if (!handler) throw new Error(`Onbekend berichttype: ${message.type}`);
    return handler();
  }
  /**
   * Persists per-frame detection statistics in chrome.storage.session and updates the tab badge.
   * Sums counts across all active frames within the same tab.
   */
  async saveFrameStats(tabId, frameId, frameStats) {
    const allTabs = await this.readAllTabStats();
    const tabKey = String(tabId);
    const frameMap = allTabs[tabKey] ?? {};
    frameMap[String(frameId)] = frameStats;
    allTabs[tabKey] = frameMap;
    await chrome.storage.session.set({ [_BackgroundService.STATS_SESSION_KEY]: allTabs });
    const aggregated = this.aggregateFrames(frameMap);
    await this.updateTabBadge(tabId, aggregated.maskedIrises);
  }
  /**
   * Reads and aggregates stored frame statistics for a single tab ID from chrome.storage.session.
   * Returns null when the tab has no recorded statistics yet.
   */
  async readTabStats(tabId) {
    const allTabs = await this.readAllTabStats();
    const frameMap = allTabs[String(tabId)];
    if (!frameMap) return null;
    return this.aggregateFrames(frameMap);
  }
  /**
   * Sums numeric metrics across all frames belonging to one tab and preserves any non-empty error.
   * Pure aggregation helper with no external side effects.
   */
  aggregateFrames(frameMap) {
    const totals = {
      femaleFaces: 0,
      maskedIrises: 0,
      protectedMedia: 0,
      discoveredImages: 0,
      discoveredVideos: 0,
      lastError: ""
    };
    for (const stats of Object.values(frameMap)) {
      if (!stats || typeof stats !== "object") continue;
      totals.femaleFaces += Number(stats.femaleFaces ?? 0);
      totals.maskedIrises += Number(stats.maskedIrises ?? 0);
      totals.protectedMedia += Number(stats.protectedMedia ?? 0);
      totals.discoveredImages += Number(stats.discoveredImages ?? 0);
      totals.discoveredVideos += Number(stats.discoveredVideos ?? 0);
      if (stats.lastError) totals.lastError = stats.lastError;
    }
    return totals;
  }
  /**
   * Removes stored statistics and clears the action badge when a tab closes or navigates.
   * Keeps session storage compact across long browsing sessions.
   */
  async clearTabStats(tabId) {
    const allTabs = await this.readAllTabStats();
    if (String(tabId) in allTabs) {
      delete allTabs[String(tabId)];
      await chrome.storage.session.set({ [_BackgroundService.STATS_SESSION_KEY]: allTabs });
    }
    await this.updateTabBadge(tabId, 0);
  }
  /**
   * Reads the per-tab statistics dictionary from chrome.storage.session.
   * Returns an empty object if session storage is uninitialized.
   */
  async readAllTabStats() {
    const data = await chrome.storage.session.get(_BackgroundService.STATS_SESSION_KEY);
    return data?.[_BackgroundService.STATS_SESSION_KEY] ?? {};
  }
  /**
   * Updates the extension action badge text and background color for a specific tab.
   * Silently ignores errors if the tab closed before the badge update completed.
   */
  async updateTabBadge(tabId, maskedIrises) {
    try {
      const text = maskedIrises > 0 ? String(Math.min(99, maskedIrises)) : "";
      await chrome.action.setBadgeText({ tabId, text });
      if (text) {
        await chrome.action.setBadgeBackgroundColor({ tabId, color: "#111827" });
      }
    } catch {
    }
  }
};

// src/background/index.js
var service = new BackgroundService();
service.register();
