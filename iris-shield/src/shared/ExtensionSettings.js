/**
 * Encapsulates extension configuration, detection thresholds, iris styling, and per-site pause rules.
 */
export class ExtensionSettings {
  static STORAGE_KEY = 'irisShieldSettings';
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
      maskMode: 'female',
      minFemaleConfidence: ExtensionSettings.DEFAULT_MIN_FEMALE_CONFIDENCE,
      faceDetectorConfidence: 0.25,
      irisStyle: 'black',
      irisHeartColor: '#ff4d8d',
      irisScale: 1.08,
      irisRoundness: 1.0,
      irisEdgeFade: 0.35,
      clipToEyelids: true,
      eyelidMargin: 0.04,
      maskOpacity: 1.0,
      whiskerEnabled: false,
      whiskerColor: '#1c1917',
      whiskerOpacity: 0.85,
      whiskerScale: 0.90,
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
      backend: 'auto',
      debugOverlay: false,
      debugShowBoxes: true,
      debugShowFaceMesh: true,
      debugShowEyes: true,
      debugShowIrises: true,
      debugHideMasks: false,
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
    const defaults = ExtensionSettings.createDefaults();
    const state = { ...defaults, ...(initialState ?? {}) };

    this.enabled = Boolean(state.enabled);
    this.pausedHosts = Array.isArray(state.pausedHosts)
      ? [...new Set(state.pausedHosts.filter(Boolean).map((host) => String(host).toLowerCase()))]
      : [];
    this.maskMode = state.maskMode === 'all' ? 'all' : 'female';
    this.minFemaleConfidence = ExtensionSettings.clampNumber(state.minFemaleConfidence, 0.05, 0.95, defaults.minFemaleConfidence);
    this.faceDetectorConfidence = ExtensionSettings.clampNumber(state.faceDetectorConfidence, 0.10, 0.90, defaults.faceDetectorConfidence);
    this.irisStyle = ['black', 'sclera', 'black-heart'].includes(state.irisStyle) ? state.irisStyle : defaults.irisStyle;
    this.irisHeartColor = /^#[0-9a-f]{6}$/i.test(String(state.irisHeartColor ?? ''))
      ? String(state.irisHeartColor).toLowerCase()
      : defaults.irisHeartColor;
    this.irisScale = ExtensionSettings.clampNumber(state.irisScale, 0.60, 2.20, defaults.irisScale);
    this.irisRoundness = ExtensionSettings.clampNumber(state.irisRoundness, 0.50, 1.00, defaults.irisRoundness);
    this.irisEdgeFade = ExtensionSettings.clampNumber(state.irisEdgeFade, 0.00, 0.80, defaults.irisEdgeFade);
    this.clipToEyelids = Boolean(state.clipToEyelids);
    this.eyelidMargin = ExtensionSettings.clampNumber(state.eyelidMargin, -0.10, 0.25, defaults.eyelidMargin);
    this.maskOpacity = ExtensionSettings.clampNumber(state.maskOpacity, 0.30, 1.0, defaults.maskOpacity);
    this.whiskerEnabled = Boolean(state.whiskerEnabled);
    this.whiskerColor = /^#[0-9a-f]{6}$/i.test(String(state.whiskerColor ?? ''))
      ? String(state.whiskerColor).toLowerCase()
      : defaults.whiskerColor;
    this.whiskerOpacity = ExtensionSettings.clampNumber(state.whiskerOpacity, 0.15, 1.0, defaults.whiskerOpacity);
    this.whiskerScale = ExtensionSettings.clampNumber(state.whiskerScale, 0.50, 1.40, defaults.whiskerScale);
    this.whiskerOffsetX = Math.round(ExtensionSettings.clampNumber(state.whiskerOffsetX, -30, 30, defaults.whiskerOffsetX));
    this.whiskerOffsetY = Math.round(ExtensionSettings.clampNumber(state.whiskerOffsetY, -40, 40, defaults.whiskerOffsetY));
    this.whiskerAngle = Math.round(ExtensionSettings.clampNumber(state.whiskerAngle, -45, 45, defaults.whiskerAngle));
    this.maxInferenceDimension = ExtensionSettings.INFERENCE_DIMENSIONS.includes(Number(state.maxInferenceDimension))
      ? Number(state.maxInferenceDimension)
      : defaults.maxInferenceDimension;
    this.videoInferenceDimension = ExtensionSettings.INFERENCE_DIMENSIONS.includes(Number(state.videoInferenceDimension))
      ? Number(state.videoInferenceDimension)
      : defaults.videoInferenceDimension;
    this.videoRenderDimension = ExtensionSettings.VIDEO_RENDER_DIMENSIONS.includes(Number(state.videoRenderDimension))
      ? Number(state.videoRenderDimension)
      : defaults.videoRenderDimension;
    this.videoIntervalMs = Math.round(ExtensionSettings.clampNumber(state.videoIntervalMs, 0, 64, defaults.videoIntervalMs));
    this.fastVideoTracking = Boolean(state.fastVideoTracking);
    this.motionCompensation = Boolean(state.motionCompensation);
    this.videoBufferSync = Boolean(state.videoBufferSync);
    this.videoBufferDelayMs = Math.round(ExtensionSettings.clampNumber(state.videoBufferDelayMs, 80, 1000, defaults.videoBufferDelayMs));
    this.minElementSizePx = Math.round(ExtensionSettings.clampNumber(state.minElementSizePx, 8, 128, defaults.minElementSizePx));
    this.backend = ['auto', 'webgl', 'cpu'].includes(state.backend) ? state.backend : 'auto';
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
    if (!storageArea) return new ExtensionSettings();
    const stored = await storageArea.get(ExtensionSettings.STORAGE_KEY);
    return new ExtensionSettings(stored?.[ExtensionSettings.STORAGE_KEY] ?? {});
  }

  /**
   * Persists current settings state to chrome.storage.local.
   * Updates the shared storage key observed by content scripts, popup, and options page.
   */
  async saveToStorage(storageArea = chrome?.storage?.local) {
    if (!storageArea) return;
    await storageArea.set({ [ExtensionSettings.STORAGE_KEY]: this.toPlainObject() });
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
    const normalized = (hostname ?? '').toLowerCase();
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
      this.debugOverlay ? 1 : 0,
    ].join('|');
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
      debugHideMasks: this.debugHideMasks,
    };
  }
}
