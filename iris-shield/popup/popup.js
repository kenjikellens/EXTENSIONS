// src/shared/ExtensionSettings.js
var ExtensionSettings = class _ExtensionSettings {
  static STORAGE_KEY = "irisShieldSettings";
  static DEFAULT_MIN_FEMALE_CONFIDENCE = 0.35;
  static INFERENCE_DIMENSIONS = [360, 480, 640, 800, 960, 1280, 1600, 1920, 0];
  static VIDEO_RENDER_DIMENSIONS = [720, 960, 1280, 1920, 0];
  /**
   * Returns a plain object containing all default tweakable extension settings.
   * Used for initial initialization and the Reset Defaults action in Advanced Options.
   */
  static createDefaults() {
    return {
      enabled: true,
      pausedHosts: [],
      maskMode: "female",
      minFemaleConfidence: _ExtensionSettings.DEFAULT_MIN_FEMALE_CONFIDENCE,
      faceDetectorConfidence: 0.25,
      irisStyle: "black",
      irisHeartColor: "#ff4d8d",
      irisScale: 1.08,
      irisRoundness: 1,
      irisEdgeFade: 0.35,
      clipToEyelids: true,
      eyelidMargin: 0.04,
      maskOpacity: 1,
      whiskerEnabled: false,
      whiskerColor: "#1c1917",
      whiskerOpacity: 0.85,
      whiskerScale: 0.9,
      whiskerOffsetX: 0,
      whiskerOffsetY: 0,
      whiskerAngle: 0,
      maxInferenceDimension: 1280,
      videoInferenceDimension: 640,
      videoRenderDimension: 0,
      videoIntervalMs: 16,
      fastVideoTracking: true,
      motionCompensation: true,
      videoBufferSync: true,
      videoBufferDelayMs: 300,
      minElementSizePx: 48,
      backend: "auto",
      debugOverlay: false,
      debugShowBoxes: true,
      debugShowFaceMesh: true,
      debugShowEyes: true,
      debugShowIrises: true,
      debugHideMasks: false
    };
  }
  /**
   * Clamps a numeric setting inside inclusive bounds or falls back to defaultValue when invalid.
   * Guards storage hydration against corrupted or manually edited values.
   */
  static clampNumber(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  }
  /**
   * Initializes an ExtensionSettings instance from partial persisted state merged with defaults.
   * Ensures every detection, iris, smoothing, and diagnostic parameter stays within safe ranges.
   */
  constructor(initialState = {}) {
    const defaults = _ExtensionSettings.createDefaults();
    const state = { ...defaults, ...initialState ?? {} };
    this.enabled = Boolean(state.enabled);
    this.pausedHosts = Array.isArray(state.pausedHosts) ? [...new Set(state.pausedHosts.filter(Boolean).map((host) => String(host).toLowerCase()))] : [];
    this.maskMode = state.maskMode === "all" ? "all" : "female";
    this.minFemaleConfidence = _ExtensionSettings.clampNumber(state.minFemaleConfidence, 0.05, 0.95, defaults.minFemaleConfidence);
    this.faceDetectorConfidence = _ExtensionSettings.clampNumber(state.faceDetectorConfidence, 0.1, 0.9, defaults.faceDetectorConfidence);
    this.irisStyle = ["black", "sclera", "black-heart"].includes(state.irisStyle) ? state.irisStyle : defaults.irisStyle;
    this.irisHeartColor = /^#[0-9a-f]{6}$/i.test(String(state.irisHeartColor ?? "")) ? String(state.irisHeartColor).toLowerCase() : defaults.irisHeartColor;
    this.irisScale = _ExtensionSettings.clampNumber(state.irisScale, 0.6, 2.2, defaults.irisScale);
    this.irisRoundness = _ExtensionSettings.clampNumber(state.irisRoundness, 0.5, 1, defaults.irisRoundness);
    this.irisEdgeFade = _ExtensionSettings.clampNumber(state.irisEdgeFade, 0, 0.8, defaults.irisEdgeFade);
    this.clipToEyelids = Boolean(state.clipToEyelids);
    this.eyelidMargin = _ExtensionSettings.clampNumber(state.eyelidMargin, -0.1, 0.25, defaults.eyelidMargin);
    this.maskOpacity = _ExtensionSettings.clampNumber(state.maskOpacity, 0.3, 1, defaults.maskOpacity);
    this.whiskerEnabled = Boolean(state.whiskerEnabled);
    this.whiskerColor = /^#[0-9a-f]{6}$/i.test(String(state.whiskerColor ?? "")) ? String(state.whiskerColor).toLowerCase() : defaults.whiskerColor;
    this.whiskerOpacity = _ExtensionSettings.clampNumber(state.whiskerOpacity, 0.15, 1, defaults.whiskerOpacity);
    this.whiskerScale = _ExtensionSettings.clampNumber(state.whiskerScale, 0.5, 1.4, defaults.whiskerScale);
    this.whiskerOffsetX = Math.round(_ExtensionSettings.clampNumber(state.whiskerOffsetX, -30, 30, defaults.whiskerOffsetX));
    this.whiskerOffsetY = Math.round(_ExtensionSettings.clampNumber(state.whiskerOffsetY, -40, 40, defaults.whiskerOffsetY));
    this.whiskerAngle = Math.round(_ExtensionSettings.clampNumber(state.whiskerAngle, -45, 45, defaults.whiskerAngle));
    this.maxInferenceDimension = _ExtensionSettings.INFERENCE_DIMENSIONS.includes(Number(state.maxInferenceDimension)) ? Number(state.maxInferenceDimension) : defaults.maxInferenceDimension;
    this.videoInferenceDimension = _ExtensionSettings.INFERENCE_DIMENSIONS.includes(Number(state.videoInferenceDimension)) ? Number(state.videoInferenceDimension) : defaults.videoInferenceDimension;
    this.videoRenderDimension = _ExtensionSettings.VIDEO_RENDER_DIMENSIONS.includes(Number(state.videoRenderDimension)) ? Number(state.videoRenderDimension) : defaults.videoRenderDimension;
    this.videoIntervalMs = Math.round(_ExtensionSettings.clampNumber(state.videoIntervalMs, 0, 64, defaults.videoIntervalMs));
    this.fastVideoTracking = Boolean(state.fastVideoTracking);
    this.motionCompensation = Boolean(state.motionCompensation);
    this.videoBufferSync = Boolean(state.videoBufferSync);
    this.videoBufferDelayMs = Math.round(_ExtensionSettings.clampNumber(state.videoBufferDelayMs, 80, 1e3, defaults.videoBufferDelayMs));
    this.minElementSizePx = Math.round(_ExtensionSettings.clampNumber(state.minElementSizePx, 8, 128, defaults.minElementSizePx));
    this.backend = ["auto", "webgl", "cpu"].includes(state.backend) ? state.backend : "auto";
    this.debugOverlay = Boolean(state.debugOverlay);
    this.debugShowBoxes = Boolean(state.debugShowBoxes);
    this.debugShowFaceMesh = Boolean(state.debugShowFaceMesh);
    this.debugShowEyes = Boolean(state.debugShowEyes);
    this.debugShowIrises = Boolean(state.debugShowIrises);
    this.debugHideMasks = Boolean(state.debugHideMasks);
  }
  /**
   * Loads persisted settings from chrome.storage.local into a new ExtensionSettings instance.
   * Reads the extension local storage bucket without mutating it.
   */
  static async loadFromStorage(storageArea = chrome?.storage?.local) {
    if (!storageArea) return new _ExtensionSettings();
    const stored = await storageArea.get(_ExtensionSettings.STORAGE_KEY);
    return new _ExtensionSettings(stored?.[_ExtensionSettings.STORAGE_KEY] ?? {});
  }
  /**
   * Persists current settings state to chrome.storage.local.
   * Updates the shared storage key observed by content scripts, popup, and options page.
   */
  async saveToStorage(storageArea = chrome?.storage?.local) {
    if (!storageArea) return;
    await storageArea.set({ [_ExtensionSettings.STORAGE_KEY]: this.toPlainObject() });
  }
  /**
   * Returns whether iris masking should run on the provided hostname.
   * Evaluates both the global enabled switch and the per-host pause list.
   */
  isActiveForHost(hostname) {
    if (!this.enabled) return false;
    if (!hostname) return true;
    return !this.pausedHosts.includes(hostname.toLowerCase());
  }
  /**
   * Toggles the pause state for a specific hostname and returns the new active state for that host.
   * Mutates this.pausedHosts in place so callers can persist the change afterward.
   */
  toggleHostPaused(hostname) {
    const normalized = (hostname ?? "").toLowerCase();
    if (!normalized) return this.enabled;
    const index = this.pausedHosts.indexOf(normalized);
    if (index >= 0) {
      this.pausedHosts.splice(index, 1);
    } else {
      this.pausedHosts.push(normalized);
    }
    return this.isActiveForHost(normalized);
  }
  /**
   * Returns a compact string fingerprint of settings that affect neural network inference output.
   * Used by ImageMediaTarget to trigger live re-analysis when thresholds or iris options change.
   */
  getAnalysisFingerprint() {
    return [
      this.maskMode,
      this.minFemaleConfidence.toFixed(2),
      this.faceDetectorConfidence.toFixed(2),
      this.irisScale.toFixed(2),
      this.irisRoundness.toFixed(2),
      this.clipToEyelids ? 1 : 0,
      this.eyelidMargin.toFixed(2),
      this.whiskerEnabled ? 1 : 0,
      this.whiskerScale.toFixed(2),
      this.whiskerOffsetX,
      this.whiskerOffsetY,
      this.whiskerAngle,
      this.maxInferenceDimension,
      this.backend,
      this.debugOverlay ? 1 : 0
    ].join("|");
  }
  /**
   * Serializes settings into a plain JSON-safe object for storage or messaging.
   * Reads internal instance properties without side effects.
   */
  toPlainObject() {
    return {
      enabled: this.enabled,
      pausedHosts: [...this.pausedHosts],
      maskMode: this.maskMode,
      minFemaleConfidence: this.minFemaleConfidence,
      faceDetectorConfidence: this.faceDetectorConfidence,
      irisStyle: this.irisStyle,
      irisHeartColor: this.irisHeartColor,
      irisScale: this.irisScale,
      irisRoundness: this.irisRoundness,
      irisEdgeFade: this.irisEdgeFade,
      clipToEyelids: this.clipToEyelids,
      eyelidMargin: this.eyelidMargin,
      maskOpacity: this.maskOpacity,
      whiskerEnabled: this.whiskerEnabled,
      whiskerColor: this.whiskerColor,
      whiskerOpacity: this.whiskerOpacity,
      whiskerScale: this.whiskerScale,
      whiskerOffsetX: this.whiskerOffsetX,
      whiskerOffsetY: this.whiskerOffsetY,
      whiskerAngle: this.whiskerAngle,
      maxInferenceDimension: this.maxInferenceDimension,
      videoInferenceDimension: this.videoInferenceDimension,
      videoRenderDimension: this.videoRenderDimension,
      videoIntervalMs: this.videoIntervalMs,
      fastVideoTracking: this.fastVideoTracking,
      motionCompensation: this.motionCompensation,
      videoBufferSync: this.videoBufferSync,
      videoBufferDelayMs: this.videoBufferDelayMs,
      minElementSizePx: this.minElementSizePx,
      backend: this.backend,
      debugOverlay: this.debugOverlay,
      debugShowBoxes: this.debugShowBoxes,
      debugShowFaceMesh: this.debugShowFaceMesh,
      debugShowEyes: this.debugShowEyes,
      debugShowIrises: this.debugShowIrises,
      debugHideMasks: this.debugHideMasks
    };
  }
};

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

// src/popup/PopupController.js
var PopupController = class {
  /**
   * Binds DOM element references and initializes runtime state placeholders.
   * Does not access chrome.* APIs until init() runs on DOMContentLoaded.
   */
  constructor() {
    this.settings = new ExtensionSettings();
    this.activeTabId = null;
    this.currentHost = "";
    this.elements = {
      globalToggle: document.getElementById("global-toggle"),
      siteToggle: document.getElementById("site-toggle"),
      whiskerToggle: document.getElementById("whisker-toggle"),
      currentHost: document.getElementById("current-host"),
      statusBadge: document.getElementById("status-badge"),
      statFaces: document.getElementById("stat-faces"),
      statIrises: document.getElementById("stat-irises"),
      mediaMeta: document.getElementById("media-meta"),
      engineMeta: document.getElementById("engine-meta"),
      protectedNote: document.getElementById("protected-note"),
      openOptions: document.getElementById("open-options")
    };
  }
  /**
   * Enhances switch inputs for browsers lacking native switch support, loads state, and binds listeners.
   * Queries the active tab and requests current detection counts and engine telemetry.
   */
  async init() {
    this.applySwitchFallbackIfNeeded();
    this.settings = await ExtensionSettings.loadFromStorage();
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    this.activeTabId = activeTab?.id ?? null;
    this.currentHost = this.extractHostname(activeTab?.url);
    this.renderSettings();
    await this.refreshEngineStatus();
    await this.refreshStats();
    this.elements.globalToggle.addEventListener("change", async () => {
      await this.handleGlobalToggle();
    });
    this.elements.siteToggle.addEventListener("change", async () => {
      await this.handleSiteToggle();
    });
    this.elements.whiskerToggle.addEventListener("change", async () => {
      await this.handleWhiskerToggle();
    });
    this.elements.openOptions.addEventListener("click", async () => {
      await chrome.runtime.openOptionsPage();
    });
  }
  /**
   * Applies role="switch" and fallback styling only when native HTMLInputElement switch is unsupported.
   * Keeps native behavior intact on browsers that already implement <input type="checkbox" switch>.
   */
  applySwitchFallbackIfNeeded() {
    if ("switch" in HTMLInputElement.prototype) return;
    for (const input of [this.elements.globalToggle, this.elements.siteToggle, this.elements.whiskerToggle]) {
      input.setAttribute("role", "switch");
      input.classList.add("switch-fallback");
    }
  }
  /**
   * Extracts a lowercase hostname from an HTTP/HTTPS tab URL, or returns empty string otherwise.
   * Prevents per-site pause entries from being stored for internal browser pages.
   */
  extractHostname(rawUrl) {
    if (!rawUrl) return "";
    try {
      const parsed = new URL(rawUrl);
      return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.hostname.toLowerCase() : "";
    } catch {
      return "";
    }
  }
  /**
   * Persists the global enabled toggle state and refreshes popup visual indicators.
   * Writes updated settings to chrome.storage.local so active tabs react immediately.
   */
  async handleGlobalToggle() {
    this.settings.enabled = this.elements.globalToggle.checked;
    await this.settings.saveToStorage();
    this.renderSettings();
  }
  /**
   * Toggles the per-site pause state for the active tab's hostname and persists settings.
   * Updates aria-checked and the status badge immediately after saving.
   */
  async handleSiteToggle() {
    if (!this.currentHost) return;
    this.settings.toggleHostPaused(this.currentHost);
    await this.settings.saveToStorage();
    this.renderSettings();
  }
  /**
   * Persists the whisker paint toggle state and updates popup switch accessibility state.
   * Writes updated settings to chrome.storage.local so active tabs show or hide whiskers immediately.
   */
  async handleWhiskerToggle() {
    this.settings.whiskerEnabled = this.elements.whiskerToggle.checked;
    await this.settings.saveToStorage();
    this.renderSettings();
  }
  /**
   * Updates switch values, accessibility attributes, host label, and status badge in the popup DOM.
   * Disables the per-site switch when the global switch is off or on non-web tabs.
   */
  renderSettings() {
    const isHostActive = this.settings.isActiveForHost(this.currentHost);
    this.elements.globalToggle.checked = this.settings.enabled;
    this.elements.globalToggle.setAttribute("aria-checked", String(this.settings.enabled));
    this.elements.siteToggle.disabled = !this.settings.enabled || !this.currentHost;
    this.elements.siteToggle.checked = isHostActive && Boolean(this.currentHost);
    this.elements.siteToggle.setAttribute("aria-checked", String(this.elements.siteToggle.checked));
    this.elements.whiskerToggle.disabled = !this.settings.enabled;
    this.elements.whiskerToggle.checked = this.settings.whiskerEnabled;
    this.elements.whiskerToggle.setAttribute("aria-checked", String(this.settings.whiskerEnabled));
    this.elements.currentHost.textContent = this.currentHost || "Niet beschikbaar op deze pagina";
    this.elements.statusBadge.textContent = isHostActive ? "Actief" : "Gepauzeerd";
    this.elements.statusBadge.classList.toggle("is-paused", !isHostActive);
  }
  /**
   * Fetches detection statistics for the active tab from BackgroundService and updates counters.
   * Shows the protected-media notice when at least one video stream could not be sampled.
   */
  async refreshStats() {
    if (typeof this.activeTabId !== "number") return;
    try {
      const response = await chrome.runtime.sendMessage(
        MessageProtocol.createMessage(
          MessageProtocol.TARGETS.BACKGROUND,
          MessageProtocol.TYPES.GET_TAB_STATS,
          { tabId: this.activeTabId }
        )
      );
      const stats = response?.stats ?? {};
      this.elements.statFaces.textContent = String(stats.femaleFaces ?? 0);
      this.elements.statIrises.textContent = String(stats.maskedIrises ?? 0);
      const imgCount = Number(stats.discoveredImages ?? 0);
      const vidCount = Number(stats.discoveredVideos ?? 0);
      this.elements.mediaMeta.textContent = `Gevonden media: ${imgCount} foto's \xB7 ${vidCount} video's`;
      if (stats.lastError) {
        this.elements.engineMeta.textContent = `Fout: ${stats.lastError}`;
      }
      this.elements.protectedNote.hidden = !(Number(stats.protectedMedia ?? 0) > 0);
    } catch {
    }
  }
  /**
   * Fetches active backend and latency telemetry from BackgroundService for display in the popup.
   * Surfaces any model initialization error concisely if offscreen inference failed.
   */
  async refreshEngineStatus() {
    try {
      const response = await chrome.runtime.sendMessage(
        MessageProtocol.createMessage(
          MessageProtocol.TARGETS.BACKGROUND,
          MessageProtocol.TYPES.GET_ENGINE_STATUS
        )
      );
      const status = response?.status;
      if (!status) return;
      if (status.lastError) {
        this.elements.engineMeta.textContent = `Fout: ${status.lastError}`;
        return;
      }
      const timing = status.inferenceMs > 0 ? ` (${status.inferenceMs} ms)` : "";
      const modeText = this.settings.maskMode === "all" ? "alle gezichten" : `vrouw >= ${Math.round(this.settings.minFemaleConfidence * 100)}%`;
      this.elements.engineMeta.textContent = `Engine: ${status.activeBackend}${timing} \xB7 ${modeText}`;
    } catch {
    }
  }
};

// src/popup/index.js
document.addEventListener("DOMContentLoaded", async () => {
  const controller = new PopupController();
  await controller.init();
});
