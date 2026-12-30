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

// src/options/OptionsController.js
var OptionsController = class {
  /**
   * Captures all DOM control references on options.html.
   * Defers loading persisted values until init() runs after DOMContentLoaded.
   */
  constructor() {
    this.settings = new ExtensionSettings();
    this.elements = {
      maskMode: document.getElementById("mask-mode"),
      femaleConfidence: document.getElementById("female-confidence"),
      femaleConfidenceOut: document.getElementById("female-confidence-out"),
      detectorConfidence: document.getElementById("detector-confidence"),
      detectorConfidenceOut: document.getElementById("detector-confidence-out"),
      inferenceDimension: document.getElementById("inference-dimension"),
      irisStyle: document.getElementById("iris-style"),
      irisHeartColorField: document.getElementById("iris-heart-color-field"),
      irisHeartColor: document.getElementById("iris-heart-color"),
      irisHeartColorOut: document.getElementById("iris-heart-color-out"),
      irisScale: document.getElementById("iris-scale"),
      irisScaleOut: document.getElementById("iris-scale-out"),
      irisRoundness: document.getElementById("iris-roundness"),
      irisRoundnessOut: document.getElementById("iris-roundness-out"),
      irisEdgeFade: document.getElementById("iris-edge-fade"),
      irisEdgeFadeOut: document.getElementById("iris-edge-fade-out"),
      eyelidMargin: document.getElementById("eyelid-margin"),
      eyelidMarginOut: document.getElementById("eyelid-margin-out"),
      maskOpacity: document.getElementById("mask-opacity"),
      maskOpacityOut: document.getElementById("mask-opacity-out"),
      clipEyelids: document.getElementById("clip-eyelids"),
      whiskerEnabled: document.getElementById("whisker-enabled"),
      whiskerColor: document.getElementById("whisker-color"),
      whiskerColorOut: document.getElementById("whisker-color-out"),
      whiskerOpacity: document.getElementById("whisker-opacity"),
      whiskerOpacityOut: document.getElementById("whisker-opacity-out"),
      whiskerScale: document.getElementById("whisker-scale"),
      whiskerScaleOut: document.getElementById("whisker-scale-out"),
      videoInterval: document.getElementById("video-interval"),
      videoIntervalOut: document.getElementById("video-interval-out"),
      videoInferenceDimension: document.getElementById("video-inference-dimension"),
      videoRenderDimension: document.getElementById("video-render-dimension"),
      videoBufferSync: document.getElementById("video-buffer-sync"),
      videoBufferDelay: document.getElementById("video-buffer-delay"),
      videoBufferDelayOut: document.getElementById("video-buffer-delay-out"),
      fastVideoTracking: document.getElementById("fast-video-tracking"),
      motionCompensation: document.getElementById("motion-compensation"),
      minElementSize: document.getElementById("min-element-size"),
      minElementSizeOut: document.getElementById("min-element-size-out"),
      backendSelect: document.getElementById("backend-select"),
      debugOverlay: document.getElementById("debug-overlay"),
      debugShowBoxes: document.getElementById("debug-show-boxes"),
      debugShowFaceMesh: document.getElementById("debug-show-facemesh"),
      debugShowEyes: document.getElementById("debug-show-eyes"),
      debugShowIrises: document.getElementById("debug-show-irises"),
      debugHideMasks: document.getElementById("debug-hide-masks"),
      pausedSites: document.getElementById("paused-sites"),
      engineStatusText: document.getElementById("engine-status-text"),
      resetDefaults: document.getElementById("reset-defaults")
    };
  }
  /**
   * Applies switch fallbacks, loads persisted settings, attaches input listeners, and polls engine status.
   * Synchronizes external storage changes from the popup immediately into the options UI.
   */
  async init() {
    this.applySwitchFallbackIfNeeded();
    this.settings = await ExtensionSettings.loadFromStorage();
    this.render();
    this.bindEvents();
    await this.refreshEngineStatus();
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local" || !changes[ExtensionSettings.STORAGE_KEY]) return;
      this.settings = new ExtensionSettings(changes[ExtensionSettings.STORAGE_KEY].newValue ?? {});
      this.render();
    });
  }
  /**
   * Applies role="switch" and fallback styling when native HTMLInputElement switch is unsupported.
   * Preserves native switch semantics on browsers that already implement the attribute.
   */
  applySwitchFallbackIfNeeded() {
    if ("switch" in HTMLInputElement.prototype) return;
    const switches = [
      this.elements.clipEyelids,
      this.elements.whiskerEnabled,
      this.elements.videoBufferSync,
      this.elements.fastVideoTracking,
      this.elements.motionCompensation,
      this.elements.debugOverlay,
      this.elements.debugShowBoxes,
      this.elements.debugShowFaceMesh,
      this.elements.debugShowEyes,
      this.elements.debugShowIrises,
      this.elements.debugHideMasks
    ];
    for (const input of switches) {
      input.setAttribute("role", "switch");
      input.classList.add("switch-fallback");
    }
  }
  /**
   * Binds live input and change listeners so every tweak persists immediately to chrome.storage.local.
   * Also connects the reset-defaults action button.
   */
  bindEvents() {
    const saveFromInputs = async () => {
      this.readInputsIntoSettings();
      this.renderOutputs();
      await this.settings.saveToStorage();
    };
    const liveControls = [
      this.elements.maskMode,
      this.elements.femaleConfidence,
      this.elements.detectorConfidence,
      this.elements.inferenceDimension,
      this.elements.irisStyle,
      this.elements.irisHeartColor,
      this.elements.irisScale,
      this.elements.irisRoundness,
      this.elements.irisEdgeFade,
      this.elements.eyelidMargin,
      this.elements.maskOpacity,
      this.elements.clipEyelids,
      this.elements.whiskerEnabled,
      this.elements.whiskerColor,
      this.elements.whiskerOpacity,
      this.elements.whiskerScale,
      this.elements.videoInterval,
      this.elements.videoInferenceDimension,
      this.elements.videoRenderDimension,
      this.elements.videoBufferSync,
      this.elements.videoBufferDelay,
      this.elements.fastVideoTracking,
      this.elements.motionCompensation,
      this.elements.minElementSize,
      this.elements.backendSelect,
      this.elements.debugOverlay,
      this.elements.debugShowBoxes,
      this.elements.debugShowFaceMesh,
      this.elements.debugShowEyes,
      this.elements.debugShowIrises,
      this.elements.debugHideMasks
    ];
    for (const control of liveControls) {
      control.addEventListener("input", () => {
        saveFromInputs();
      });
      control.addEventListener("change", () => {
        saveFromInputs();
      });
    }
    this.elements.resetDefaults.addEventListener("click", async () => {
      const preservedEnabled = this.settings.enabled;
      const preservedPaused = [...this.settings.pausedHosts];
      this.settings = new ExtensionSettings({
        ...ExtensionSettings.createDefaults(),
        enabled: preservedEnabled,
        pausedHosts: preservedPaused
      });
      this.render();
      await this.settings.saveToStorage();
    });
  }
  /**
   * Reads current form control values into this.settings with numeric validation via ExtensionSettings.
   * Updates only in-memory settings fields before persistence.
   */
  readInputsIntoSettings() {
    this.settings = new ExtensionSettings({
      ...this.settings.toPlainObject(),
      maskMode: this.elements.maskMode.value,
      minFemaleConfidence: Number(this.elements.femaleConfidence.value) / 100,
      faceDetectorConfidence: Number(this.elements.detectorConfidence.value) / 100,
      maxInferenceDimension: Number(this.elements.inferenceDimension.value),
      irisStyle: this.elements.irisStyle.value,
      irisHeartColor: this.elements.irisHeartColor.value,
      irisScale: Number(this.elements.irisScale.value),
      irisRoundness: Number(this.elements.irisRoundness.value) / 100,
      irisEdgeFade: Number(this.elements.irisEdgeFade.value) / 100,
      eyelidMargin: Number(this.elements.eyelidMargin.value) / 100,
      maskOpacity: Number(this.elements.maskOpacity.value) / 100,
      clipToEyelids: this.elements.clipEyelids.checked,
      whiskerEnabled: this.elements.whiskerEnabled.checked,
      whiskerColor: this.elements.whiskerColor.value,
      whiskerOpacity: Number(this.elements.whiskerOpacity.value) / 100,
      whiskerScale: Number(this.elements.whiskerScale.value),
      videoIntervalMs: Number(this.elements.videoInterval.value),
      videoInferenceDimension: Number(this.elements.videoInferenceDimension.value),
      videoRenderDimension: Number(this.elements.videoRenderDimension.value),
      videoBufferSync: this.elements.videoBufferSync.checked,
      videoBufferDelayMs: Number(this.elements.videoBufferDelay.value),
      fastVideoTracking: this.elements.fastVideoTracking.checked,
      motionCompensation: this.elements.motionCompensation.checked,
      minElementSizePx: Number(this.elements.minElementSize.value),
      backend: this.elements.backendSelect.value,
      debugOverlay: this.elements.debugOverlay.checked,
      debugShowBoxes: this.elements.debugShowBoxes.checked,
      debugShowFaceMesh: this.elements.debugShowFaceMesh.checked,
      debugShowEyes: this.elements.debugShowEyes.checked,
      debugShowIrises: this.elements.debugShowIrises.checked,
      debugHideMasks: this.elements.debugHideMasks.checked
    });
  }
  /**
   * Populates every form control, switch aria state, and paused-host list from this.settings.
   * Calls renderOutputs() so slider percentage/scale labels stay synchronized.
   */
  render() {
    this.elements.maskMode.value = this.settings.maskMode;
    this.elements.femaleConfidence.value = String(Math.round(this.settings.minFemaleConfidence * 100));
    this.elements.detectorConfidence.value = String(Math.round(this.settings.faceDetectorConfidence * 100));
    this.elements.inferenceDimension.value = String(this.settings.maxInferenceDimension);
    this.elements.irisStyle.value = this.settings.irisStyle;
    this.elements.irisHeartColor.value = this.settings.irisHeartColor;
    this.elements.irisScale.value = this.settings.irisScale.toFixed(2);
    this.elements.irisRoundness.value = String(Math.round(this.settings.irisRoundness * 100));
    this.elements.irisEdgeFade.value = String(Math.round(this.settings.irisEdgeFade * 100));
    this.elements.eyelidMargin.value = String(Math.round(this.settings.eyelidMargin * 100));
    this.elements.maskOpacity.value = String(Math.round(this.settings.maskOpacity * 100));
    this.elements.clipEyelids.checked = this.settings.clipToEyelids;
    this.elements.clipEyelids.setAttribute("aria-checked", String(this.settings.clipToEyelids));
    this.elements.whiskerEnabled.checked = this.settings.whiskerEnabled;
    this.elements.whiskerEnabled.setAttribute("aria-checked", String(this.settings.whiskerEnabled));
    this.elements.whiskerColor.value = this.settings.whiskerColor;
    this.elements.whiskerOpacity.value = String(Math.round(this.settings.whiskerOpacity * 100));
    this.elements.whiskerScale.value = this.settings.whiskerScale.toFixed(2);
    this.elements.videoInterval.value = String(this.settings.videoIntervalMs);
    this.elements.videoInferenceDimension.value = String(this.settings.videoInferenceDimension);
    this.elements.videoRenderDimension.value = String(this.settings.videoRenderDimension);
    this.elements.videoBufferSync.checked = this.settings.videoBufferSync;
    this.elements.videoBufferSync.setAttribute("aria-checked", String(this.settings.videoBufferSync));
    this.elements.videoBufferDelay.value = String(this.settings.videoBufferDelayMs);
    this.elements.videoBufferDelay.disabled = !this.settings.videoBufferSync;
    this.elements.fastVideoTracking.checked = this.settings.fastVideoTracking;
    this.elements.fastVideoTracking.setAttribute("aria-checked", String(this.settings.fastVideoTracking));
    this.elements.motionCompensation.checked = this.settings.motionCompensation;
    this.elements.motionCompensation.setAttribute("aria-checked", String(this.settings.motionCompensation));
    this.elements.minElementSize.value = String(this.settings.minElementSizePx);
    this.elements.backendSelect.value = this.settings.backend;
    this.elements.debugOverlay.checked = this.settings.debugOverlay;
    this.elements.debugOverlay.setAttribute("aria-checked", String(this.settings.debugOverlay));
    const switchFields = [
      ["debugShowBoxes", this.elements.debugShowBoxes],
      ["debugShowFaceMesh", this.elements.debugShowFaceMesh],
      ["debugShowEyes", this.elements.debugShowEyes],
      ["debugShowIrises", this.elements.debugShowIrises],
      ["debugHideMasks", this.elements.debugHideMasks]
    ];
    for (const [key, input] of switchFields) {
      input.checked = this.settings[key];
      input.setAttribute("aria-checked", String(this.settings[key]));
    }
    this.elements.pausedSites.textContent = this.settings.pausedHosts.length > 0 ? this.settings.pausedHosts.join(", ") : "Geen gepauzeerde websites.";
    this.renderOutputs();
  }
  /**
   * Updates all live numeric <output> elements next to range sliders.
   * Pure DOM presentation update derived from current this.settings values.
   */
  renderOutputs() {
    const marginPct = Math.round(this.settings.eyelidMargin * 100);
    this.elements.femaleConfidenceOut.textContent = `${Math.round(this.settings.minFemaleConfidence * 100)}%`;
    this.elements.detectorConfidenceOut.textContent = `${Math.round(this.settings.faceDetectorConfidence * 100)}%`;
    this.elements.irisHeartColorField.hidden = this.settings.irisStyle !== "black-heart";
    this.elements.irisHeartColorOut.textContent = this.settings.irisHeartColor.toUpperCase();
    this.elements.irisScaleOut.textContent = `${this.settings.irisScale.toFixed(2)}x`;
    this.elements.irisRoundnessOut.textContent = `${Math.round(this.settings.irisRoundness * 100)}%`;
    this.elements.irisEdgeFadeOut.textContent = `${Math.round(this.settings.irisEdgeFade * 100)}%`;
    this.elements.eyelidMarginOut.textContent = marginPct > 0 ? `+${marginPct}%` : `${marginPct}%`;
    this.elements.maskOpacityOut.textContent = `${Math.round(this.settings.maskOpacity * 100)}%`;
    this.elements.whiskerColorOut.textContent = this.settings.whiskerColor.toUpperCase();
    this.elements.whiskerOpacityOut.textContent = `${Math.round(this.settings.whiskerOpacity * 100)}%`;
    this.elements.whiskerScaleOut.textContent = `${this.settings.whiskerScale.toFixed(2)}x`;
    this.elements.videoIntervalOut.textContent = this.settings.videoIntervalMs === 0 ? "0 ms (direct)" : `${this.settings.videoIntervalMs} ms`;
    this.elements.videoBufferDelayOut.textContent = `${this.settings.videoBufferDelayMs} ms`;
    this.elements.minElementSizeOut.textContent = `${this.settings.minElementSizePx} px`;
  }
  /**
   * Queries BackgroundService for active inference backend, timing, and error diagnostics.
   * Updates the status banner at the top of the Advanced Options page.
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
        this.elements.engineStatusText.textContent = `Engine-fout (${status.activeBackend}): ${status.lastError}`;
        return;
      }
      const timing = status.inferenceMs > 0 ? ` \xB7 Laatste frame: ${status.inferenceMs} ms` : " \xB7 Wacht op eerste media-analyse";
      this.elements.engineStatusText.textContent = `Actieve backend: ${status.activeBackend}${timing}`;
    } catch {
      this.elements.engineStatusText.textContent = "Engine-status kon niet worden opgehaald.";
    }
  }
};

// src/options/index.js
document.addEventListener("DOMContentLoaded", async () => {
  const controller = new OptionsController();
  await controller.init();
});
