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

// src/options/preview-faces.json
var preview_faces_default = [{ rotation: { angle: { pitch: 0.148, yaw: -3e-3, roll: -0.021 } }, mesh: { "1": [459.487, 555.369], "4": [458.898, 529.076], "5": [458.057, 491.946], "6": [456.429, 398.529], "10": [449.945, 149.467], "33": [270.453, 367.692], "50": [257.413, 511.699], "61": [352.663, 647.38], "93": [184.241, 489.596], "101": [315.536, 482.401], "147": [214.568, 547.231], "152": [465.33, 825.204], "197": [456.726, 430.918], "203": [355.095, 552.897], "205": [294.015, 548.187], "263": [638.441, 363.824], "280": [659.299, 505.042], "291": [569.702, 646.081], "323": [731.156, 481.845], "330": [600.407, 478.045], "376": [703.983, 539.544], "423": [564.346, 549.956], "425": [625.155, 543.246] }, annotations: { leftEyeUpper0: [[633.396, 359.367], [626.482, 354.226], [613.73, 347.924], [593.662, 344.443], [570.461, 346.801], [547.421, 357.065], [530.536, 370.327]], leftEyeLower0: [[638.441, 363.824], [629.901, 372.179], [620.502, 377.513], [606.76, 381.561], [586.387, 383.463], [563.984, 381.925], [543.51, 380.095], [529.577, 379.964], [522.712, 379.315]], leftEyeIris: [[586.089, 361.48], [612.624, 360.759], [585.59, 337.581], [559.117, 361.748], [585.64, 385.899]], rightEyeUpper0: [[275.528, 362.641], [282.07, 357.196], [294.093, 350.788], [315.025, 346.858], [338.002, 348.94], [362.04, 358.775], [380.566, 372.204]], rightEyeLower0: [[270.453, 367.692], [279.473, 375.746], [288.727, 381.395], [302.569, 386.044], [324.198, 387.567], [346.425, 385.126], [367.813, 382.284], [382.575, 381.923], [388.918, 380.622]], rightEyeIris: [[323.176, 364.189], [349.815, 363.964], [323.118, 340.31], [296.453, 364.341], [323.255, 389.157]] } }, { rotation: { angle: { pitch: 0.059, yaw: -0.444, roll: 8e-3 } }, mesh: { "1": [167.89, 536.124], "4": [165.246, 510.368], "5": [174.881, 475.961], "6": [208.617, 389.866], "10": [222.957, 156.725], "33": [113.159, 364.753], "50": [95.058, 498.329], "61": [167.56, 640.969], "93": [156.421, 484.776], "101": [127.967, 471.367], "147": [99.889, 531.957], "152": [243.065, 811.423], "197": [196.901, 419.909], "203": [145.388, 538.507], "205": [110.852, 532.713], "263": [430.051, 364.767], "280": [437.867, 508.028], "291": [347.604, 639.684], "323": [641.234, 501.278], "330": [368.069, 475.624], "376": [530.758, 552.289], "423": [326.604, 544.841], "425": [391.002, 543.474] }, annotations: { leftEyeUpper0: [[421.201, 359.362], [410.905, 353.505], [395.406, 346.727], [373.297, 342.993], [351.469, 344.517], [329.723, 354.181], [313.914, 367.515]], leftEyeLower0: [[430.051, 364.767], [417.857, 373.475], [403.999, 378.94], [386.659, 382.488], [364.326, 383.243], [343.758, 380.825], [325.703, 377.781], [313.032, 376.638], [306.919, 375.718]], leftEyeIris: [[388.561, 359.282], [415.284, 359.541], [388.552, 335.395], [361.958, 358.448], [388.031, 383.558]], rightEyeUpper0: [[113.876, 359.413], [117.162, 353.772], [125.551, 347.401], [143.412, 344.157], [165.075, 347.034], [184.079, 355.745], [195.87, 367.803]], rightEyeLower0: [[113.159, 364.753], [116.213, 373.256], [120.853, 379.779], [130.262, 384.807], [147.963, 386.678], [167.437, 384.417], [185.381, 380.383], [196.502, 378.099], [201.057, 375.798]], rightEyeIris: [[165.704, 363.029], [190.606, 363.439], [165.77, 339.879], [140.559, 362.579], [165.726, 387.142]] } }];

// src/shared/WhiskerGeometry.js
var WhiskerGeometry = class _WhiskerGeometry {
  static MIN_CHEEK_SPAN_PX = 6;
  static DEFAULT_THICKNESS_RATIO = 0.029;
  static DEFAULT_WHISKER_SCALE = 0.9;
  static OUTER_REACH_BASE = 0.84;
  static INNER_OFFSET_RATIO = 0.012;
  static FAN_STEP_RAD = 14 * Math.PI / 180;
  /**
   * Creates a WhiskerGeometry instance holding cheek groups of normalized quadratic strokes and ambient light.
   * Coordinates stay resolution-independent for seamless rendering across DOM resizes and buffered canvases.
   */
  constructor({ cheeks = [], ambientLight = 0.65 } = {}) {
    this.cheeks = Array.isArray(cheeks) ? cheeks : [];
    this.ambientLight = Number.isFinite(ambientLight) ? Math.min(1, Math.max(0.15, ambientLight)) : 0.65;
  }
  /**
   * Extracts left and right curved cheek/jaw whisker strokes from a 468-point MediaPipe face or bounding box.
   * Scales outward cheek span cleanly and hides the far cheek when head yaw turns sharply sideways.
   */
  static fromFaceResult(face, frameWidth, frameHeight, {
    ambientLight = 0.65,
    whiskerScale = _WhiskerGeometry.DEFAULT_WHISKER_SCALE,
    whiskerOffsetX = 0,
    whiskerOffsetY = 0,
    whiskerAngle = 0
  } = {}) {
    const light = typeof ambientLight === "number" ? ambientLight : 0.65;
    if (!face || !frameWidth || !frameHeight) return null;
    const mesh = Array.isArray(face.mesh) ? face.mesh : null;
    const yawRad = Math.abs(face?.rotation?.angle?.yaw ?? 0);
    const scale = Math.min(1.4, Math.max(0.5, Number(whiskerScale) || _WhiskerGeometry.DEFAULT_WHISKER_SCALE));
    const rawCheeks = mesh && mesh.length >= 455 ? _WhiskerGeometry.buildCheeksFromMesh(mesh, frameWidth, frameHeight, scale) : _WhiskerGeometry.buildFallbackCheeksFromBox(face, frameWidth, frameHeight, scale);
    if (!rawCheeks.length) return null;
    const maxSpan = Math.max(...rawCheeks.map((cheek) => cheek.spanNorm));
    const filtered = rawCheeks.filter((cheek) => {
      if (maxSpan <= 0) return false;
      if (yawRad >= 0.68 && cheek.spanNorm < maxSpan * 0.45) return false;
      return cheek.spanNorm >= maxSpan * 0.3;
    });
    if (!filtered.length) return null;
    if (whiskerOffsetX || whiskerOffsetY || whiskerAngle) {
      const up = mesh?.length >= 455 ? _WhiskerGeometry.faceUp(mesh) : [0, -1];
      for (const cheek of filtered) {
        _WhiskerGeometry.positionCheek(
          cheek,
          frameWidth,
          frameHeight,
          up,
          maxSpan,
          whiskerOffsetX,
          whiskerOffsetY,
          whiskerAngle
        );
      }
    }
    return new _WhiskerGeometry({ cheeks: filtered, ambientLight: light });
  }
  // Move in face space. The far cheek is foreshortened horizontally but both
  // cheeks travel the same distance vertically. Rotate in pixels, even on 16:9 video.
  static positionCheek(cheek, width, height, [ux, uy], maxSpan, offsetX, offsetY, degrees) {
    const sign = cheek.side === "right" ? -1 : 1;
    const out = sign * offsetX * cheek.spanNorm * width / 100;
    const up = offsetY * maxSpan * width / 100;
    const angle = -sign * degrees * Math.PI / 180;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const [x, y] = cheek.strokes[Math.floor(cheek.strokes.length / 2)].start;
    const move = ([px, py]) => {
      const dx = (px - x) * width, dy = (py - y) * height;
      return [
        x + (dx * cos - dy * sin - uy * out + ux * up) / width,
        y + (dx * sin + dy * cos + ux * out + uy * up) / height
      ];
    };
    [cheek.centerX, cheek.centerY] = move([cheek.centerX, cheek.centerY]);
    for (const stroke of cheek.strokes) {
      stroke.start = move(stroke.start);
      stroke.control = move(stroke.control);
      stroke.end = move(stroke.end);
    }
  }
  static faceUp(mesh) {
    const vertical = _WhiskerGeometry.normalizeUpVector(mesh[10], mesh[152]);
    let ux = vertical[0], uy = vertical[1];
    for (const [a, b, weight] of [[33, 263, 1.4], [61, 291, 0.6]]) {
      if (!mesh[a] || !mesh[b]) continue;
      const dx = mesh[b][0] - mesh[a][0], dy = mesh[b][1] - mesh[a][1];
      const length = Math.hypot(dx, dy);
      if (length < 4 || dy * vertical[0] - dx * vertical[1] < 0.7 * length) continue;
      ux += weight * dy / length;
      uy -= weight * dx / length;
    }
    const magnitude = Math.hypot(ux, uy);
    return [ux / magnitude, uy / magnitude];
  }
  static buildCheeksFromMesh(mesh, frameWidth, frameHeight, whiskerScale = 0.9) {
    const nose = mesh[1] ?? mesh[4];
    const upDir = _WhiskerGeometry.faceUp(mesh);
    const rightOrigin = _WhiskerGeometry.lerpPoint(mesh[203], mesh[205], 0.22);
    const rightOuter = _WhiskerGeometry.lerpPoint(mesh[147], mesh[93], 0.62);
    const leftOrigin = _WhiskerGeometry.lerpPoint(mesh[423], mesh[425], 0.22);
    const leftOuter = _WhiskerGeometry.lerpPoint(mesh[376], mesh[323], 0.62);
    const specs = [
      {
        side: "right",
        pairs: _WhiskerGeometry.buildSymmetricFanPairs(rightOrigin, rightOuter, upDir, -1)
      },
      {
        side: "left",
        pairs: _WhiskerGeometry.buildSymmetricFanPairs(leftOrigin, leftOuter, upDir, 1)
      }
    ];
    const cheeks = [];
    for (const spec of specs) {
      const cheek = _WhiskerGeometry.buildCheekFromPairs(spec.side, spec.pairs, upDir, nose, frameWidth, frameHeight, whiskerScale);
      if (cheek) cheeks.push(cheek);
    }
    return cheeks;
  }
  /**
   * Generates [inner, outer, arch] stroke pairs fanning outward with equal angular spacing.
   * Ensures bottom-to-middle and middle-to-top rotations stay balanced across head tilts and poses.
   */
  static buildSymmetricFanPairs(origin, outerAnchor, upDir, sideSign) {
    if (!origin || !outerAnchor) return [];
    const baseDx = outerAnchor[0] - origin[0];
    const baseDy = outerAnchor[1] - origin[1];
    const outward = sideSign * (baseDy * upDir[0] - baseDx * upDir[1]);
    if (outward <= 0) return [];
    const baseLen = Math.min(Math.hypot(baseDx, baseDy), outward * 1.24);
    if (baseLen < _WhiskerGeometry.MIN_CHEEK_SPAN_PX) return [];
    const rise = Math.max(-0.15, Math.min(0.15, (baseDx * upDir[0] + baseDy * upDir[1]) / baseLen * 0.38));
    const across = sideSign * Math.sqrt(1 - rise * rise);
    const axisX = baseLen * (-upDir[1] * across + upDir[0] * rise);
    const axisY = baseLen * (upDir[0] * across + upDir[1] * rise);
    const centerTiltRad = -sideSign * (4 * Math.PI / 180);
    const step = _WhiskerGeometry.FAN_STEP_RAD;
    const rows = [
      { startUpOffset: 0.103, outward: 0.032, angle: centerTiltRad - sideSign * step, lengthMult: 0.9, arch: 0.115 },
      { startUpOffset: 0, outward: 0, angle: centerTiltRad, lengthMult: 1, arch: 0.085 },
      { startUpOffset: -0.105, outward: 0.027, angle: centerTiltRad + sideSign * step, lengthMult: 0.81, arch: 0.045 }
    ];
    return rows.map((row) => {
      const cosA = Math.cos(row.angle);
      const sinA = Math.sin(row.angle);
      const rotX = axisX * cosA - axisY * sinA;
      const rotY = axisX * sinA + axisY * cosA;
      const sx = origin[0] + baseDx * row.outward + upDir[0] * (baseLen * row.startUpOffset);
      const sy = origin[1] + baseDy * row.outward + upDir[1] * (baseLen * row.startUpOffset);
      const ex = sx + rotX * row.lengthMult;
      const ey = sy + rotY * row.lengthMult;
      return [[sx, sy], [ex, ey], row.arch];
    });
  }
  /**
   * Computes normalized whisker strokes from [inner, outer, arch] cheek landmark pairs scaled by whiskerScale.
   * Ensures strokes remain fine, compact across the cheek/jaw, and carry initial visibleReach = 1.0.
   */
  static buildCheekFromPairs(side, pairs, upDir, nose, frameWidth, frameHeight, whiskerScale = 0.9) {
    const valid = pairs.filter(([inner, outer]) => inner && outer);
    if (valid.length < 2) return null;
    let sumX = 0;
    let sumY = 0;
    let totalSpanPx = 0;
    const strokes = [];
    const reach = whiskerScale <= 0.9 ? _WhiskerGeometry.OUTER_REACH_BASE * whiskerScale / 0.9 : _WhiskerGeometry.OUTER_REACH_BASE + (whiskerScale - 0.9) * 0.26;
    const outerRatio = _WhiskerGeometry.INNER_OFFSET_RATIO + reach;
    for (const [inner, outer, archFactor] of valid) {
      const dx = outer[0] - inner[0];
      const dy = outer[1] - inner[1];
      const spanPx = Math.hypot(dx, dy);
      if (spanPx < _WhiskerGeometry.MIN_CHEEK_SPAN_PX) continue;
      if (nose) {
        const innerDist = Math.hypot(inner[0] - nose[0], inner[1] - nose[1]);
        const outerDist = Math.hypot(outer[0] - nose[0], outer[1] - nose[1]);
        if (outerDist <= innerDist * 0.92) continue;
      }
      const sx = inner[0] + dx * _WhiskerGeometry.INNER_OFFSET_RATIO;
      const sy = inner[1] + dy * _WhiskerGeometry.INNER_OFFSET_RATIO;
      const ex = inner[0] + dx * outerRatio;
      const ey = inner[1] + dy * outerRatio;
      const strokeSpanPx = Math.hypot(ex - sx, ey - sy);
      const midX = (sx + ex) * 0.5;
      const midY = (sy + ey) * 0.5;
      const archPx = strokeSpanPx * archFactor;
      const cx = midX + upDir[0] * archPx;
      const cy = midY + upDir[1] * archPx;
      sumX += midX / frameWidth;
      sumY += midY / frameHeight;
      totalSpanPx += spanPx;
      const thickness = spanPx * _WhiskerGeometry.DEFAULT_THICKNESS_RATIO * Math.sqrt(whiskerScale / 0.9);
      strokes.push({
        start: [sx / frameWidth, sy / frameHeight],
        control: [cx / frameWidth, cy / frameHeight],
        end: [ex / frameWidth, ey / frameHeight],
        visibleReach: 1,
        widthNorm: Math.min(0.012, Math.max(65e-5, thickness / Math.max(frameWidth, frameHeight)))
      });
    }
    if (!strokes.length) return null;
    const count = strokes.length;
    const avgSpanPx = totalSpanPx / count;
    return {
      side,
      centerX: sumX / count,
      centerY: sumY / count,
      spanNorm: avgSpanPx / frameWidth,
      strokes
    };
  }
  /**
   * Builds fallback cheek whisker positions from face.box when a full 468-point mesh is unavailable.
   * Mirrors left and right whisker fans cleanly inside the lower half of the detected face box.
   */
  static buildFallbackCheeksFromBox(face, frameWidth, frameHeight, whiskerScale = 0.9) {
    const box = face?.box;
    if (!Array.isArray(box) || box.length < 4) return [];
    const [bx, by, bw, bh] = box;
    if (bw < 12 || bh < 12) return [];
    const upDir = [0, -1];
    const buildSide = (side, isLeftCheek) => {
      const sign = isLeftCheek ? 1 : -1;
      const noseX = bx + bw * 0.5;
      const origin = [noseX + sign * bw * 0.13, by + bh * 0.62];
      const outer = [noseX + sign * bw * 0.43, by + bh * 0.63];
      const pairs = _WhiskerGeometry.buildSymmetricFanPairs(origin, outer, upDir, sign);
      return _WhiskerGeometry.buildCheekFromPairs(side, pairs, upDir, [noseX, by + bh * 0.55], frameWidth, frameHeight, whiskerScale);
    };
    return [buildSide("right", false), buildSide("left", true)].filter(Boolean);
  }
  /**
   * Computes a normalized head-up direction vector from chin toward forehead for natural whisker arching.
   * Defaults to straight screen-up [0, -1] when landmarks are missing or degenerate.
   */
  static normalizeUpVector(forehead, chin) {
    if (!forehead || !chin) return [0, -1];
    const ux = forehead[0] - chin[0];
    const uy = forehead[1] - chin[1];
    const len = Math.hypot(ux, uy);
    return len > 1 ? [ux / len, uy / len] : [0, -1];
  }
  /**
   * Linearly interpolates between two [x, y] landmark points with ratio t in [0, 1].
   * Returns null cleanly if either landmark is missing.
   */
  static lerpPoint(a, b, t) {
    if (!a || !b) return a ?? b ?? null;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  /**
   * Computes a face centroid in normalized 0..1 coordinates across active cheeks for temporal frame matching.
   * Returns [0.5, 0.5] when no cheeks are stored.
   */
  getCentroid() {
    if (!this.cheeks.length) return [0.5, 0.5];
    let sx = 0;
    let sy = 0;
    for (const cheek of this.cheeks) {
      sx += cheek.centerX;
      sy += cheek.centerY;
    }
    return [sx / this.cheeks.length, sy / this.cheeks.length];
  }
  /**
   * Returns a copy of this WhiskerGeometry shifted by normalized (dx, dy) motion prediction offsets.
   * Leaves internal coordinates untouched.
   */
  shiftBy(dx, dy) {
    if (!dx && !dy) return this;
    return new _WhiskerGeometry({
      ambientLight: this.ambientLight,
      cheeks: this.cheeks.map((cheek) => ({
        ...cheek,
        centerX: cheek.centerX + dx,
        centerY: cheek.centerY + dy,
        strokes: cheek.strokes.map((stroke) => ({
          ...stroke,
          start: [stroke.start[0] + dx, stroke.start[1] + dy],
          control: [stroke.control[0] + dx, stroke.control[1] + dy],
          end: [stroke.end[0] + dx, stroke.end[1] + dy]
        }))
      }))
    });
  }
  /**
   * Converts normalized cheek strokes into pixel coordinates inside contentRect for 2D canvas drawing.
   * Scales stroke base thickness from the larger of contentRect width/height.
   */
  toRenderStrokesPixels(contentRect) {
    const scaleBase = Math.max(contentRect.width, contentRect.height);
    return this.cheeks.map((cheek) => ({
      side: cheek.side,
      light: cheek.light ?? this.ambientLight,
      strokes: cheek.strokes.map((stroke) => ({
        start: [contentRect.x + stroke.start[0] * contentRect.width, contentRect.y + stroke.start[1] * contentRect.height],
        control: [contentRect.x + stroke.control[0] * contentRect.width, contentRect.y + stroke.control[1] * contentRect.height],
        end: [contentRect.x + stroke.end[0] * contentRect.width, contentRect.y + stroke.end[1] * contentRect.height],
        visibleReach: Number.isFinite(stroke.visibleReach) ? Math.min(1, Math.max(0, stroke.visibleReach)) : 1,
        widthPx: Math.max(1.45, stroke.widthNorm * scaleBase)
      }))
    }));
  }
  /**
   * Linearly interpolates lists of WhiskerGeometry objects between prevList and nextList at factor alpha.
   * Matches corresponding faces by centroid proximity and matching cheek side names.
   */
  static interpolateList(prevList, nextList, alpha) {
    const prev = Array.isArray(prevList) ? prevList : [];
    const next = Array.isArray(nextList) ? nextList : [];
    const t = Math.min(1, Math.max(0, Number(alpha) || 0));
    if (!prev.length) return t > 0.5 ? next : [];
    if (!next.length) return t < 0.5 ? prev : [];
    const usedNext = /* @__PURE__ */ new Set();
    const result = [];
    for (const item of prev) {
      const [px, py] = item.getCentroid();
      let bestMatch = null;
      let bestDist = 0.22;
      for (const candidate of next) {
        if (usedNext.has(candidate)) continue;
        const [nx, ny] = candidate.getCentroid();
        const dist = Math.hypot(nx - px, ny - py);
        if (dist <= bestDist) {
          bestDist = dist;
          bestMatch = candidate;
        }
      }
      if (!bestMatch) {
        if (t < 0.5) result.push(item);
        continue;
      }
      usedNext.add(bestMatch);
      result.push(_WhiskerGeometry.interpolatePair(item, bestMatch, t));
    }
    for (const candidate of next) {
      if (!usedNext.has(candidate) && t >= 0.5) {
        result.push(candidate);
      }
    }
    return result;
  }
  /**
   * Blends every matching cheek stroke between two WhiskerGeometry instances at ratio t.
   * Falls back cleanly to discrete selection when cheek sides or stroke counts differ.
   */
  static interpolatePair(prev, next, t) {
    const mergedCheeks = [];
    for (const pCheek of prev.cheeks) {
      const nCheek = next.cheeks.find((candidate) => candidate.side === pCheek.side);
      if (!nCheek || pCheek.strokes.length !== nCheek.strokes.length) {
        if (t < 0.5) mergedCheeks.push(pCheek);
        continue;
      }
      mergedCheeks.push({
        side: pCheek.side,
        light: (pCheek.light ?? prev.ambientLight) * (1 - t) + (nCheek.light ?? next.ambientLight) * t,
        centerX: pCheek.centerX + (nCheek.centerX - pCheek.centerX) * t,
        centerY: pCheek.centerY + (nCheek.centerY - pCheek.centerY) * t,
        spanNorm: pCheek.spanNorm + (nCheek.spanNorm - pCheek.spanNorm) * t,
        strokes: pCheek.strokes.map((ps, idx) => {
          const ns = nCheek.strokes[idx];
          const psReach = ps.visibleReach ?? 1;
          const nsReach = ns.visibleReach ?? 1;
          return {
            start: [ps.start[0] + (ns.start[0] - ps.start[0]) * t, ps.start[1] + (ns.start[1] - ps.start[1]) * t],
            control: [ps.control[0] + (ns.control[0] - ps.control[0]) * t, ps.control[1] + (ns.control[1] - ps.control[1]) * t],
            end: [ps.end[0] + (ns.end[0] - ps.end[0]) * t, ps.end[1] + (ns.end[1] - ps.end[1]) * t],
            visibleReach: psReach + (nsReach - psReach) * t,
            widthNorm: ps.widthNorm + (ns.widthNorm - ps.widthNorm) * t
          };
        })
      });
    }
    for (const nCheek of next.cheeks) {
      if (!mergedCheeks.some((c) => c.side === nCheek.side) && t >= 0.5) {
        mergedCheeks.push(nCheek);
      }
    }
    return new _WhiskerGeometry({
      cheeks: mergedCheeks,
      ambientLight: prev.ambientLight + (next.ambientLight - prev.ambientLight) * t
    });
  }
  /**
   * Serializes this WhiskerGeometry into a plain JSON object for Chrome runtime messaging.
   * Preserves cheek groups, normalized stroke curves, and ambientLight.
   */
  toPlainObject() {
    return {
      cheeks: this.cheeks,
      ambientLight: this.ambientLight
    };
  }
  /**
   * Hydrates a WhiskerGeometry instance from a plain IPC payload, or returns null when invalid.
   * Validates cheek stroke arrays before constructing geometry.
   */
  static fromPlainObject(raw) {
    if (!raw || !Array.isArray(raw.cheeks) || raw.cheeks.length === 0) return null;
    return new _WhiskerGeometry({
      cheeks: raw.cheeks,
      ambientLight: Number(raw.ambientLight ?? 0.65)
    });
  }
};

// src/shared/WhiskerRenderer.js
var WhiskerRenderer = class _WhiskerRenderer {
  /**
   * Draws all WhiskerGeometry objects mapped inside contentRect using configured hex color and opacity.
   * Skips rendering cleanly when ctx, geometries, or opacity are empty.
   */
  static drawWhiskers(ctx, whiskerGeometries, contentRect, { whiskerColor = "#1c1917", whiskerOpacity = 0.85 } = {}) {
    if (!ctx || !Array.isArray(whiskerGeometries) || !whiskerGeometries.length) return;
    const opacity = Math.min(1, Math.max(0, Number(whiskerOpacity) || 0));
    if (opacity <= 0.01) return;
    const rgb = _WhiskerRenderer.parseHexRgb(whiskerColor);
    ctx.save();
    ctx.globalAlpha *= opacity;
    for (const geometry of whiskerGeometries) {
      const cheeks = geometry.toRenderStrokesPixels(contentRect);
      for (const cheek of cheeks) {
        const litRgb = _WhiskerRenderer.computeLitRgb(rgb, cheek.light);
        for (const stroke of cheek.strokes) {
          _WhiskerRenderer.drawTaperedWhiskerStroke(ctx, stroke, litRgb);
        }
      }
    }
    ctx.restore();
  }
  /**
   * Draws one sleek dual-pass eyeliner brushstroke clipped smoothly at hair boundaries via De Casteljau split.
   * Pairs a soft contact shadow with a fine tapered pigment core so lines sit naturally in the skin.
   */
  static drawTaperedWhiskerStroke(ctx, stroke, litRgb) {
    const reach = Number.isFinite(stroke.visibleReach) ? Math.min(1, Math.max(0, stroke.visibleReach)) : 1;
    if (reach < 0.12) return;
    const [sx, sy] = stroke.start;
    const [cx, cy, ex, ey] = _WhiskerRenderer.trimQuadraticCurve(stroke.start, stroke.control, stroke.end, reach);
    const dx = ex - sx;
    const dy = ey - sy;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const nx = -dy / len;
    const ny = dx / len;
    const [r, g, b] = litRgb;
    const width = Math.min(stroke.widthPx, len * 0.12);
    const lift = Math.min(1.8, width * 0.55);
    _WhiskerRenderer.fillTaperedRibbon(ctx, {
      sx,
      sy,
      cx,
      cy: cy + lift,
      ex,
      ey: ey + lift,
      nx,
      ny,
      halfRoot: width * 0.52,
      halfBody: width * 0.68,
      halfTip: 0,
      stops: [
        [0, "rgba(32, 18, 12, 0.06)"],
        [0.12, "rgba(32, 18, 12, 0.26)"],
        [0.65, "rgba(32, 18, 12, 0.12)"],
        [1, "rgba(32, 18, 12, 0)"]
      ]
    });
    _WhiskerRenderer.fillTaperedRibbon(ctx, {
      sx,
      sy,
      cx,
      cy,
      ex,
      ey,
      nx,
      ny,
      halfRoot: width * 0.38,
      halfBody: width * 0.55,
      halfTip: 0,
      stops: [
        [0, `rgba(${r}, ${g}, ${b}, 0.40)`],
        [0.09, `rgba(${r}, ${g}, ${b}, 0.96)`],
        [0.68, `rgba(${r}, ${g}, ${b}, 0.78)`],
        [1, `rgba(${r}, ${g}, ${b}, 0)`]
      ]
    });
  }
  /**
   * Fills a single tapered Bezier ribbon along (sx, sy)->(cx, cy)->(ex, ey) with linear gradient transparency.
   * Shared helper avoiding duplicated path and gradient setup between contact shadow and core pigment passes.
   */
  static fillTaperedRibbon(ctx, { sx, sy, cx, cy, ex, ey, nx, ny, halfRoot, halfBody, halfTip, stops }) {
    const grad = ctx.createLinearGradient(sx, sy, ex, ey);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx + nx * halfRoot, sy + ny * halfRoot);
    ctx.quadraticCurveTo(
      cx + nx * halfBody,
      cy + ny * halfBody,
      ex + nx * halfTip,
      ey + ny * halfTip
    );
    ctx.lineTo(ex - nx * halfTip, ey - ny * halfTip);
    ctx.quadraticCurveTo(
      cx - nx * halfBody,
      cy - ny * halfBody,
      sx - nx * halfRoot,
      sy - ny * halfRoot
    );
    ctx.closePath();
    ctx.fill();
  }
  /**
   * Splits a quadratic Bezier [start, control, end] at parameter t in (0, 1] using De Casteljau's algorithm.
   * Returns trimmed [newControlX, newControlY, newEndX, newEndY] while preserving original curvature.
   */
  static trimQuadraticCurve(start, control, end, reach) {
    if (reach >= 0.999) {
      return [control[0], control[1], end[0], end[1]];
    }
    const q0x = start[0] + (control[0] - start[0]) * reach;
    const q0y = start[1] + (control[1] - start[1]) * reach;
    const q1x = control[0] + (end[0] - control[0]) * reach;
    const q1y = control[1] + (end[1] - control[1]) * reach;
    const ex = q0x + (q1x - q0x) * reach;
    const ey = q0y + (q1y - q0y) * reach;
    return [q0x, q0y, ex, ey];
  }
  /**
   * Adapts whisker RGB intensity gently to ambient scene illumination.
   * Keeps painted tones balanced between bright studio scenes and dimly lit rooms.
   */
  static computeLitRgb([r, g, b], ambientLight = 0.65) {
    const scale = 0.55 + Math.min(1, Math.max(0.15, ambientLight)) * 0.62;
    const clampByte = (val) => Math.min(255, Math.max(0, Math.round(val)));
    return [clampByte(r * scale), clampByte(g * scale), clampByte(b * scale)];
  }
  /**
   * Parses a 6-digit hex color string into an [r, g, b] integer tuple with charcoal fallback.
   * Ignores invalid color strings safely.
   */
  static parseHexRgb(hexColor) {
    const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hexColor ?? ""));
    if (!match) return [28, 25, 23];
    return [
      Number.parseInt(match[1], 16),
      Number.parseInt(match[2], 16),
      Number.parseInt(match[3], 16)
    ];
  }
};

// src/shared/IrisMaskGeometry.js
var IrisMaskGeometry = class _IrisMaskGeometry {
  static DEFAULT_GLINT = Object.freeze({ x: -0.29, y: -0.32, strength: 0.2 });
  static blendGlint(a, b, t) {
    const from = a ?? _IrisMaskGeometry.DEFAULT_GLINT;
    const to = b ?? _IrisMaskGeometry.DEFAULT_GLINT;
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      strength: from.strength + (to.strength - from.strength) * t
    };
  }
  static MIN_RADIUS_RATIO = 2e-3;
  static DEFAULT_IRIS_SCALE = 1.08;
  static MIN_EYE_OPENNESS = 0.11;
  static DEFAULT_EYELID_MARGIN = 0;
  /**
   * Creates an IrisMaskGeometry value object with normalized geometry, lighting, sclera tone, and eyelid polygon.
   * Stores resolution-independent coordinates so overlays remain aligned across DOM resizing.
   */
  constructor({ cx, cy, rx, ry, rotationRad = 0, ambientLight = 0.65, scleraRgb = [228, 224, 220], glint, side = null, eyePatch = null, eyelidPolygon = [] }) {
    this.side = side;
    this.eyePatch = eyePatch?.length === 45 ? eyePatch : null;
    this.cx = cx;
    this.cy = cy;
    this.rx = rx;
    this.ry = ry;
    this.rotationRad = Number.isFinite(rotationRad) ? rotationRad : 0;
    this.ambientLight = Number.isFinite(ambientLight) ? Math.min(1, Math.max(0.15, ambientLight)) : 0.65;
    this.scleraRgb = Array.isArray(scleraRgb) && scleraRgb.length === 3 ? scleraRgb.map((v) => Math.min(255, Math.max(0, Math.round(Number(v) || 0)))) : [228, 224, 220];
    this.glint = Number.isFinite(glint?.x) && Number.isFinite(glint?.y) && Math.hypot(glint.x, glint.y) <= 0.8 && Number.isFinite(glint.strength) && glint.strength >= 0 && glint.strength <= 1 ? glint : _IrisMaskGeometry.DEFAULT_GLINT;
    this.eyelidPolygon = eyelidPolygon;
  }
  /**
   * Extracts left and right IrisMaskGeometry instances from a Human FaceResult annotation set.
   * Keeps iris roundness independent of eyelid closedness while handling head tilt and yaw perspective.
   */
  static fromFaceResult(face, frameWidth, frameHeight, {
    irisScale = _IrisMaskGeometry.DEFAULT_IRIS_SCALE,
    irisRoundness = 1,
    clipToEyelids = true,
    eyelidMargin = _IrisMaskGeometry.DEFAULT_EYELID_MARGIN
  } = {}) {
    if (!face?.annotations || !frameWidth || !frameHeight) return [];
    const { annotations } = face;
    const rawSpecs = [
      {
        iris: annotations.leftEyeIris,
        upper: annotations.leftEyeUpper0,
        lower: annotations.leftEyeLower0,
        pose: _IrisMaskGeometry.computeEyePose(annotations.leftEyeUpper0, annotations.leftEyeLower0)
      },
      {
        iris: annotations.rightEyeIris,
        upper: annotations.rightEyeUpper0,
        lower: annotations.rightEyeLower0,
        pose: _IrisMaskGeometry.computeEyePose(annotations.rightEyeUpper0, annotations.rightEyeLower0)
      }
    ];
    const yawRad = Math.abs(face?.rotation?.angle?.yaw ?? 0);
    const leftW = rawSpecs[0].pose?.eyeW ?? 0;
    const rightW = rawSpecs[1].pose?.eyeW ?? 0;
    const blinkLeft = Number(face?.eyeBlink?.left ?? 0);
    const blinkRight = Number(face?.eyeBlink?.right ?? 0);
    return rawSpecs.map((spec, idx) => {
      const blinkScore = idx === 0 ? blinkLeft : blinkRight;
      if (blinkScore >= 0.62) return null;
      const otherW = idx === 0 ? rightW : leftW;
      const minFarWidthRatio = yawRad >= 0.85 ? 0.62 : 0.5;
      if (yawRad >= 0.68 && spec.pose && otherW > 0 && spec.pose.eyeW < otherW * minFarWidthRatio) {
        return null;
      }
      const widthRatioScale = otherW > 0 && spec.pose ? Math.min(1, spec.pose.eyeW / otherW) : 1;
      const yawScale = Math.max(0.46, Math.cos(yawRad * 0.85) * (0.72 + 0.28 * Math.max(0.5, widthRatioScale)));
      const mask = _IrisMaskGeometry.fromEyeAnnotations(
        spec.iris,
        spec.upper,
        spec.lower,
        frameWidth,
        frameHeight,
        { irisScale, irisRoundness, clipToEyelids, eyelidMargin, yawScale, precomputedPose: spec.pose }
      );
      if (mask) {
        mask.side = idx === 0 ? "left" : "right";
        const a = face.mesh?.[33], b = face.mesh?.[263];
        if (a && b && Math.hypot(b[1] - a[1], b[0] - a[0]) > 4) {
          const roll = Math.atan2(b[1] - a[1], b[0] - a[0]);
          const local = _IrisMaskGeometry.normalizeEllipseAngle(mask.rotationRad - roll);
          mask.rotationRad = roll + 0.68 * local;
        }
      }
      return mask;
    }).filter(Boolean);
  }
  /**
   * Builds one oriented IrisMaskGeometry where circle radius follows general iris roundness independent of eye closedness.
   * Uses the eyelid polygon solely to clip behind upper and lower eyelids according to eyelidMargin.
   */
  static fromEyeAnnotations(irisPoints, upperLidPoints, lowerLidPoints, frameWidth, frameHeight, {
    irisScale = _IrisMaskGeometry.DEFAULT_IRIS_SCALE,
    irisRoundness = 1,
    clipToEyelids = true,
    eyelidMargin = _IrisMaskGeometry.DEFAULT_EYELID_MARGIN,
    yawScale = 1,
    precomputedPose = null
  } = {}) {
    if (!Array.isArray(irisPoints) || irisPoints.length < 5) return null;
    const [center, left, top, right, bottom] = irisPoints;
    if (!center || !left || !top || !right || !bottom) return null;
    const pose = precomputedPose ?? _IrisMaskGeometry.computeEyePose(upperLidPoints, lowerLidPoints);
    if (pose && pose.opennessRatio < _IrisMaskGeometry.MIN_EYE_OPENNESS) {
      return null;
    }
    const rawRadiusX = Math.hypot(right[0] - left[0], right[1] - left[1]) * 0.5 * irisScale;
    const rawRadiusY = Math.hypot(bottom[0] - top[0], bottom[1] - top[1]) * 0.5 * irisScale;
    const baseCircleR = Math.max(rawRadiusX, rawRadiusY);
    const roundFactor = Math.min(1, Math.max(0.5, Number(irisRoundness) || 1));
    let radiusUPx = baseCircleR * (roundFactor + (1 - roundFactor) * 0.85);
    let radiusVPx = baseCircleR;
    let centerX = center[0];
    let centerY = center[1];
    let rotationRad = pose?.rotationRad ?? 0;
    if (pose) {
      const clampedCenter = _IrisMaskGeometry.clampCenterInEyeSpace(center, pose);
      centerX = clampedCenter[0];
      centerY = clampedCenter[1];
      const maxSensibleR = pose.eyeW * 0.42 * irisScale;
      const minSensibleR = pose.eyeW * 0.14 * irisScale;
      const clampedCircleR = Math.min(maxSensibleR, Math.max(minSensibleR, baseCircleR));
      radiusVPx = clampedCircleR * roundFactor + Math.min(maxSensibleR, Math.max(minSensibleR, rawRadiusY)) * (1 - roundFactor);
      const naturalRoundU = clampedCircleR * yawScale;
      const ovalTargetU = Math.min(radiusVPx, Math.max(rawRadiusX, radiusVPx * yawScale));
      radiusUPx = naturalRoundU * roundFactor + ovalTargetU * (1 - roundFactor);
    }
    const eyelidPolygon = clipToEyelids ? _IrisMaskGeometry.buildEyelidPolygon(
      upperLidPoints,
      lowerLidPoints,
      frameWidth,
      frameHeight,
      eyelidMargin,
      rotationRad
    ) : [];
    const rx = Math.max(_IrisMaskGeometry.MIN_RADIUS_RATIO, radiusUPx / frameWidth);
    const ry = Math.max(_IrisMaskGeometry.MIN_RADIUS_RATIO, radiusVPx / frameHeight);
    const cx = centerX / frameWidth;
    const cy = centerY / frameHeight;
    if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(rx) || !Number.isFinite(ry)) return null;
    return new _IrisMaskGeometry({ cx, cy, rx, ry, rotationRad, eyelidPolygon });
  }
  /**
   * Projects eyelid contours onto the eye corner axis to extract roll angle, oriented size, and openness ratio.
   * Returns null when fewer than 3 valid upper and 3 valid lower eyelid points are provided.
   */
  static computeEyePose(upperLidPoints, lowerLidPoints) {
    if (!Array.isArray(upperLidPoints) || !Array.isArray(lowerLidPoints)) return null;
    const upper = upperLidPoints.filter((pt) => Array.isArray(pt) && pt.length >= 2);
    const lower = lowerLidPoints.filter((pt) => Array.isArray(pt) && pt.length >= 2);
    if (upper.length < 3 || lower.length < 3) return null;
    const cornerA = lower[0];
    const cornerB = lower[lower.length - 1];
    let axisX = cornerB[0] - cornerA[0];
    let axisY = cornerB[1] - cornerA[1];
    if (axisX < 0) {
      axisX = -axisX;
      axisY = -axisY;
    }
    const eyeW = Math.max(2, Math.hypot(axisX, axisY));
    const rotationRad = _IrisMaskGeometry.normalizeEllipseAngle(Math.atan2(axisY, axisX));
    const cos = Math.cos(rotationRad);
    const sin = Math.sin(rotationRad);
    const midX = (cornerA[0] + cornerB[0]) * 0.5;
    const midY = (cornerA[1] + cornerB[1]) * 0.5;
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const [px, py] of [...upper, ...lower]) {
      const dx = px - midX;
      const dy = py - midY;
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const orientedW = Math.max(2, maxU - minU);
    const eyeH = Math.max(0.5, maxV - minV);
    return {
      rotationRad,
      cos,
      sin,
      midX,
      midY,
      eyeW: Math.max(eyeW, orientedW),
      eyeH,
      opennessRatio: eyeH / Math.max(eyeW, orientedW),
      minU,
      maxU,
      minV,
      maxV
    };
  }
  /**
   * Clamps noisy iris center landmarks strictly inside the oriented eyelid bounds in rotated eye space.
   * Preserves exact alignment inside tilted eyes without drifting over inner/outer corners.
   */
  static clampCenterInEyeSpace(center, pose) {
    const dx = center[0] - pose.midX;
    const dy = center[1] - pose.midY;
    const rawU = dx * pose.cos + dy * pose.sin;
    const rawV = -dx * pose.sin + dy * pose.cos;
    const padU = pose.eyeW * 0.12;
    const u = Math.min(pose.maxU - padU, Math.max(pose.minU + padU, rawU));
    const v = Math.min(pose.maxV, Math.max(pose.minV, rawV));
    return [
      pose.midX + u * pose.cos - v * pose.sin,
      pose.midY + u * pose.sin + v * pose.cos
    ];
  }
  /**
   * Normalizes an ellipse roll angle into [-PI/2, PI/2] where pi-periodic ellipses match identically.
   * Keeps corneal catchlights oriented cleanly relative to an upright viewer perspective.
   */
  static normalizeEllipseAngle(angleRad) {
    if (!Number.isFinite(angleRad)) return 0;
    const period = Math.PI;
    return ((angleRad + period * 0.5) % period + period) % period - period * 0.5;
  }
  /**
   * Interpolates directed roll across the shortest arc without flipping the lens artwork.
   * Prevents spurious spin flips when head tilt approaches vertical orientations.
   */
  static lerpAngleRad(fromRad, toRad, t) {
    const delta = toRad - fromRad;
    return fromRad + Math.atan2(Math.sin(delta), Math.cos(delta)) * t;
  }
  /**
   * Combines upper and lower eyelid contours into a closed normalized polygon padded perpendicular to rotationRad.
   * Respects adaptive blink openings so wide-open eyes avoid flat tops while squinting eyes clip snugly.
   */
  static buildEyelidPolygon(upperLidPoints, lowerLidPoints, frameWidth, frameHeight, verticalPadRatio = 0, rotationRad = 0) {
    if (!Array.isArray(upperLidPoints) || !Array.isArray(lowerLidPoints)) return [];
    if (upperLidPoints.length < 3 || lowerLidPoints.length < 3) return [];
    const upper = upperLidPoints.filter((pt) => Array.isArray(pt) && pt.length >= 2);
    const lower = lowerLidPoints.filter((pt) => Array.isArray(pt) && pt.length >= 2);
    if (upper.length < 3 || lower.length < 3) return [];
    let paddedUpper = upper;
    let paddedLower = lower;
    if (verticalPadRatio !== 0) {
      const cos = Math.cos(rotationRad);
      const sin = Math.sin(rotationRad);
      const vUpper = upper.map(([x, y]) => -x * sin + y * cos);
      const vLower = lower.map(([x, y]) => -x * sin + y * cos);
      const allV = [...vUpper, ...vLower];
      const padPx = (Math.max(...allV) - Math.min(...allV)) * verticalPadRatio;
      const upperAvg = vUpper.reduce((sum, v) => sum + v, 0) / vUpper.length;
      const lowerAvg = vLower.reduce((sum, v) => sum + v, 0) / vLower.length;
      const upperSign = upperAvg <= lowerAvg ? -1 : 1;
      const normalX = -sin;
      const normalY = cos;
      paddedUpper = upper.map(([x, y]) => [x + normalX * padPx * upperSign, y + normalY * padPx * upperSign]);
      paddedLower = lower.map(([x, y]) => [x - normalX * padPx * upperSign, y - normalY * padPx * upperSign]);
    }
    return [...paddedUpper, ...[...paddedLower].reverse()].map(([x, y]) => [x / frameWidth, y / frameHeight]);
  }
  /**
   * Rehydrates a serialized plain mask object back into an IrisMaskGeometry instance.
   * Validates coordinate fields received across extension IPC boundaries.
   */
  static fromPlainObject(raw) {
    if (!raw || typeof raw !== "object") return null;
    return new _IrisMaskGeometry(raw);
  }
  /**
   * Converts normalized coordinates into concrete pixel coordinates inside a rendered media rectangle.
   * Uses the target media's content rect so object-fit scaling maps cleanly to the viewport canvas.
   */
  toRenderRectPixels(contentRect) {
    const { x, y, width, height } = contentRect;
    return {
      cx: x + this.cx * width,
      cy: y + this.cy * height,
      rx: Math.max(1.5, this.rx * width),
      ry: Math.max(1.5, this.ry * height),
      rotationRad: this.rotationRad,
      ambientLight: this.ambientLight,
      scleraRgb: this.scleraRgb,
      glint: this.glint,
      clipPolygon: this.eyelidPolygon.map(([nx, ny]) => [x + nx * width, y + ny * height])
    };
  }
  /**
   * Serializes this geometry into a plain object for JSON-safe runtime messaging.
   * Reads internal properties without mutating state.
   */
  toPlainObject() {
    return {
      side: this.side,
      eyePatch: this.eyePatch,
      cx: this.cx,
      cy: this.cy,
      rx: this.rx,
      ry: this.ry,
      rotationRad: this.rotationRad,
      ambientLight: this.ambientLight,
      scleraRgb: this.scleraRgb,
      glint: this.glint,
      eyelidPolygon: this.eyelidPolygon
    };
  }
};

// src/shared/IrisEyeRenderer.js
var IrisEyeRenderer = class _IrisEyeRenderer {
  static scratchCanvas = null;
  static scratchContext = null;
  /**
   * Draws all normalized iris masks onto a 2D canvas context mapped inside contentRect.
   * Supports black, sclera, and black-heart eye-contact styles with feathered lash and corner transitions.
   */
  static drawIrisMasks(ctx, masks, contentRect, options = 1) {
    if (!ctx || !Array.isArray(masks) || !masks.length) return;
    const config = typeof options === "number" ? { maskOpacity: options, borderFade: 0.35, irisStyle: "black", irisHeartColor: "#ff4d8d" } : {
      maskOpacity: options?.maskOpacity ?? 1,
      borderFade: options?.borderFade ?? 0.35,
      irisStyle: options?.irisStyle ?? "black",
      irisHeartColor: options?.irisHeartColor ?? "#ff4d8d"
    };
    const canCompositeFeather = typeof document !== "undefined" && typeof ctx.drawImage === "function";
    ctx.save();
    ctx.globalAlpha = config.maskOpacity;
    for (const mask of masks) {
      const mapped = mask.toRenderRectPixels(contentRect);
      if (mapped.rx <= 0 || mapped.ry <= 0) continue;
      if (canCompositeFeather && mapped.clipPolygon.length >= 3) {
        _IrisEyeRenderer.drawFeatheredClippedIris(ctx, mapped, config);
      } else {
        _IrisEyeRenderer.drawDirectClippedIris(ctx, mapped, config);
      }
    }
    ctx.restore();
  }
  /**
   * Draws one iris directly on the target canvas with standard clip path fallback.
   * Used outside browser DOM contexts or when an iris has no eyelid polygon.
   */
  static drawDirectClippedIris(ctx, mapped, config) {
    ctx.save();
    if (mapped.clipPolygon.length >= 3) {
      _IrisEyeRenderer.traceSmoothClosedPolygon(ctx, mapped.clipPolygon);
      ctx.clip();
    }
    _IrisEyeRenderer.drawSingleContactIris(
      ctx,
      mapped.cx,
      mapped.cy,
      mapped.rx,
      mapped.ry,
      mapped.rotationRad,
      config.borderFade,
      mapped.ambientLight,
      config.irisStyle,
      config.irisHeartColor,
      mapped.scleraRgb,
      mapped.glint,
      _IrisEyeRenderer.upperLidHeight(mapped)
    );
    ctx.restore();
  }
  /**
   * Composites one iris onto a tiny HiDPI scratch canvas and masks it with a blurred eyelid polygon.
   * Prevents razor-sharp cut lines at eyelashes, half-closed slits, and inner/outer eye corners.
   */
  static drawFeatheredClippedIris(ctx, mapped, config) {
    const fadeRatio = Math.min(0.85, Math.max(0, Number(config.borderFade) || 0));
    const outerR = Math.max(mapped.rx, mapped.ry);
    const drawR = outerR * (1 + fadeRatio * 0.28);
    const featherPx = config.irisStyle === "sclera" ? Math.min(1.25, outerR * (0.018 + fadeRatio * 0.035)) : Math.max(0.7, outerR * (0.06 + fadeRatio * 0.075));
    const pad = Math.ceil(drawR * 1.15 + featherPx * 2 + 2);
    const boxX = Math.floor(mapped.cx - pad);
    const boxY = Math.floor(mapped.cy - pad);
    const boxW = Math.max(4, pad * 2);
    const boxH = Math.max(4, pad * 2);
    const transform = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
    const dpr = transform ? Math.min(2, Math.max(1, Math.hypot(transform.a, transform.b))) : 1;
    const backingW = Math.ceil(boxW * dpr);
    const backingH = Math.ceil(boxH * dpr);
    const scratch = _IrisEyeRenderer.ensureScratchCanvas(backingW, backingH);
    if (!scratch) {
      _IrisEyeRenderer.drawDirectClippedIris(ctx, mapped, config);
      return;
    }
    const { canvas: scratchCanvas, context: sCtx } = scratch;
    sCtx.save();
    sCtx.setTransform(1, 0, 0, 1, 0, 0);
    sCtx.clearRect(0, 0, backingW, backingH);
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    _IrisEyeRenderer.drawSingleContactIris(
      sCtx,
      mapped.cx - boxX,
      mapped.cy - boxY,
      mapped.rx,
      mapped.ry,
      mapped.rotationRad,
      config.borderFade,
      mapped.ambientLight,
      config.irisStyle,
      config.irisHeartColor,
      mapped.scleraRgb,
      mapped.glint,
      _IrisEyeRenderer.upperLidHeight(mapped)
    );
    const localClip = mapped.clipPolygon.map(([px, py]) => [px - boxX, py - boxY]);
    sCtx.save();
    sCtx.globalCompositeOperation = "destination-in";
    if ("filter" in sCtx) {
      sCtx.filter = `blur(${(featherPx * dpr).toFixed(2)}px)`;
    }
    sCtx.fillStyle = "#ffffff";
    _IrisEyeRenderer.traceSmoothClosedPolygon(sCtx, localClip);
    sCtx.fill();
    sCtx.restore();
    sCtx.restore();
    ctx.drawImage(scratchCanvas, 0, 0, backingW, backingH, boxX, boxY, boxW, boxH);
  }
  /**
   * Lazily allocates or expands the shared per-eye scratch canvas to at least minW x minH pixels.
   * Reuses one scratch surface across frames to avoid 60 FPS DOM and texture allocations.
   */
  static ensureScratchCanvas(minW, minH) {
    if (typeof document === "undefined") return null;
    if (!_IrisEyeRenderer.scratchCanvas) {
      _IrisEyeRenderer.scratchCanvas = document.createElement("canvas");
      _IrisEyeRenderer.scratchContext = _IrisEyeRenderer.scratchCanvas.getContext("2d");
    }
    const canvas = _IrisEyeRenderer.scratchCanvas;
    const context = _IrisEyeRenderer.scratchContext;
    if (!context) return null;
    if (canvas.width < minW) canvas.width = minW;
    if (canvas.height < minH) canvas.height = minH;
    return { canvas, context };
  }
  /**
   * Traces a smooth closed quadratic Bezier curve through polygon vertices so eyelid contours have no harsh corners.
   * Falls back to straight line segments when fewer than 4 vertices are supplied.
   */
  static traceSmoothClosedPolygon(ctx, points) {
    ctx.beginPath();
    if (points.length < 4) {
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.closePath();
      return;
    }
    const last = points[points.length - 1];
    const startMidX = (last[0] + points[0][0]) * 0.5;
    const startMidY = (last[1] + points[0][1]) * 0.5;
    ctx.moveTo(startMidX, startMidY);
    for (let i = 0; i < points.length; i++) {
      const curr = points[i];
      const next = points[(i + 1) % points.length];
      const midX = (curr[0] + next[0]) * 0.5;
      const midY = (curr[1] + next[1]) * 0.5;
      ctx.quadraticCurveTo(curr[0], curr[1], midX, midY);
    }
    ctx.closePath();
  }
  /**
   * Paints one oriented contact lens in the configured style ('black', 'sclera', or 'black-heart').
   * Preserves full 1x iris diameter, applies outward border fade, upper-lid shadow, and wet corneal highlights.
   */
  static drawSingleContactIris(ctx, cx, cy, rx, ry, rotationRad = 0, borderFade = 0.35, ambientLight = 0.65, irisStyle = "black", irisHeartColor = "#ff4d8d", scleraRgb = [228, 224, 220], glint = IrisMaskGeometry.DEFAULT_GLINT, lidHeight = -1) {
    const outerR = Math.max(rx, ry);
    if (outerR <= 0) return;
    const fadeRatio = Math.min(0.85, Math.max(0, Number(borderFade) || 0));
    const drawR = fadeRatio <= 0.02 ? outerR : outerR * (1 + fadeRatio * 0.28);
    const light = Math.min(1, Math.max(0.15, Number(ambientLight) || 0.65));
    ctx.save();
    ctx.translate(cx, cy);
    if (rotationRad) {
      ctx.rotate(rotationRad);
    }
    ctx.scale(rx / outerR, ry / outerR);
    if (irisStyle === "sclera") {
      _IrisEyeRenderer.drawScleraLensBase(ctx, drawR, outerR, fadeRatio, scleraRgb, light);
    } else {
      const lighting = _IrisEyeRenderer.darkLensLighting(light, scleraRgb);
      _IrisEyeRenderer.drawDarkLensBase(ctx, drawR, outerR, fadeRatio, light, lighting);
      if (outerR > 9 && typeof document !== "undefined" && typeof ctx.drawImage === "function") {
        _IrisEyeRenderer.drawFibers(ctx, outerR, light);
      }
      if (irisStyle === "black-heart" && outerR >= 3.2) {
        _IrisEyeRenderer.drawHeartOverlay(ctx, outerR, irisHeartColor, light, lighting);
      }
    }
    if (outerR >= 3) {
      _IrisEyeRenderer.drawUpperLidShadow(ctx, drawR, light, irisStyle === "sclera" ? 0.085 : 0.4, lidHeight);
    }
    if (outerR >= 3.5) {
      _IrisEyeRenderer.drawCornealHighlights(ctx, outerR, light, glint);
    }
    ctx.restore();
  }
  // The pupil itself darkens the local average. Include the exposed eye
  // white and ease into the charcoal range only under stronger illumination.
  static darkLensLighting(light, rgb = [228, 224, 220]) {
    const peak = Math.max(...rgb, 1);
    const exposure = light * 0.6 + peak / 255 * 0.4;
    const t = Math.max(0, Math.min(1, (exposure - 0.54) / 0.4));
    const bright = t * t * (3 - 2 * t);
    const tint = rgb.map((channel) => 1 - 0.48 * (peak - channel) / peak);
    return { bright, tint };
  }
  static drawDarkLensBase(ctx, drawR, outerR, fadeRatio, light, { bright, tint }) {
    const tone = (level) => tint.map((gain) => Math.round(level * gain)).join(", ");
    const lift = light * 8 + bright * 23;
    const pupilColor = `rgb(${tone(1 + lift)})`;
    const body = 11 + light * 28 + bright * 15;
    const rim = tone(4 + lift);
    const ring = outerR / drawR;
    const pupil = 0.49 - 0.17 * light;
    const irisGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, drawR);
    irisGradient.addColorStop(0, pupilColor);
    irisGradient.addColorStop(pupil * ring, pupilColor);
    irisGradient.addColorStop((pupil + 0.09) * ring, `rgb(${tone(body - 2)})`);
    irisGradient.addColorStop(0.74 * ring, `rgb(${tone(body + 1)})`);
    irisGradient.addColorStop(ring, `rgb(${rim})`);
    if (fadeRatio > 0.02) {
      irisGradient.addColorStop(1, `rgba(${rim}, 0)`);
    }
    ctx.fillStyle = irisGradient;
    ctx.beginPath();
    ctx.arc(0, 0, drawR, 0, Math.PI * 2);
    ctx.fill();
  }
  // Keep the fine radial detail fixed to the iris. Build it once, never randomize per frame.
  static drawFibers(ctx, radius, light) {
    if (!this.fibers) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 192;
      const pen = canvas.getContext("2d");
      if (!pen) return;
      pen.translate(96, 96);
      for (let i = 0; i < 204; i++) {
        pen.rotate(Math.PI * 2 / 204);
        pen.strokeStyle = i % 3 ? "rgba(0,0,0,0.44)" : "rgba(180,168,146,0.14)";
        pen.lineWidth = 0.9 + 0.55 * Math.cos(i * 7.3);
        pen.beginPath();
        pen.moveTo(46 + 7 * Math.sin(i * 3.8), 0);
        pen.quadraticCurveTo(62, 4 * Math.sin(i * 2.4), 80 + 6 * Math.cos(i * 4.1), 0);
        pen.stroke();
      }
      this.fibers = canvas;
    }
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (radius - 9) / 10) * (0.4 + light * 0.55);
    ctx.drawImage(this.fibers, -radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }
  // Intersect the actual eyelid contour with the iris vertical axis after undoing roll.
  static upperLidHeight({ cx, cy, ry, rotationRad, clipPolygon }) {
    if (clipPolygon.length < 3) return -1;
    const c = Math.cos(rotationRad);
    const s = Math.sin(rotationRad);
    let top = Infinity;
    let u, v;
    for (let i = 0; i <= clipPolygon.length; i++) {
      const [x, y] = clipPolygon[i % clipPolygon.length];
      const nextU = (x - cx) * c + (y - cy) * s;
      const nextV = (y - cy) * c - (x - cx) * s;
      if (i && u < 0 !== nextU < 0) {
        top = Math.min(top, v + (nextV - v) * u / (u - nextU));
      }
      u = nextU;
      v = nextV;
    }
    return Number.isFinite(top) ? Math.min(0.8, Math.max(-1, top / ry)) : -1;
  }
  /**
   * Paints a blank sclera-white lens tinted to match the eye's sampled surrounding sclera RGB color.
   * Blends smoothly outward into surrounding sclera pixels using borderFade.
   */
  static drawScleraLensBase(ctx, drawR, outerR, fadeRatio, scleraRgb, light = 0.65) {
    const [r = 228, g = 224, b = 220] = Array.isArray(scleraRgb) ? scleraRgb : [228, 224, 220];
    const peak = Math.max(r, g, b);
    const exposure = Math.min(1, light / 0.55);
    const level = Math.min(252, 92 + peak * 0.48 + 52 * exposure);
    const tint = Math.min(1.12, level * 0.82 / Math.max(peak, 1));
    const white = [r, g, b].map((channel) => Math.round(level - (peak - channel) * tint));
    const center = white.map((channel) => Math.min(255, channel + 5)).join(", ");
    const rim = white.map((channel) => channel - 10).join(", ");
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, drawR);
    grad.addColorStop(0, `rgb(${center})`);
    grad.addColorStop(0.65 * outerR / drawR, `rgb(${white.join(", ")})`);
    grad.addColorStop(outerR / drawR, `rgb(${rim})`);
    if (fadeRatio > 0.02) grad.addColorStop(1, `rgba(${rim}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, drawR, 0, Math.PI * 2);
    ctx.fill();
  }
  /**
   * Draws a soft-edged colored heart symbol centered inside a dark contact lens.
   * Scales proportionally to iris radius and tempers opacity subtly in dim rooms so it looks natural under gloss.
   */
  static drawHeartOverlay(ctx, outerR, hexColor, ambientLight, { bright, tint }) {
    const s = outerR * 0.52;
    const alpha = Math.min(0.95, 0.72 + ambientLight * 0.25);
    ctx.save();
    ctx.translate(0, s * 0.06);
    ctx.globalAlpha *= alpha;
    const color = /^#[0-9a-f]{6}$/i.test(hexColor) ? hexColor : "#ff4d8d";
    const channels = tint.map((gain, i) => {
      const value = parseInt(color.slice(1 + 2 * i, 3 + 2 * i), 16);
      return Math.round((value + (255 - value) * bright * 0.13) * gain);
    });
    ctx.fillStyle = `rgb(${channels.join(", ")})`;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.78);
    ctx.bezierCurveTo(-s * 1.15, s * 0.05, -s * 0.95, -s * 0.88, 0, -s * 0.26);
    ctx.bezierCurveTo(s * 0.95, -s * 0.88, s * 1.15, s * 0.05, 0, s * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  /**
   * Shades the top portion of the contact lens with a soft upper-eyelid ambient shadow gradient.
   * Mimics real upper eyelash occlusion so the top edge integrates naturally into the eye socket.
   */
  static drawUpperLidShadow(ctx, outerR, ambientLight, baseAlpha = 0.34, lidHeight = -1) {
    const shadowAlpha = (baseAlpha + 0.16 * (1 - ambientLight)).toFixed(2);
    const lidShadow = ctx.createLinearGradient(0, outerR * lidHeight, 0, outerR * (lidHeight + 0.64));
    lidShadow.addColorStop(0, `rgba(2, 2, 5, ${shadowAlpha})`);
    lidShadow.addColorStop(1, "rgba(2, 2, 5, 0)");
    ctx.fillStyle = lidShadow;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();
  }
  /**
   * Adds subtle wet corneal reflections over the dark contact lens scaled to scene ambient light.
   * Softens glint intensity in dimly lit rooms while keeping crisp highlights in bright lighting.
   */
  static drawCornealHighlights(ctx, outerR, ambientLight, glint) {
    const intensity = (0.29 + glint.strength * 0.68) * (0.68 + ambientLight * 0.36);
    const gx = outerR * glint.x;
    const gy = outerR * glint.y;
    const gr = Math.max(1.25, outerR * 0.23);
    const primary = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    primary.addColorStop(0, `rgba(255, 255, 255, ${intensity})`);
    primary.addColorStop(0.24, `rgba(250, 252, 255, ${intensity * 0.87})`);
    primary.addColorStop(0.46, `rgba(224, 235, 248, ${intensity * 0.26})`);
    primary.addColorStop(1, "rgba(224, 235, 248, 0)");
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
    const bx = -gx * 0.55;
    const by = outerR * 0.54;
    const br = outerR * 0.4;
    const glow = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    glow.addColorStop(0, `rgba(205, 220, 245, ${0.035 + intensity * 0.11})`);
    glow.addColorStop(1, "rgba(205, 220, 245, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
};

// src/offscreen/WhiskerSkinVisibility.js
var WhiskerSkinVisibility = class _WhiskerSkinVisibility {
  static SAMPLES_PER_STROKE = 9;
  static MAX_SKIN_LUMA_DROP = 70;
  static MAX_SKIN_LUMA_RISE = 78;
  static MAX_SKIN_CHROMA_DIFF = 38;
  /**
   * Initializes reusable offscreen canvas state for batched facial skin and stroke sampling.
   * Avoids allocating temporary DOM canvases on every frame.
   */
  constructor() {
    this.canvas = null;
    this.ctx = null;
  }
  /**
   * Evaluates each face's whisker strokes against actual pixel data and trims strokes occluded by hair.
   * Returns updated WhiskerGeometry instances whose visibleReach stops smoothly before hair boundaries.
   */
  filterOccluded(source, faceWhiskerPairs, width, height) {
    if (!source || !Array.isArray(faceWhiskerPairs) || !faceWhiskerPairs.length || !width || !height) {
      return faceWhiskerPairs.map((pair) => pair.geometry).filter(Boolean);
    }
    const ctx = this.ensureContext();
    if (!ctx) return faceWhiskerPairs.map((pair) => pair.geometry).filter(Boolean);
    const results = [];
    for (const { face, geometry } of faceWhiskerPairs) {
      if (!geometry) continue;
      const trimmed = this.evaluateFaceWhiskers(ctx, source, face, geometry, width, height);
      if (trimmed) results.push(trimmed);
    }
    return results;
  }
  /**
   * Lazily allocates a tiny 2D sampling canvas with willReadFrequently enabled.
   * Returns null in headless Node environments lacking document.createElement.
   */
  ensureContext() {
    if (this.ctx) return this.ctx;
    if (typeof document === "undefined") return null;
    this.canvas = document.createElement("canvas");
    this.canvas.height = 1;
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true });
    return this.ctx;
  }
  /**
   * Samples nasal-bridge and inner-cheek reference skin plus points along every whisker stroke in one readback.
   * Computes skin continuity per stroke and clips or drops segments masked by hair strands.
   */
  evaluateFaceWhiskers(ctx, source, face, geometry, width, height) {
    const refPoints = _WhiskerSkinVisibility.getSkinReferencePoints(face, width, height);
    const strokeSampleList = [];
    for (const cheek of geometry.cheeks) {
      for (const stroke of cheek.strokes) {
        strokeSampleList.push(_WhiskerSkinVisibility.sampleStrokePoints(stroke, width, height));
      }
    }
    const totalPoints = refPoints.length + strokeSampleList.length * _WhiskerSkinVisibility.SAMPLES_PER_STROKE;
    if (!totalPoints || refPoints.length < 2) return geometry;
    try {
      if (ctx.canvas.width !== totalPoints) ctx.canvas.width = totalPoints;
      ctx.clearRect(0, 0, totalPoints, 1);
      let col = 0;
      for (const [px, py] of refPoints) {
        this.drawSamplePixel(ctx, source, col++, px, py, width, height);
      }
      for (const pts of strokeSampleList) {
        for (const [px, py] of pts) {
          this.drawSamplePixel(ctx, source, col++, px, py, width, height);
        }
      }
      const data = ctx.getImageData(0, 0, totalPoints, 1).data;
      const refSkin = _WhiskerSkinVisibility.computeMedianSkinProfile(data, 0, refPoints.length);
      if (!refSkin) return geometry;
      let cursor = refPoints.length;
      const updatedCheeks = [];
      for (const cheek of geometry.cheeks) {
        const updatedStrokes = [];
        let lightSum = 0;
        let samples = 0;
        for (const stroke of cheek.strokes) {
          const offset = cursor;
          cursor += _WhiskerSkinVisibility.SAMPLES_PER_STROKE;
          const visibleReach = _WhiskerSkinVisibility.computeVisibleReach(
            data,
            offset,
            _WhiskerSkinVisibility.SAMPLES_PER_STROKE,
            refSkin
          );
          updatedStrokes.push({ ...stroke, visibleReach: visibleReach >= 0.3 ? visibleReach : 0 });
          if (visibleReach < 0.3) continue;
          for (let i = 0; i <= visibleReach * (_WhiskerSkinVisibility.SAMPLES_PER_STROKE - 1); i++) {
            const p = (offset + i) * 4;
            if (data[p + 3] < 200) continue;
            lightSum += 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
            samples++;
          }
        }
        const light = samples ? lightSum / (255 * samples) : geometry.ambientLight;
        updatedCheeks.push({ ...cheek, light, strokes: updatedStrokes });
      }
      if (!updatedCheeks.length) return null;
      return new WhiskerGeometry({ cheeks: updatedCheeks, ambientLight: geometry.ambientLight });
    } catch {
      return geometry;
    }
  }
  /**
   * Copies a 3x3 pixel patch downsampled to 1x1 so single-pixel pores or noise do not trigger false hair hits.
   * Clamps coordinates strictly inside source bounds.
   */
  drawSamplePixel(ctx, source, col, px, py, width, height) {
    const sx = Math.max(0, Math.min(width - 3, Math.round(px - 1)));
    const sy = Math.max(0, Math.min(height - 3, Math.round(py - 1)));
    ctx.drawImage(source, sx, sy, 3, 3, col, 0, 1, 1);
  }
  /**
   * Collects exposed central facial skin coordinates (nose bridge, mid-cheek apples) for baseline skin tone.
   * Uses median aggregation later so isolated hair wisps or specular glare cannot skew the reference.
   */
  static getSkinReferencePoints(face, width, height) {
    const mesh = Array.isArray(face?.mesh) ? face.mesh : null;
    if (mesh && mesh.length >= 430) {
      const indices = [6, 197, 5, 4, 101, 330, 50, 280];
      return indices.map((idx) => mesh[idx]).filter(Boolean).map(([x, y]) => [x, y]);
    }
    const box = face?.box;
    if (!Array.isArray(box) || box.length < 4) return [];
    const [bx, by, bw, bh] = box;
    return [
      [bx + bw * 0.5, by + bh * 0.48],
      [bx + bw * 0.42, by + bh * 0.55],
      [bx + bw * 0.58, by + bh * 0.55],
      [bx + bw * 0.5, by + bh * 0.38]
    ].map(([x, y]) => [Math.max(0, Math.min(width - 1, x)), Math.max(0, Math.min(height - 1, y))]);
  }
  /**
   * Samples SAMPLES_PER_STROKE evenly spaced points along a quadratic Bezier whisker stroke in pixels.
   * Starts at inner cheek (t = 0) and walks toward the outer jawline (t = 1).
   */
  static sampleStrokePoints(stroke, width, height) {
    const points = [];
    const count = _WhiskerSkinVisibility.SAMPLES_PER_STROKE;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const u = 1 - t;
      const nx = u * u * stroke.start[0] + 2 * u * t * stroke.control[0] + t * t * stroke.end[0];
      const ny = u * u * stroke.start[1] + 2 * u * t * stroke.control[1] + t * t * stroke.end[1];
      points.push([nx * width, ny * height]);
    }
    return points;
  }
  /**
   * Computes a robust median YCbCr skin color profile from reference facial pixels.
   * Ignores transparent pixels and returns null when valid samples are insufficient.
   */
  static computeMedianSkinProfile(data, startCol, count) {
    const samples = [];
    for (let i = 0; i < count; i++) {
      const p = (startCol + i) * 4;
      if (data[p + 3] < 200) continue;
      samples.push(_WhiskerSkinVisibility.rgbToYCbCr(data[p], data[p + 1], data[p + 2]));
    }
    if (!samples.length) return null;
    const mid = Math.floor(samples.length / 2);
    const sortBy = (idx) => [...samples].sort((a, b) => a[idx] - b[idx])[mid][idx];
    return [sortBy(0), sortBy(1), sortBy(2)];
  }
  /**
   * Walks sample pixels along one whisker from inner cheek outward and returns normalized visibleReach in [0, 1].
   * Stops cleanly right before consecutive non-skin pixels (hair locks, hands, or mic) cover the cheek.
   */
  static computeVisibleReach(data, startCol, count, skinYCbCr) {
    const isSkinAt = (idx) => {
      const p = (startCol + idx) * 4;
      if (data[p + 3] < 200) return true;
      const [y, cb, cr] = _WhiskerSkinVisibility.rgbToYCbCr(data[p], data[p + 1], data[p + 2]);
      const lumaDiff = y - skinYCbCr[0];
      if (lumaDiff < -_WhiskerSkinVisibility.MAX_SKIN_LUMA_DROP || lumaDiff > _WhiskerSkinVisibility.MAX_SKIN_LUMA_RISE) {
        return false;
      }
      const chromaDist = Math.hypot(cb - skinYCbCr[1], cr - skinYCbCr[2]);
      return chromaDist <= _WhiskerSkinVisibility.MAX_SKIN_CHROMA_DIFF;
    };
    if (!isSkinAt(0) && !isSkinAt(1)) {
      return 0;
    }
    let lastVisibleIndex = count - 1;
    let consecutiveBlocked = 0;
    for (let i = 1; i < count; i++) {
      if (isSkinAt(i)) {
        consecutiveBlocked = 0;
        continue;
      }
      consecutiveBlocked += 1;
      if (consecutiveBlocked >= 2 || i >= 3 && _WhiskerSkinVisibility.isStrongHairStep(data, startCol + i, skinYCbCr)) {
        lastVisibleIndex = Math.max(0, i - consecutiveBlocked);
        break;
      }
    }
    if (lastVisibleIndex <= 1) return 0;
    return Math.min(1, (lastVisibleIndex + 0.35) / (count - 1));
  }
  /**
   * Detects sharp luminance or chroma discontinuities characteristic of dark or dyed hair strands over skin.
   * Differentiates genuine hair occlusion from soft jawline contour shading.
   */
  static isStrongHairStep(data, col, skinYCbCr) {
    const p = col * 4;
    const [y, cb, cr] = _WhiskerSkinVisibility.rgbToYCbCr(data[p], data[p + 1], data[p + 2]);
    const lumaDrop = skinYCbCr[0] - y;
    const chromaDist = Math.hypot(cb - skinYCbCr[1], cr - skinYCbCr[2]);
    return lumaDrop >= 76 || chromaDist >= 42;
  }
  /**
   * Converts RGB bytes into perceptual ITU-R BT.601 [Y, Cb, Cr] channels for illumination-tolerant skin matching.
   * Separates brightness shadows (Y) from skin hue/chrominance (Cb, Cr).
   */
  static rgbToYCbCr(r, g, b) {
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    return [y, cb, cr];
  }
};

// src/offscreen/EyeLightingSampler.js
var EyeLightingSampler = class _EyeLightingSampler {
  static SAMPLE_WIDTH = 32;
  static SAMPLE_HEIGHT = 16;
  static DEFAULT_LIGHT = 0.65;
  static DEFAULT_SCLERA = [228, 224, 220];
  /**
   * Initializes a tiny reusable 32x16 scratch canvas for fast zero-stall luminance and sclera readbacks.
   * Defers canvas allocation cleanly when running outside a browser DOM environment.
   */
  constructor() {
    this.canvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (this.canvas) {
      this.canvas.width = _EyeLightingSampler.SAMPLE_WIDTH;
      this.canvas.height = _EyeLightingSampler.SAMPLE_HEIGHT;
      this.context = this.canvas.getContext("2d", { willReadFrequently: true });
    } else {
      this.context = null;
    }
  }
  /**
   * Measures average normalized ambient luminance around a mask's eye neighborhood in sourceCanvas.
   * Delegates to sampleEyeAppearance for shared pixel sampling.
   */
  sampleAroundMask(sourceCanvas, mask, frameWidth, frameHeight) {
    return this.sampleEyeAppearance(sourceCanvas, mask, frameWidth, frameHeight).ambientLight;
  }
  /**
   * Samples both surrounding ambient luminance and the sclera's natural RGB tone flanking the iris.
   * Bounds the sample box inside eyelid corners when available and prefers bright low-chroma sclera pixels.
   */
  sampleEyeAppearance(sourceCanvas, mask, frameWidth, frameHeight) {
    const fallback = {
      ambientLight: _EyeLightingSampler.DEFAULT_LIGHT,
      scleraRgb: [..._EyeLightingSampler.DEFAULT_SCLERA]
    };
    if (!this.context || !sourceCanvas || !mask || !frameWidth || !frameHeight) {
      return fallback;
    }
    const rxPx = mask.rx * frameWidth;
    const ryPx = mask.ry * frameHeight;
    if (rxPx < 1 || ryPx < 1) return fallback;
    const w = _EyeLightingSampler.SAMPLE_WIDTH;
    const h = _EyeLightingSampler.SAMPLE_HEIGHT;
    const angle = mask.rotationRad || 0;
    try {
      const ctx = this.context;
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      try {
        ctx.translate(w / 2, h / 2);
        ctx.scale(8 / rxPx, 8 / ryPx);
        ctx.rotate(-angle);
        const pad = Math.ceil(Math.hypot(2 * rxPx, ryPx)) + 1;
        ctx.drawImage(
          sourceCanvas,
          mask.cx * frameWidth - pad,
          mask.cy * frameHeight - pad,
          2 * pad,
          2 * pad,
          -pad,
          -pad,
          2 * pad,
          2 * pad
        );
      } finally {
        ctx.restore();
      }
      const { data } = ctx.getImageData(0, 0, w, h);
      const luminance = this.luminance ??= new Float32Array(w * h);
      let valid = 0;
      let lumaSum = 0;
      const flankSamples = [];
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const polygon = mask.eyelidPolygon;
      const count = data.length / 4;
      for (let idx = 0; idx < count; idx++) {
        const p = idx * 4;
        if (data[p + 3] < 200) {
          luminance[idx] = 0;
          continue;
        }
        valid++;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        lumaSum += luma;
        luminance[idx] = luma;
        const col = idx % w;
        const row = Math.floor(idx / w);
        const isScleraFlank = (col < 8 || col >= 24) && row >= 5 && row < 11;
        if (isScleraFlank) {
          if (polygon?.length >= 3) {
            const dx = (col + 0.5 - w / 2) * rxPx / 8;
            const dy = (row + 0.5 - h / 2) * ryPx / 8;
            const x = mask.cx + (dx * cos - dy * sin) / frameWidth;
            const y = mask.cy + (dx * sin + dy * cos) / frameHeight;
            if (!_EyeLightingSampler.insideLids(polygon, x, y)) continue;
          }
          const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
          const whiteness = luma - chroma * 0.24;
          flankSamples.push({ whiteness, r, g, b });
        }
      }
      if (!valid) return fallback;
      const ambientLight = Math.min(1, Math.max(0.15, Math.round(lumaSum / valid * 100) / 100));
      flankSamples.sort((a, b) => b.whiteness - a.whiteness);
      const topFlanks = flankSamples.slice(0, Math.max(2, Math.ceil(flankSamples.length * 0.35)));
      const sampledRgb = topFlanks.length > 0 ? [
        Math.round(topFlanks.reduce((s, c) => s + c.r, 0) / topFlanks.length),
        Math.round(topFlanks.reduce((s, c) => s + c.g, 0) / topFlanks.length),
        Math.round(topFlanks.reduce((s, c) => s + c.b, 0) / topFlanks.length)
      ] : [..._EyeLightingSampler.DEFAULT_SCLERA];
      const brightest = Math.max(...sampledRgb);
      const confidence = Math.min(1, flankSamples.length / 12);
      const tint = Math.min(1, 0.56 * brightest / Math.max(1, brightest - Math.min(...sampledRgb)));
      const scleraRgb = sampledRgb.map((channel) => Math.round(brightest + (channel - brightest) * tint * confidence));
      const glint = Math.min(rxPx, ryPx) >= 5 && valid === count ? _EyeLightingSampler.findGlint(luminance) : null;
      return { ambientLight, scleraRgb, glint };
    } catch {
      return fallback;
    }
  }
  static insideLids(points, x, y) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i], [bx, by] = points[j];
      if (ay > y !== by > y && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
    }
    return inside;
  }
  // Prefer a compact bright peak surrounded by darker iris in all four directions.
  // A broad bright edge (sclera or skin) should not move the reflection.
  static findGlint(luma) {
    const w = _EyeLightingSampler.SAMPLE_WIDTH;
    let best = 0.13;
    let peak = -1;
    for (let y = 3; y < 13; y++) {
      for (let x = 11; x < 21; x++) {
        if ((x - 15.5) ** 2 + (y - 7.5) ** 2 > 29) continue;
        const i = y * w + x;
        if (luma[i] < 0.46) continue;
        const contrast = luma[i] - Math.max(luma[i - 3], luma[i + 3], luma[i - 3 * w], luma[i + 3 * w]);
        if (contrast > best) {
          best = contrast;
          peak = i;
        }
      }
    }
    if (peak < 0) return null;
    let sx = 0, sy = 0, sum = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const weight = Math.max(0, luma[peak + dy * w + dx] - (luma[peak] - best));
        sx += dx * weight;
        sy += dy * weight;
        sum += weight;
      }
    }
    return {
      x: (peak % w + sx / sum - 15.5) / 8,
      y: (Math.floor(peak / w) + sy / sum - 7.5) / 8,
      strength: Math.min(1, best * 1.35)
    };
  }
};

// src/options/PortraitPreview.js
var PortraitPreview = class {
  constructor(onMove) {
    this.root = document.querySelector("#preview");
    this.compare = document.querySelector("#compare");
    this.tip = document.querySelector("#drag-tip");
    this.sampler = new EyeLightingSampler();
    this.skin = new WhiskerSkinVisibility();
    this.onMove = onMove;
    this.tiles = [...this.root.querySelectorAll("canvas")].map((canvas, i) => {
      const face = { ...preview_faces_default[i], mesh: Object.assign(Array(478), preview_faces_default[i].mesh) };
      this.bindDrag(canvas, face);
      return { canvas, face };
    });
    this.compare.addEventListener("click", () => {
      this.original = !this.original;
      this.render(this.settings);
    });
    this.image = new Image();
    this.image.onload = () => this.render(this.settings);
    this.image.onerror = () => {
      this.tip.textContent = "Portretten konden niet worden geladen.";
    };
    this.image.src = "portraits.webp";
  }
  select(page) {
    this.page = page;
    this.original = false;
    this.root.hidden = page !== "paint" && page !== "iris";
  }
  render(settings) {
    this.settings = settings;
    if (!settings || this.root.hidden || !this.image.naturalWidth) return;
    this.compare.setAttribute("aria-pressed", String(this.original));
    this.compare.querySelector("span").textContent = this.original ? "Toon effect" : "Toon origineel";
    const movable = this.page === "paint" && !this.original;
    this.root.classList.toggle("movable", movable);
    this.tip.hidden = !movable;
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      this.tiles.forEach(({ canvas, face }, i) => this.draw(canvas, face, i));
    });
  }
  draw(canvas, face, i) {
    const { width, height } = canvas;
    const rect = { x: 0, y: 0, width, height };
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(this.image, i * width, 0, width, height, 0, 0, width, height);
    if (this.original) return;
    if (this.page === "paint") {
      const geometry = WhiskerGeometry.fromFaceResult(face, width, height, this.settings);
      const visible = this.skin.filterOccluded(canvas, [{ face, geometry }], width, height);
      WhiskerRenderer.drawWhiskers(ctx, visible, rect, this.settings);
    } else {
      const masks = IrisMaskGeometry.fromFaceResult(face, width, height, this.settings);
      for (const mask of masks) {
        const sample = this.sampler.sampleEyeAppearance(canvas, mask, width, height);
        mask.ambientLight = sample.ambientLight;
        mask.scleraRgb = sample.scleraRgb;
        mask.glint = sample.glint ?? mask.glint;
      }
      IrisEyeRenderer.drawIrisMasks(ctx, masks, rect, { ...this.settings, borderFade: this.settings.irisEdgeFade });
    }
  }
  bindDrag(canvas, face) {
    let drag;
    canvas.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0 || !this.root.classList.contains("movable")) return;
      const { width, height } = canvas;
      const { cheeks } = WhiskerGeometry.fromFaceResult(face, width, height, this.settings);
      const bounds = canvas.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const cheek = cheeks.reduce((a, b) => Math.abs(x - a.centerX) < Math.abs(x - b.centerX) ? a : b);
      drag = {
        x: event.clientX,
        y: event.clientY,
        id: event.pointerId,
        start: this.settings,
        up: WhiskerGeometry.faceUp(face.mesh),
        across: bounds.width * cheek.spanNorm * (cheek.side === "right" ? -1 : 1),
        vertical: bounds.width * Math.max(...cheeks.map((c) => c.spanNorm))
      };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      const [ux, uy] = drag.up;
      this.onMove({
        whiskerOffsetX: drag.start.whiskerOffsetX + 100 * (dy * ux - dx * uy) / drag.across,
        whiskerOffsetY: drag.start.whiskerOffsetY + 100 * (dx * ux + dy * uy) / drag.vertical
      }, false);
    });
    canvas.addEventListener("lostpointercapture", (event) => {
      if (drag?.id !== event.pointerId) return;
      if (drag.start !== this.settings) this.onMove({}, true);
      drag = null;
    });
  }
};

// src/options/OptionsController.js
var byId = (id) => document.getElementById(id);
var settingKeys = {
  "female-confidence": "minFemaleConfidence",
  "detector-confidence": "faceDetectorConfidence",
  "inference-dimension": "maxInferenceDimension",
  "clip-eyelids": "clipToEyelids",
  "video-interval": "videoIntervalMs",
  "video-buffer-delay": "videoBufferDelayMs",
  "min-element-size": "minElementSizePx",
  "backend-select": "backend",
  "debug-show-facemesh": "debugShowFaceMesh"
};
var percentages = /* @__PURE__ */ new Set([
  "minFemaleConfidence",
  "faceDetectorConfidence",
  "irisRoundness",
  "irisEdgeFade",
  "eyelidMargin",
  "maskOpacity",
  "whiskerOpacity"
]);
var position = ["whiskerOffsetX", "whiskerOffsetY", "whiskerAngle"];
function formatValue(key, value) {
  if (key.endsWith("Scale")) return value.toFixed(2).replace(".", ",") + "\xD7";
  if (key.endsWith("Color")) return value.toUpperCase();
  if (key.endsWith("Ms")) return value + " ms";
  if (key.endsWith("Px")) return value + " px";
  const sign = (position.includes(key) || key === "eyelidMargin") && value > 0 ? "+" : "";
  return sign + value + (key === "whiskerAngle" ? "\xB0" : "%");
}
var OptionsController = class {
  constructor() {
    this.fields = Array.from(document.querySelectorAll("input, select"), (input) => {
      const key = settingKeys[input.id] ?? input.id.replace(/-(\w)/g, (_, c) => c.toUpperCase());
      if (input.type === "checkbox") input.setAttribute("role", "switch");
      return { input, key, output: byId(input.id + "-out") };
    });
    this.preview = new PortraitPreview((offsets, commit) => this.update(offsets, commit));
    this.pending = null;
    this.saving = false;
  }
  async init() {
    this.settings = await ExtensionSettings.loadFromStorage();
    this.bindEvents();
    this.selectPage();
    byId("version").textContent = "Iris Shield  " + chrome.runtime.getManifest().version;
    chrome.storage.onChanged.addListener((changes, area) => {
      const change = changes[ExtensionSettings.STORAGE_KEY];
      if (!change || area !== "local") return;
      const incoming = new ExtensionSettings(change.newValue);
      if (this.pending || this.saving) {
        this.settings.enabled = incoming.enabled;
        this.settings.pausedHosts = incoming.pausedHosts;
        return;
      }
      this.settings = incoming;
      this.render();
    });
  }
  selectPage() {
    const panels = [...document.querySelectorAll(".panel")];
    const page = panels.find((p) => "#" + p.id === location.hash) ?? panels[0];
    for (const panel of panels) panel.hidden = panel !== page;
    for (const link of document.querySelectorAll("nav a")) {
      if (link.hash === "#" + page.id) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    document.querySelector("h1").textContent = page.dataset.title;
    document.title = page.dataset.title + " \xB7 Iris Shield";
    byId("enable-paint").hidden = page.id !== "paint";
    this.preview.select(page.id);
    if (page.id === "debug") this.refreshEngineStatus();
    this.render();
    window.scrollTo(0, 0);
  }
  bindEvents() {
    for (const link of document.querySelectorAll("nav a")) {
      link.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        if (location.hash !== link.hash) history.pushState(null, "", link.hash);
        this.selectPage();
      });
    }
    window.addEventListener("hashchange", () => this.selectPage());
    window.addEventListener("pagehide", () => this.flush());
    for (const { input, key } of this.fields) {
      const read = () => {
        if (input.type === "checkbox") return input.checked;
        if (typeof this.settings[key] !== "number") return input.value;
        return Number(input.value) / (percentages.has(key) ? 100 : 1);
      };
      input.addEventListener("input", () => this.update({ [key]: read() }, false));
      input.addEventListener("change", () => this.update({ [key]: read() }, true));
    }
    for (const button of document.querySelectorAll("[data-color]")) {
      button.addEventListener("click", () => this.update({ whiskerColor: button.dataset.color }));
    }
    byId("reset-position").addEventListener("click", () => {
      const defaults = ExtensionSettings.createDefaults();
      this.update(Object.fromEntries(position.map((key) => [key, defaults[key]])));
    });
    byId("reset-defaults").addEventListener("click", () => {
      if (!confirm("Alle instellingen herstellen? Gepauzeerde websites blijven behouden.")) return;
      const { enabled, pausedHosts } = this.settings;
      this.update({ ...ExtensionSettings.createDefaults(), enabled, pausedHosts });
    });
  }
  update(patch, commit = true) {
    this.preview.original = false;
    this.settings = new ExtensionSettings({ ...this.settings.toPlainObject(), ...patch });
    this.render();
    byId("save-status").textContent = "Opslaan\u2026";
    clearTimeout(this.pending);
    this.pending = setTimeout(() => this.flush(), 150);
    if (commit) this.flush();
  }
  async flush() {
    if (!this.pending || this.saving) return;
    clearTimeout(this.pending);
    this.pending = null;
    this.saving = true;
    try {
      await this.settings.saveToStorage();
      if (!this.pending) byId("save-status").textContent = "Lokaal opgeslagen";
    } catch {
      byId("save-status").textContent = "Opslaan mislukt";
    } finally {
      this.saving = false;
      if (this.pending) this.flush();
    }
  }
  render() {
    for (const { input, key, output } of this.fields) {
      const setting = this.settings[key];
      const value = percentages.has(key) ? Math.round(setting * 100) : setting;
      if (input.type === "checkbox") input.checked = value;
      else if (input.value !== String(value)) input.value = value;
      if (output) output.value = formatValue(key, value);
      if (input.type === "range") {
        const pct = 100 * (value - input.min) / (input.max - input.min);
        input.style.setProperty("--progress", pct + "%");
        input.setAttribute("aria-valuetext", output.value);
      }
    }
    byId("video-buffer-delay").disabled = !this.settings.videoBufferSync;
    byId("female-confidence").disabled = this.settings.maskMode === "all";
    byId("iris-heart-color-field").hidden = this.settings.irisStyle !== "black-heart";
    byId("paused-sites").textContent = this.settings.pausedHosts.join(", ") || "Geen gepauzeerde websites.";
    for (const button of document.querySelectorAll("[data-color]")) {
      button.setAttribute("aria-pressed", String(button.dataset.color === this.settings.whiskerColor));
    }
    this.preview.render(this.settings);
  }
  async refreshEngineStatus() {
    const label = byId("engine-status-text");
    try {
      const { status } = await chrome.runtime.sendMessage(MessageProtocol.createMessage(
        MessageProtocol.TARGETS.BACKGROUND,
        MessageProtocol.TYPES.GET_ENGINE_STATUS
      ));
      const timing = status.inferenceMs > 0 ? status.inferenceMs + " ms per beeld" : "Wacht op de eerste analyse";
      label.textContent = status.activeBackend + " \xB7 " + (status.lastError || timing);
    } catch {
      label.textContent = "Status kon niet worden opgehaald.";
    }
  }
};

// src/options/index.js
document.addEventListener("DOMContentLoaded", async () => {
  const controller = new OptionsController();
  await controller.init();
});
