(() => {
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

  // src/content/MediaTarget.js
  var MediaTarget = class {
    /**
     * Initializes shared media state, visibility flags, and an offscreen capture canvas helper.
     * Subclasses specialize capture, lifecycle events, and continuous vs one-shot analysis.
     */
    constructor(element, callbacks) {
      this.element = element;
      this.callbacks = callbacks;
      this.masks = [];
      this.whiskers = [];
      this.debugFaces = [];
      this.femaleFaceCount = 0;
      this.isVisible = false;
      this.isProtected = false;
      this.isDisposed = false;
      this.isAnalyzing = false;
      this.captureCanvas = document.createElement("canvas");
      this.captureContext = this.captureCanvas.getContext("2d");
    }
    /**
     * Starts observing element readiness and triggers initial analysis when eligible.
     * Subclasses override this method to attach image-load or video-frame listeners.
     */
    start() {
    }
    /**
     * Triggers re-evaluation when extension settings change on an already-loaded visible target.
     * Subclasses override this to invalidate cached inference signatures or sample paused frames.
     */
    refreshForSettingsChange() {
    }
    /**
     * Stops active listeners/loops and releases cached mask geometry and debug boxes.
     * Subclasses override this method to clean up media-specific timers or callbacks.
     */
    dispose() {
      this.isDisposed = true;
      this.masks = [];
      this.whiskers = [];
      this.debugFaces = [];
      this.femaleFaceCount = 0;
    }
    /**
     * Updates element visibility state from IntersectionObserver and notifies the overlay renderer.
     * Subclasses can resume or pause frame processing when visibility changes.
     */
    setVisible(visible) {
      this.isVisible = visible;
      this.callbacks.onMasksUpdated();
    }
    /**
     * Returns whether this media element meets the configured minimum pixel size for face analysis.
     * Filters out tiny UI icons, avatars, and tracking pixels.
     */
    hasAnalyzableSize() {
      const minSize = this.callbacks.getSettings().minElementSizePx ?? 48;
      const rect = this.element.getBoundingClientRect();
      const { width: intrinsicW, height: intrinsicH } = this.getIntrinsicSize();
      return rect.width >= minSize && rect.height >= minSize && intrinsicW >= minSize && intrinsicH >= minSize;
    }
    /**
     * Returns the intrinsic pixel dimensions of the underlying media element.
     * Subclasses override this to return naturalWidth/Height or videoWidth/Height.
     */
    getIntrinsicSize() {
      return { width: 0, height: 0 };
    }
    /**
     * Returns the maximum capture dimension for AI inference on this target.
     * Images default to maxInferenceDimension; VideoMediaTarget overrides this with videoInferenceDimension.
     */
    getMaxInferenceDimension() {
      return this.callbacks.getSettings().maxInferenceDimension ?? 1280;
    }
    /**
     * Draws the media element onto a scaled capture canvas and exports a compact JPEG data URL.
     * Throws SecurityError when the media element is cross-origin tainted without CORS headers.
     */
    captureElementAsDataUrl(asyncEncode = false, source = this.element) {
      const { width: intrinsicW, height: intrinsicH } = this.getIntrinsicSize();
      if (!intrinsicW || !intrinsicH) return null;
      const configured = this.getMaxInferenceDimension();
      const maxDim = configured === 0 ? 2560 : configured;
      const scale = Math.min(1, maxDim / Math.max(intrinsicW, intrinsicH));
      const width = Math.max(1, Math.round(intrinsicW * scale));
      const height = Math.max(1, Math.round(intrinsicH * scale));
      if (this.captureCanvas.width !== width) this.captureCanvas.width = width;
      if (this.captureCanvas.height !== height) this.captureCanvas.height = height;
      this.captureContext.clearRect(0, 0, width, height);
      this.captureContext.drawImage(source, 0, 0, width, height);
      if (asyncEncode) {
        return new Promise((resolve, reject) => {
          this.captureCanvas.toBlob((blob) => {
            if (!blob) return resolve(null);
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
          }, "image/jpeg", 0.9);
        });
      }
      return this.captureCanvas.toDataURL("image/jpeg", 0.9);
    }
    /**
     * Returns whether OverlayCanvasHost should paint masks/debug boxes for this target.
     * VideoMediaTarget returns false while SyncedVideoBuffer renders directly onto its own synced canvas.
     */
    shouldDrawOnOverlayHost() {
      return true;
    }
    /**
     * Returns an optional buffered frame bundle ({ frameHandle, masks, debugFaces }) for synchronized rendering.
     * Default implementation returns null so OverlayCanvasHost draws only iris masks over native media.
     */
    getSyncedRenderFrame(_now) {
      return null;
    }
    /**
     * Returns the iris masks to draw for the current render timestamp.
     * Subclasses such as VideoMediaTarget can override this for smooth motion compensation.
     */
    getRenderableMasks(_now) {
      return this.masks;
    }
    /**
     * Returns cheek whisker geometries to draw for the current render timestamp.
     * Subclasses such as VideoMediaTarget can override this for motion prediction or buffer sync.
     */
    getRenderableWhiskers(_now = 0) {
      return this.whiskers;
    }
    /**
     * Returns debug face annotations aligned to the current render timestamp.
     * Subclasses such as VideoMediaTarget can offset lookup to match external frame buffers.
     */
    getDebugFaces(_now = 0) {
      return this.debugFaces;
    }
    /**
     * Stores newly computed IrisMaskGeometry, WhiskerGeometry, and debug boxes, then schedules a repaint.
     * Clears existing overlays when no qualifying faces are present.
     */
    applyAnalysisResult(masks, femaleFaceCount, debugFaces = [], whiskers = []) {
      if (this.isDisposed) return;
      this.masks = masks;
      this.whiskers = whiskers;
      this.femaleFaceCount = femaleFaceCount;
      this.debugFaces = debugFaces;
      this.callbacks.onMasksUpdated(true, this.shouldDrawOnOverlayHost());
    }
  };

  // src/content/ImageMediaTarget.js
  var ImageMediaTarget = class extends MediaTarget {
    /**
     * Initializes image tracking state and binds load listeners for dynamic src changes.
     * Caches the last analyzed image URL plus settings fingerprint to prevent redundant inference.
     */
    constructor(element, callbacks) {
      super(element, callbacks);
      this.analyzedSignature = "";
      this.boundOnLoad = () => {
        if (this.isVisible) this.analyzeIfNeeded();
      };
    }
    /**
     * Attaches the image load listener and triggers immediate analysis if already loaded and visible.
     * Mutates DOM event listeners on the tracked <img> element.
     */
    start() {
      this.element.addEventListener("load", this.boundOnLoad);
      if (this.isVisible && this.element.complete) {
        this.analyzeIfNeeded();
      }
    }
    /**
     * Re-runs analysis on visible images when detection or iris settings change in storage.
     * Leaves off-screen images deferred until they enter the viewport.
     */
    refreshForSettingsChange() {
      if (this.isVisible && this.element.complete) {
        this.analyzeIfNeeded();
      }
    }
    /**
     * Removes the load listener and clears stored masks when the image leaves the DOM or extension pauses.
     * Calls base dispose() to mark the instance inactive.
     */
    dispose() {
      this.element.removeEventListener("load", this.boundOnLoad);
      super.dispose();
    }
    /**
     * Updates visibility and triggers analysis when a loaded image enters the viewport or settings changed.
     * Skips re-analysis when the active currentSrc and settings fingerprint already matched.
     */
    setVisible(visible) {
      super.setVisible(visible);
      if (visible && this.element.complete) {
        this.analyzeIfNeeded();
      }
    }
    /**
     * Returns the intrinsic pixel dimensions of the tracked <img> element.
     * Reads naturalWidth and naturalHeight without layout reflow.
     */
    getIntrinsicSize() {
      return {
        width: this.element.naturalWidth || 0,
        height: this.element.naturalHeight || 0
      };
    }
    /**
     * Captures the image frame, falling back to background fetch on cross-origin canvas tainting, and runs analysis.
     * Guards against duplicate concurrent runs and records the analyzed source+settings signature.
     */
    async analyzeIfNeeded() {
      if (this.isDisposed || this.isAnalyzing || !this.element.complete) return;
      if (!this.hasAnalyzableSize()) return;
      const currentSrc = this.element.currentSrc || this.element.src || "";
      const signature = `${currentSrc}|${this.callbacks.getSettings().getAnalysisFingerprint()}`;
      if (!currentSrc || signature === this.analyzedSignature) return;
      this.isAnalyzing = true;
      try {
        const dataUrl = await this.obtainDataUrl(currentSrc);
        if (!dataUrl || this.isDisposed) return;
        const { masks, whiskers = [], femaleFaceCount, debugFaces } = await this.callbacks.analyzeFrame(dataUrl);
        if (this.isDisposed) return;
        this.analyzedSignature = signature;
        this.isProtected = false;
        this.applyAnalysisResult(masks, femaleFaceCount, debugFaces, whiskers);
      } catch (error) {
        if (error?.name === "SecurityError" || error?.isFetchError) {
          this.isProtected = true;
        }
        this.applyAnalysisResult([], 0, [], []);
      } finally {
        this.isAnalyzing = false;
      }
    }
    /**
     * Obtains a frame data URL via direct canvas capture or via BackgroundService when CORS-tainted.
     * Skips non-HTTP(S) URLs if local canvas draw fails with SecurityError.
     */
    async obtainDataUrl(imageUrl) {
      try {
        return this.captureElementAsDataUrl();
      } catch (error) {
        if (error?.name !== "SecurityError") throw error;
        if (!imageUrl.startsWith("http://") && !imageUrl.startsWith("https://")) return null;
        return this.callbacks.fetchCrossOriginImage(imageUrl);
      }
    }
  };

  // src/content/EyeVisibility.js
  var EyeVisibility = class _EyeVisibility {
    // Check the exact displayed frame, including frames between AI samples.
    // Search a small area around each projected eye using a single batched readback.
    filter(source, masks, width, height) {
      if (!masks.some((m) => m.eyePatch)) return this.filterOccluded(source, masks, width, height);
      const sampled = this.sampleEyePatches(source, masks, width, height, 3);
      if (!sampled) return masks;
      const { pixels, stride } = sampled;
      const result = [];
      const patch = this.patch ??= new Float32Array(15 * 11);
      for (let i = 0; i < masks.length; i++) {
        const mask = masks[i];
        const offset = i * 15;
        const center = 3 * stride + offset + 3;
        if (!mask.eyePatch || Math.min(mask.rx * width, mask.ry * height) < 4) {
          if (_EyeVisibility.hasEyeContrast(pixels, stride, center)) result.push(mask);
          continue;
        }
        for (let y = 0; y < 11; y++) {
          for (let x = 0; x < 15; x++) {
            const p = (y * stride + offset + x) * 4;
            patch[y * 15 + x] = (pixels[p] + 2 * pixels[p + 1] + pixels[p + 2]) / 4;
          }
        }
        const match = this.locate(mask.eyePatch, patch);
        if (!match) {
          if (_EyeVisibility.hasEyeContrast(pixels, stride, center)) result.push(mask);
          continue;
        }
        const pos = center + Math.round(match.y) * stride + Math.round(match.x);
        if (match.score < 0.48 || !_EyeVisibility.hasEyeContrast(pixels, stride, pos)) continue;
        if (match.score < 0.72 || Math.hypot(match.x, match.y) < 0.23) {
          result.push(mask);
          continue;
        }
        const c = Math.cos(mask.rotationRad), s = Math.sin(mask.rotationRad);
        const u = match.x * width * mask.rx * 5 / 14;
        const v = match.y * height * mask.ry * 5 / 14;
        const dx = (u * c - v * s) / width;
        const dy = (v * c + u * s) / height;
        result.push(new IrisMaskGeometry({
          ...mask,
          cx: mask.cx + dx,
          cy: mask.cy + dy,
          eyelidPolygon: mask.eyelidPolygon.map(([x, y]) => [x + dx, y + dy])
        }));
      }
      return result;
    }
    // Zero-mean normalized correlation rejects uniform skin and tolerates exposure changes.
    // Fit a parabola around the peak to avoid stepping in whole sample pixels.
    locate(reference, patch) {
      const scores = this.scores ??= new Float32Array(49);
      let sum = 0, squares = 0;
      for (const value of reference) {
        sum += value;
        squares += value * value;
      }
      const energy = squares - sum * sum / 45;
      if (energy < 45 * 25) return null;
      let best = -Infinity, index = 0;
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          let total = 0, totalSq = 0, dot = 0, k = 0;
          for (let row = y; row < y + 5; row++) {
            for (let col = x; col < x + 9; col++) {
              const v = patch[row * 15 + col];
              total += v;
              totalSq += v * v;
              dot += reference[k++] * v;
            }
          }
          const variance = totalSq - total * total / 45;
          const correlation = variance < Math.max(45 * 16, energy * 0.08) ? 0 : (dot - sum * total / 45) / Math.sqrt(energy * variance);
          const score = correlation - 9e-3 * ((x - 3) ** 2 + (y - 3) ** 2);
          scores[y * 7 + x] = score;
          if (score > best) {
            index = y * 7 + x;
            best = score;
          }
        }
      }
      const refine = (coord, step) => {
        if (!coord || coord === 6) return coord - 3;
        const l = scores[index - step], r = scores[index + step];
        return coord - 3 + 0.5 * (r - l) / Math.max(1e-3, 2 * best - l - r);
      };
      return { x: refine(index % 7, 1), y: refine(Math.floor(index / 7), 7), score: best };
    }
    filterOccluded(source, masks, width, height, captureReference = false) {
      const sampled = this.sampleEyePatches(source, masks, width, height);
      if (!sampled) return masks;
      const { pixels, stride } = sampled;
      return masks.filter((mask, i) => {
        if (mask.rx * width < 3 || mask.ry * height < 3) return true;
        if (!_EyeVisibility.hasEyeContrast(pixels, stride, i * 9)) return false;
        if (captureReference) {
          mask.eyePatch = Array.from({ length: 45 }, (_, j) => {
            const p = (Math.floor(j / 9) * stride + i * 9 + j % 9) * 4;
            return Math.round((pixels[p] + 2 * pixels[p + 1] + pixels[p + 2]) / 4);
          });
        }
        return true;
      });
    }
    sampleEyePatches(source, masks, width, height, margin = 0) {
      if (!masks.length || !width || !height) return null;
      try {
        if (!this.ctx) {
          this.ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        }
        const ctx = this.ctx;
        const w = 9 + 2 * margin, h = 5 + 2 * margin;
        const stride = w * masks.length;
        if (ctx.canvas.width !== stride) ctx.canvas.width = stride;
        if (ctx.canvas.height !== h) ctx.canvas.height = h;
        ctx.clearRect(0, 0, stride, h);
        masks.forEach(({ cx, cy, rx, ry, rotationRad }, i) => {
          ctx.save();
          ctx.translate(i * w + w / 2, h / 2);
          ctx.beginPath();
          ctx.rect(-w / 2, -h / 2, w, h);
          ctx.clip();
          ctx.scale(14 / (5 * rx * width), 14 / (5 * ry * height));
          ctx.rotate(-rotationRad);
          const pad = Math.ceil(Math.hypot(w * rx * width, h * ry * height) * 5 / 28) + 1;
          ctx.drawImage(
            source,
            cx * width - pad,
            cy * height - pad,
            2 * pad,
            2 * pad,
            -pad,
            -pad,
            2 * pad,
            2 * pad
          );
          ctx.restore();
        });
        return { pixels: ctx.getImageData(0, 0, stride, h).data, stride };
      } catch {
        this.ctx = null;
        return null;
      }
    }
    // Estimate the iris centre along the eyelid axis. Both sides must be
    // brighter than the centre, so a single shadow edge cannot pull the mask.
    static alignPupil(mask, pixels, stride, offset, width, height) {
      const columns = [];
      for (let x = 0; x < 9; x++) {
        let sum = 0;
        for (let y = 1; y <= 3; y++) {
          const p = 4 * (y * stride + offset + x);
          if (pixels[p + 3] !== 255) return mask;
          sum += pixels[p] + 2 * pixels[p + 1] + pixels[p + 2];
        }
        columns.push(sum / 12);
      }
      const reference = Math.min(columns[0], columns[8]);
      const contrast = reference - Math.min(...columns.slice(3, 6));
      if (contrast < 24) return mask;
      let weight = 0;
      let moment = 0;
      for (let x = 1; x <= 7; x++) {
        const darkness = Math.max(0, reference - columns[x] - contrast * 0.2);
        weight += darkness;
        moment += darkness * (x - 4);
      }
      const shift = Math.max(-1.5, Math.min(1.5, moment / weight));
      if (Math.abs(shift) < 0.15) return mask;
      const dx = shift * mask.rx * 5 / 14 * 0.85;
      return new IrisMaskGeometry({
        ...mask,
        cx: mask.cx + dx * Math.cos(mask.rotationRad),
        cy: mask.cy + dx * width / height * Math.sin(mask.rotationRad)
      });
    }
    /**
     * Verifies that the sampled eye patch shows a genuine dark central pupil surrounded by brighter eye contrast.
     * Rejects flat foreground obstructions such as hands, microphones, or bright shadows covering an eye.
     */
    static hasEyeContrast(pixels, stride, offset) {
      let low = 255;
      let high = 0;
      let pupil = 255;
      let surround = 0;
      for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 9; x++) {
          const p = 4 * (y * stride + offset + x);
          if (pixels[p + 3] < 255) return true;
          const luma = (pixels[p] + 2 * pixels[p + 1] + pixels[p + 2]) / 4;
          low = Math.min(low, luma);
          high = Math.max(high, luma);
          if (x >= 3 && x <= 5 && y >= 1 && y <= 3) pupil = Math.min(pupil, luma);
          if (x <= 1 || x >= 7) surround = Math.max(surround, luma);
        }
      }
      return high - low >= 18 && pupil <= surround - 8;
    }
  };

  // src/content/matchEyes.js
  function matchEyes(current, candidates, maxDistance) {
    const pairs = [];
    for (const eye of current) {
      for (const candidate of candidates) {
        if (eye.side && candidate.side && eye.side !== candidate.side) continue;
        const distance = Math.hypot(eye.cx - candidate.cx, eye.cy - candidate.cy);
        if (distance <= maxDistance) pairs.push({ eye, candidate, distance });
      }
    }
    pairs.sort((a, b) => a.distance - b.distance);
    const matches = /* @__PURE__ */ new Map();
    const used = /* @__PURE__ */ new Set();
    for (const { eye, candidate } of pairs) {
      if (matches.has(eye) || used.has(candidate)) continue;
      matches.set(eye, candidate);
      used.add(candidate);
    }
    return matches;
  }

  // src/content/IrisMotionPredictor.js
  var IrisMotionPredictor = class _IrisMotionPredictor {
    static MAX_LINK_DISTANCE = 0.08;
    static MAX_LEAD_MS = 85;
    static MAX_STALE_MS = 320;
    static MAX_SHIFT_RATIO = 0.045;
    static VELOCITY_DAMPING = 0.75;
    /**
     * Initializes empty sample history and velocity vectors for a single video element.
     * Resets cleanly whenever playback pauses or seeks.
     */
    constructor(video = null) {
      this.video = video;
      this.currentMasks = [];
      this.velocities = [];
      this.capturedAt = 0;
      this.currentWhiskers = [];
      this.whiskerVelocities = [];
      this.whiskerCapturedAt = 0;
    }
    /**
     * Clears stored velocity state so paused or seeked frames render exact detected coordinates.
     * Preserves no stale motion vectors across video jumps.
     */
    resetMotion() {
      this.velocities = this.currentMasks.map(() => ({ vx: 0, vy: 0 }));
      this.whiskerVelocities = this.currentWhiskers.map(() => null);
    }
    /**
     * Updates the predictor with a fresh frame's masks and the exact timestamp when the frame was captured.
     * Matches irises to the prior sample by nearest neighbor to compute damped screen-space velocities.
     */
    updateSample(masks, capturedAt) {
      const dt = capturedAt - this.capturedAt;
      const prevMasks = this.currentMasks;
      if (!prevMasks.length || dt <= 8 || dt > _IrisMotionPredictor.MAX_STALE_MS) {
        this.currentMasks = masks;
        this.capturedAt = capturedAt;
        this.velocities = masks.map(() => ({ vx: 0, vy: 0 }));
        return;
      }
      const matches = matchEyes(masks, prevMasks, _IrisMotionPredictor.MAX_LINK_DISTANCE);
      const nextVelocities = masks.map((mask) => {
        const prev = matches.get(mask);
        if (!prev) return { vx: 0, vy: 0 };
        const velocity = _IrisMotionPredictor.velocity(mask.cx - prev.cx, mask.cy - prev.cy, dt, mask.rx * 0.18);
        velocity.spin = _IrisMotionPredictor.spin(mask.rotationRad - prev.rotationRad, dt);
        return velocity;
      });
      this.currentMasks = masks;
      this.velocities = nextVelocities;
      this.capturedAt = capturedAt;
    }
    /**
     * Returns IrisMaskGeometry instances shifted forward by elapsed frame latency when motion prediction is active.
     * Clamps extrapolation time and maximum offset to prevent overshoot when head movement stops abruptly.
     */
    getPredictedMasks(now = performance.now(), enabled = true) {
      if (!enabled || !this.currentMasks.length || !this.capturedAt) {
        return this.currentMasks;
      }
      const elapsed = now - this.capturedAt;
      if (elapsed <= 0 || elapsed > _IrisMotionPredictor.MAX_STALE_MS) {
        return this.currentMasks;
      }
      const leadMs = Math.min(elapsed, _IrisMotionPredictor.MAX_LEAD_MS);
      return this.currentMasks.map((mask, index) => {
        const vel = this.velocities[index];
        if (!vel) return mask;
        const dx = _IrisMotionPredictor.clampShift(vel.vx * leadMs);
        const dy = _IrisMotionPredictor.clampShift(vel.vy * leadMs);
        const angle = _IrisMotionPredictor.turn(vel.spin, leadMs);
        if (!dx && !dy && !angle) return mask;
        const move = this.transform(mask.cx, mask.cy, dx, dy, angle);
        return new IrisMaskGeometry({
          ...mask,
          cx: mask.cx + dx,
          cy: mask.cy + dy,
          rotationRad: mask.rotationRad + angle,
          eyelidPolygon: mask.eyelidPolygon.map(move)
        });
      });
    }
    /**
     * Updates damped face velocities for whisker geometry interpolation between video inferences.
     * Matches each face's cheek centroid against the prior frame within MAX_LINK_DISTANCE.
     */
    updateWhiskerSample(whiskers, capturedAt) {
      const dt = capturedAt - this.whiskerCapturedAt;
      const prevList = this.currentWhiskers;
      if (!prevList.length || dt <= 8 || dt > _IrisMotionPredictor.MAX_STALE_MS) {
        this.currentWhiskers = whiskers;
        this.whiskerCapturedAt = capturedAt;
        this.whiskerVelocities = whiskers.map(() => null);
        return;
      }
      const usedPrev = /* @__PURE__ */ new Set();
      const nextVelocities = whiskers.map((item) => {
        const [cx, cy] = item.getCentroid();
        let best = null;
        let bestDist = _IrisMotionPredictor.MAX_LINK_DISTANCE * 1.5;
        for (const prev of prevList) {
          if (usedPrev.has(prev)) continue;
          const [px, py] = prev.getCentroid();
          const d = Math.hypot(cx - px, cy - py);
          if (d <= bestDist) {
            bestDist = d;
            best = prev;
          }
        }
        if (!best) return null;
        usedPrev.add(best);
        return item.cheeks.map((cheek) => {
          const old = best.cheeks.find((c) => c.side === cheek.side);
          if (!old) return null;
          const velocity = _IrisMotionPredictor.velocity(
            cheek.centerX - old.centerX,
            cheek.centerY - old.centerY,
            dt,
            cheek.spanNorm * 0.03
          );
          velocity.spin = _IrisMotionPredictor.spin(this.cheekAngle(cheek) - this.cheekAngle(old), dt);
          return velocity;
        });
      });
      this.currentWhiskers = whiskers;
      this.whiskerVelocities = nextVelocities;
      this.whiskerCapturedAt = capturedAt;
    }
    /**
     * Returns WhiskerGeometry instances shifted forward by elapsed frame latency during active motion prediction.
     * Clamps displacement inside [-MAX_SHIFT_RATIO, MAX_SHIFT_RATIO] to avoid overshoot on scene cuts.
     */
    getPredictedWhiskers(now = performance.now(), enabled = true) {
      if (!enabled || !this.currentWhiskers.length || !this.whiskerCapturedAt) {
        return this.currentWhiskers;
      }
      const elapsed = now - this.whiskerCapturedAt;
      if (elapsed <= 0 || elapsed > _IrisMotionPredictor.MAX_STALE_MS) {
        return this.currentWhiskers;
      }
      const leadMs = Math.min(elapsed, _IrisMotionPredictor.MAX_LEAD_MS);
      return this.currentWhiskers.map((item, idx) => {
        const velocities = this.whiskerVelocities[idx];
        if (!Array.isArray(velocities)) return item;
        const cheeks = item.cheeks.map((cheek, i) => {
          const vel = velocities[i];
          if (!vel) return cheek;
          const dx = _IrisMotionPredictor.clampShift(vel.vx * leadMs);
          const dy = _IrisMotionPredictor.clampShift(vel.vy * leadMs);
          const angle = _IrisMotionPredictor.turn(vel.spin, leadMs);
          if (!dx && !dy && !angle) return cheek;
          const move = this.transform(cheek.centerX, cheek.centerY, dx, dy, angle);
          return {
            ...cheek,
            centerX: cheek.centerX + dx,
            centerY: cheek.centerY + dy,
            strokes: cheek.strokes.map((s) => ({
              ...s,
              start: move(s.start),
              control: move(s.control),
              end: move(s.end)
            }))
          };
        });
        return new WhiskerGeometry({ cheeks, ambientLight: item.ambientLight });
      });
    }
    get aspect() {
      return this.video?.videoWidth && this.video.videoHeight ? this.video.videoWidth / this.video.videoHeight : 1;
    }
    cheekAngle(cheek) {
      const stroke = cheek.strokes[1] ?? cheek.strokes[0];
      return Math.atan2(stroke.end[1] - stroke.start[1], (stroke.end[0] - stroke.start[0]) * this.aspect);
    }
    transform(cx, cy, dx, dy, angle) {
      const c = Math.cos(angle), s = Math.sin(angle), aspect = this.aspect;
      return ([x, y]) => [
        cx + dx + c * (x - cx) - s * (y - cy) / aspect,
        cy + dy + s * (x - cx) * aspect + c * (y - cy)
      ];
    }
    static spin(delta, dt) {
      const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
      if (Math.abs(angle) < 0.014 || Math.abs(angle) > 0.55) return 0;
      return 0.75 * angle / dt;
    }
    static turn(spin, leadMs) {
      return Math.max(-0.18, Math.min(0.18, (spin || 0) * Math.min(60, leadMs)));
    }
    // Tiny landmark fluctuations should not be multiplied into visible movement.
    static velocity(dx, dy, dt, noiseScale) {
      const confidence = noiseScale > 0 ? Math.min(1, Math.hypot(dx, dy) / noiseScale) : 1;
      const gain = _IrisMotionPredictor.VELOCITY_DAMPING * confidence / dt;
      return { vx: dx * gain, vy: dy * gain };
    }
    /**
     * Clamps a single-axis extrapolated displacement inside [-MAX_SHIFT_RATIO, MAX_SHIFT_RATIO].
     * Pure bounds helper preventing visual artifacts during sudden scene cuts.
     */
    static clampShift(delta) {
      const max = _IrisMotionPredictor.MAX_SHIFT_RATIO;
      return Math.min(max, Math.max(-max, delta));
    }
  };

  // src/content/TemporalIrisSmoother.js
  var TemporalIrisSmoother = class _TemporalIrisSmoother {
    static SMOOTH_ALPHA = 0.78;
    static MAX_MATCH_DISTANCE = 0.14;
    static SNAP_DISTANCE = 0.06;
    static HOLD_OVER_MS = 180;
    /**
     * Initializes smoothed mask history and last-seen timestamp for one media element.
     * Resets cleanly when video playback pauses or seeks.
     */
    constructor() {
      this.smoothedMasks = [];
      this.lastUpdatedAt = 0;
      this.smoothedWhiskers = [];
      this.lastWhiskerUpdatedAt = 0;
    }
    /**
     * Clears smoothed mask and whisker state so seeks or source changes do not drag artifacts across scenes.
     * Called on pause, seeked, ended, or dispose.
     */
    reset() {
      this.smoothedMasks = [];
      this.lastUpdatedAt = 0;
      this.smoothedWhiskers = [];
      this.lastWhiskerUpdatedAt = 0;
    }
    /**
     * Blends fresh AI-detected masks into the smoothed mask state and applies hold-over hysteresis.
     * Prevents brief single-frame misses or landmark jitter from strobing on video playback.
     */
    update(freshMasks, now = performance.now(), eyesHidden = false) {
      const incoming = Array.isArray(freshMasks) ? freshMasks : [];
      if (!incoming.length) {
        if (!eyesHidden && this.smoothedMasks.length && now - this.lastUpdatedAt <= _TemporalIrisSmoother.HOLD_OVER_MS) {
          return this.smoothedMasks;
        }
        this.smoothedMasks = [];
        return this.smoothedMasks;
      }
      if (!this.smoothedMasks.length || now - this.lastUpdatedAt > _TemporalIrisSmoother.HOLD_OVER_MS * 2) {
        this.smoothedMasks = incoming;
        this.lastUpdatedAt = now;
        return this.smoothedMasks;
      }
      const matches = matchEyes(incoming, this.smoothedMasks, _TemporalIrisSmoother.MAX_MATCH_DISTANCE);
      const nextSmoothed = incoming.map((mask) => {
        const prev = matches.get(mask);
        if (!prev) return mask;
        const jump = Math.hypot(mask.cx - prev.cx, mask.cy - prev.cy);
        const movement = Math.hypot((mask.cx - prev.cx) / mask.rx, (mask.cy - prev.cy) / mask.ry);
        const alpha = jump > _TemporalIrisSmoother.SNAP_DISTANCE ? 1 : 0.36 + 0.57 * Math.min(1, movement / 0.4);
        if (alpha >= 1) return mask;
        const eyelidPolygon = prev.eyelidPolygon.length > 0 && prev.eyelidPolygon.length === mask.eyelidPolygon.length ? prev.eyelidPolygon.map(([px, py], i) => [
          px + (mask.eyelidPolygon[i][0] - px) * alpha,
          py + (mask.eyelidPolygon[i][1] - py) * alpha
        ]) : mask.eyelidPolygon;
        const scleraRgb = prev.scleraRgb.map((c, idx) => Math.round(c + ((mask.scleraRgb[idx] ?? c) - c) * alpha));
        return new IrisMaskGeometry({
          side: mask.side,
          eyePatch: mask.eyePatch,
          cx: prev.cx + (mask.cx - prev.cx) * alpha,
          cy: prev.cy + (mask.cy - prev.cy) * alpha,
          rx: prev.rx + (mask.rx - prev.rx) * alpha,
          ry: prev.ry + (mask.ry - prev.ry) * alpha,
          rotationRad: IrisMaskGeometry.lerpAngleRad(prev.rotationRad, mask.rotationRad, alpha),
          ambientLight: prev.ambientLight + (mask.ambientLight - prev.ambientLight) * alpha,
          scleraRgb,
          glint: IrisMaskGeometry.blendGlint(prev.glint, mask.glint, 0.32),
          eyelidPolygon
        });
      });
      this.smoothedMasks = nextSmoothed;
      this.lastUpdatedAt = now;
      return this.smoothedMasks;
    }
    /**
     * Blends fresh cheek whisker geometries into smoothed state with brief hold-over hysteresis.
     * Prevents painted whiskers from jittering or blinking out across isolated frame misses.
     */
    updateWhiskers(freshWhiskers, now = performance.now()) {
      const incoming = Array.isArray(freshWhiskers) ? freshWhiskers : [];
      if (!incoming.length) {
        if (this.smoothedWhiskers.length && now - this.lastWhiskerUpdatedAt <= _TemporalIrisSmoother.HOLD_OVER_MS) {
          return this.smoothedWhiskers;
        }
        this.smoothedWhiskers = [];
        return this.smoothedWhiskers;
      }
      if (!this.smoothedWhiskers.length || now - this.lastWhiskerUpdatedAt > _TemporalIrisSmoother.HOLD_OVER_MS * 2) {
        this.smoothedWhiskers = incoming;
        this.lastWhiskerUpdatedAt = now;
        return this.smoothedWhiskers;
      }
      this.smoothedWhiskers = WhiskerGeometry.interpolateList(
        this.smoothedWhiskers,
        incoming,
        _TemporalIrisSmoother.SMOOTH_ALPHA
      );
      this.lastWhiskerUpdatedAt = now;
      return this.smoothedWhiskers;
    }
  };

  // src/content/SyncedAudioDelay.js
  var SyncedAudioDelay = class _SyncedAudioDelay {
    static MAX_DELAY_SECONDS = 2;
    static videoAudioGraphs = /* @__PURE__ */ new WeakMap();
    /**
     * Initializes audio graph state for a single video element without mutating playback prematurely.
     * Reuses any previously attached Web Audio graph for the element across extension toggles.
     */
    constructor(videoElement) {
      this.video = videoElement;
      this.audioContext = null;
      this.sourceNode = null;
      this.output = null;
      this.delayNode = null;
      this.isAttached = false;
      this.hasFailed = false;
      this.desiredDelayMs = 0;
      this.lastAppliedDelayMs = -1;
      this.boundResume = () => this.tryResumeAndSync();
    }
    /**
     * Hydrates local Web Audio node references from the per-video WeakMap if already created earlier.
     * Ensures toggling Iris Shield off and back on never calls createMediaElementSource twice.
     */
    restoreCachedGraph() {
      if (this.isAttached || !this.video || typeof this.video !== "object") return false;
      const cached = _SyncedAudioDelay.videoAudioGraphs.get(this.video);
      if (!cached || cached.audioContext?.state === "closed") return false;
      this.audioContext = cached.audioContext;
      this.sourceNode = cached.sourceNode;
      this.output = cached.output;
      this.delayNode = cached.delayNode;
      this.lastAppliedDelayMs = cached.lastAppliedDelayMs;
      this.isAttached = true;
      return true;
    }
    /**
     * Checks whether the video source can be safely routed through Web Audio without CORS muting.
     * Allows MediaSource (blob:) streams, same-origin URLs, or CORS-enabled elements.
     */
    isAudioRouteSafe() {
      const src = this.video.currentSrc || this.video.src || "";
      if (!src && this.video.srcObject) return true;
      if (src.startsWith("blob:") || src.startsWith("data:")) return true;
      if (this.video.crossOrigin === "anonymous" || this.video.crossOrigin === "use-credentials") return true;
      try {
        return new URL(src, window.location.href).origin === window.location.origin;
      } catch {
        return false;
      }
    }
    /**
     * Ensures the Web Audio DelayNode graph is attached when needed and updates delayTime.
     * Defers AudioContext attachment when delay is zero and reuses cached per-video graphs safely.
     */
    async syncDelay(delayMs) {
      this.desiredDelayMs = Math.max(0, Math.min(1e3, Number(delayMs) || 0));
      if (this.hasFailed) return false;
      this.restoreCachedGraph();
      if (!this.isAttached && this.desiredDelayMs <= 0) return true;
      if (!this.isAudioRouteSafe()) return false;
      if (!this.audioContext) {
        const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AudioCtx) {
          this.hasFailed = true;
          return false;
        }
        try {
          this.audioContext = new AudioCtx({ latencyHint: "playback" });
        } catch {
          try {
            this.audioContext = new AudioCtx();
          } catch {
            this.hasFailed = true;
            return false;
          }
        }
        this.audioContext.addEventListener("statechange", () => {
          if (this.audioContext?.state === "interrupted") {
            this.tryResumeAndSync();
          }
        });
        document.addEventListener("pointerdown", this.boundResume, { capture: true, passive: true });
        document.addEventListener("keydown", this.boundResume, { capture: true, passive: true });
      }
      if (this.audioContext.state === "suspended" || this.audioContext.state === "interrupted") {
        if (this.resuming) return false;
        this.resuming = true;
        try {
          await this.audioContext.resume();
        } catch {
          return false;
        } finally {
          this.resuming = false;
        }
      }
      if (!this.isAttached && (!this.desiredDelayMs || !this.isAudioRouteSafe())) return false;
      if (this.audioContext?.state !== "running") {
        return false;
      }
      if (!this.isAttached) {
        try {
          this.output = this.audioContext.createGain();
          this.output.connect(this.audioContext.destination);
          this.sourceNode = this.audioContext.createMediaElementSource(this.video);
          this.isAttached = true;
          if (this.video && typeof this.video === "object") {
            _SyncedAudioDelay.videoAudioGraphs.set(this.video, {
              audioContext: this.audioContext,
              sourceNode: this.sourceNode,
              output: this.output,
              delayNode: null,
              lastAppliedDelayMs: -1
            });
          }
        } catch {
          this.hasFailed = true;
          return false;
        }
      }
      this.applyDelay(this.desiredDelayMs);
      return true;
    }
    /**
     * Swaps in a clean delay line for target latency or restores zero-latency unity gain on bypass.
     * Preserves audio output without click/mute dropouts when returning to direct pass-through.
     */
    applyDelay(ms) {
      if (!this.isAttached || this.lastAppliedDelayMs === ms) return;
      const ctx = this.audioContext;
      const prevMs = this.lastAppliedDelayMs;
      const next = ctx.createDelay(_SyncedAudioDelay.MAX_DELAY_SECONDS);
      next.delayTime.value = ms / 1e3;
      this.delayNode?.disconnect();
      this.sourceNode.disconnect();
      this.sourceNode.connect(next);
      next.connect(this.output);
      this.delayNode = next;
      this.lastAppliedDelayMs = ms;
      const cached = this.video && typeof this.video === "object" ? _SyncedAudioDelay.videoAudioGraphs.get(this.video) : null;
      if (cached) {
        cached.delayNode = next;
        cached.lastAppliedDelayMs = ms;
      }
      const gain = this.output.gain;
      gain.cancelScheduledValues(ctx.currentTime);
      if (ms > 0 && prevMs <= 0) {
        gain.setValueAtTime(0, ctx.currentTime);
        gain.setValueAtTime(0, ctx.currentTime + ms / 1e3);
        gain.linearRampToValueAtTime(1, ctx.currentTime + ms / 1e3 + 8e-3);
      } else {
        gain.setValueAtTime(1, ctx.currentTime);
      }
    }
    bypass() {
      this.desiredDelayMs = 0;
      this.applyDelay(0);
    }
    /**
     * Attempts to resume a suspended AudioContext after a user gesture and apply pending delay.
     * Detaches gesture listeners once the AudioContext is running.
     */
    async tryResumeAndSync() {
      if (!this.audioContext || this.hasFailed) return;
      if (this.audioContext.state === "suspended") {
        try {
          await this.audioContext.resume();
        } catch {
          return;
        }
      }
      if (this.audioContext?.state === "running") {
        document.removeEventListener("pointerdown", this.boundResume, { capture: true });
        document.removeEventListener("keydown", this.boundResume, { capture: true });
        await this.syncDelay(this.desiredDelayMs);
      }
    }
    /**
     * Restores direct 0 ms audio pass-through and detaches gesture listeners without closing the AudioContext.
     * Keeping the cached MediaElementSourceNode running prevents Chromium MSE playback stalls on toggle.
     */
    dispose() {
      document.removeEventListener("pointerdown", this.boundResume, { capture: true });
      document.removeEventListener("keydown", this.boundResume, { capture: true });
      try {
        this.bypass();
        if (this.audioContext?.state === "suspended") {
          this.audioContext.resume().catch(() => {
          });
        }
      } catch {
      }
      this.sourceNode = null;
      this.delayNode = null;
      this.output = null;
      this.audioContext = null;
      this.isAttached = false;
    }
  };

  // src/content/HandOcclusion.js
  var HandOcclusion = class {
    static interpolate(before, after, t) {
      if (!before.length || !after.length) return t < 0.5 ? before : after;
      const unused = new Set(after);
      const result = [];
      for (const hand of before) {
        let match;
        let distance = 0.3;
        for (const other of unused) {
          const d = Math.hypot(hand[9][0] - other[9][0], hand[9][1] - other[9][1]);
          if (d < distance) {
            distance = d;
            match = other;
          }
        }
        if (match) {
          unused.delete(match);
          result.push(hand.map(([x, y], i) => [
            x + (match[i][0] - x) * t,
            y + (match[i][1] - y) * t
          ]));
        } else if (t < 0.5) result.push(hand);
      }
      if (t >= 0.5) result.push(...unused);
      return result;
    }
    constructor(hands, width, height) {
      this.width = width;
      this.height = height;
      this.hands = hands.map((hand) => {
        const points = hand.map(([x, y]) => [x * width, y * height]);
        const distance = (a, b) => Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
        const span = Math.max(distance(5, 17), distance(0, 9) * 0.72);
        const palm = [0, 1, 5, 9, 13, 17].map((i) => points[i]);
        const segments = [];
        const add = ([x, y], [u, v], r) => {
          const dx = u - x, dy = v - y;
          segments.push({ x, y, dx, dy, len2: dx * dx + dy * dy || 1, radius: r * span });
        };
        palm.forEach((point, i) => add(point, palm[(i + 1) % palm.length], 0.13));
        for (const start of [1, 5, 9, 13, 17]) {
          const r = start === 1 ? 0.17 : start === 17 ? 0.115 : 0.14;
          for (let j = 0; j < 3; j++) add(points[start + j], points[start + j + 1], r * (1 - 0.09 * j));
        }
        return { palm, segments };
      });
    }
    covers(nx, ny, margin = 0) {
      const x = nx * this.width, y = ny * this.height;
      for (const { palm, segments } of this.hands) {
        let inside = false;
        for (let i = 0, j = palm.length - 1; i < palm.length; j = i++) {
          const [ax, ay] = palm[i], [bx, by] = palm[j];
          if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
        }
        if (inside) return true;
        for (const s of segments) {
          const u = x - s.x, v = y - s.y;
          const t = Math.max(0, Math.min(1, (u * s.dx + v * s.dy) / s.len2));
          if ((u - s.dx * t) ** 2 + (v - s.dy * t) ** 2 <= (s.radius + margin) ** 2) return true;
        }
      }
      return false;
    }
    filterEyes(masks) {
      return masks.filter((m) => !this.covers(m.cx, m.cy, 0.8 * Math.min(m.rx * this.width, m.ry * this.height)));
    }
    trim(stroke) {
      const limit = stroke.visibleReach ?? 1;
      const [a, b, c] = [stroke.start, stroke.control, stroke.end];
      const pad = stroke.widthNorm * Math.max(this.width, this.height);
      for (let i = 0; i <= 16; i++) {
        const t = limit * i / 16;
        const u = 1 - t;
        const x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0];
        const y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
        if (this.covers(x, y, pad)) return { ...stroke, visibleReach: Math.max(0, t - limit / 16) };
      }
      return stroke;
    }
    filterWhiskers(whiskers) {
      return whiskers.map((face) => new WhiskerGeometry({
        ambientLight: face.ambientLight,
        cheeks: face.cheeks.map((cheek) => ({
          ...cheek,
          strokes: cheek.strokes.map((stroke) => this.trim(stroke))
        }))
      }));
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

  // src/shared/DebugOverlayRenderer.js
  var DebugOverlayRenderer = class _DebugOverlayRenderer {
    static GENDER_LABELS = { female: "vrouw", male: "man", unknown: "onbekend" };
    /**
     * Draws enabled diagnostic layers for each detected face inside contentRect.
     * Allows toggling BlazeFace/gender boxes, FaceMesh dots, eyelid contours, and iris points independently.
     */
    static drawDebugFaces(ctx, debugFaces, contentRect, {
      showBoxes = true,
      showFaceMesh = true,
      showEyes = true,
      showIrises = true,
      minLabelY = 0,
      fontSize = 11,
      dotScale = 1
    } = {}) {
      if (!ctx || !Array.isArray(debugFaces) || !debugFaces.length) return;
      if (!showBoxes && !showFaceMesh && !showEyes && !showIrises) return;
      ctx.save();
      ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
      ctx.lineWidth = 2;
      for (const face of debugFaces) {
        if (showFaceMesh) {
          _DebugOverlayRenderer.drawDotLayer(ctx, face.features, contentRect, "#fde047", 1.3 * dotScale);
        }
        if (showEyes) {
          _DebugOverlayRenderer.drawDotLayer(ctx, face.eyes, contentRect, "#38bdf8", 2 * dotScale);
        }
        if (showIrises) {
          _DebugOverlayRenderer.drawDotLayer(ctx, face.irises, contentRect, "#f43f5e", 2.6 * dotScale);
        }
        if (showBoxes) {
          _DebugOverlayRenderer.drawFaceBox(ctx, face, contentRect, minLabelY, fontSize);
        }
      }
      ctx.restore();
    }
    /**
     * Draws the face detection bounding box and gender classification confidence badge.
     * Uses green when the face qualifies for masking and amber when below threshold or male.
     */
    static drawFaceBox(ctx, face, contentRect, minLabelY, fontSize) {
      const [nx = 0, ny = 0, nw = 0, nh = 0] = face.box ?? [];
      const x = contentRect.x + nx * contentRect.width;
      const y = contentRect.y + ny * contentRect.height;
      const w = nw * contentRect.width;
      const h = nh * contentRect.height;
      const color = face.masked ? "#10b981" : "#f59e0b";
      const genderText = _DebugOverlayRenderer.GENDER_LABELS[face.gender] ?? face.gender;
      const label = `${genderText} ${Math.round((face.genderScore ?? 0) * 100)}%`;
      ctx.strokeStyle = color;
      ctx.strokeRect(x, y, w, h);
      const badgeH = fontSize + 6;
      const labelY = Math.max(minLabelY, y - badgeH - 1);
      const textWidth = ctx.measureText(label).width;
      ctx.fillStyle = color;
      ctx.fillRect(x, labelY, textWidth + 8, badgeH);
      ctx.fillStyle = "#0f172a";
      ctx.fillText(label, x + 4, labelY + fontSize + 1);
    }
    /**
     * Plots normalized [nx, ny] neural-network landmark points onto the target canvas context.
     * Pure drawing helper shared across live overlay and buffered video frames.
     */
    static drawDotLayer(ctx, points, contentRect, color, radius) {
      if (!Array.isArray(points) || !points.length) return;
      ctx.fillStyle = color;
      for (const [nx, ny] of points) {
        const px = contentRect.x + nx * contentRect.width;
        const py = contentRect.y + ny * contentRect.height;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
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

  // src/content/SyncedVideoBuffer.js
  var SyncedVideoBuffer = class _SyncedVideoBuffer {
    static MAX_BUFFER_FRAMES = 90;
    static MAX_HISTORY_SAMPLES = 120;
    static MAX_INTERPOLATION_LINK = 0.22;
    static MAX_CARRY_FORWARD_MS = 180;
    static MAX_FRAME_AGE_MS = 180;
    /**
     * Initializes the ImageBitmap ring buffer, analyzed sample history, and sibling canvas state.
     * Uses SmoothFrames-style sibling placement so YouTube controls render above without a bottom seam.
     */
    constructor(videoElement = null) {
      this.video = videoElement;
      this.frames = [];
      this.analyzedHistory = [];
      this.handHistory = [];
      this.handCache = null;
      this.canvas = null;
      this.context = null;
      this.resizeObserver = null;
      this.isVisibleOnScreen = false;
      this.capture = null;
      this.visibility = new EyeVisibility();
    }
    /**
     * Copy into a separate surface so queued frames cannot pin video decoder surfaces.
     * Guards against overlapping async copies and closes evicted bitmaps immediately.
     */
    async pushCurrentFrame(capturedAt, renderDimension = 0) {
      if (!this.video?.videoWidth || !this.video?.videoHeight) return;
      if (this.capture && capturedAt - this.capture.at < 120) return;
      const token = { at: capturedAt };
      this.capture = token;
      try {
        const vw = this.video.videoWidth;
        const vh = this.video.videoHeight;
        const maxDim = renderDimension === 0 ? 1920 : Math.max(360, Number(renderDimension) || 1920);
        const scale = Math.min(1, maxDim / Math.max(vw, vh));
        const targetW = Math.max(1, Math.round(vw * scale));
        const targetH = Math.max(1, Math.round(vh * scale));
        let frameHandle;
        if (typeof OffscreenCanvas !== "undefined") {
          if (this.surface?.width !== targetW || this.surface.height !== targetH) {
            this.surface = new OffscreenCanvas(targetW, targetH);
            this.surfaceContext = this.surface.getContext("2d", { alpha: false });
          }
          this.surfaceContext.drawImage(this.video, 0, 0, targetW, targetH);
          frameHandle = this.surface.transferToImageBitmap();
        } else {
          frameHandle = await createImageBitmap(this.video, {
            resizeWidth: targetW,
            resizeHeight: targetH,
            resizeQuality: "medium"
          });
        }
        if (this.capture !== token) {
          frameHandle.close();
          return;
        }
        this.frames.push({
          handle: frameHandle,
          capturedAt,
          width: frameHandle.width || vw,
          height: frameHandle.height || vh
        });
        while (this.frames.length > _SyncedVideoBuffer.MAX_BUFFER_FRAMES) {
          const evicted = this.frames.shift();
          evicted?.handle?.close();
        }
      } catch (error) {
        if (this.capture === token) throw error;
      } finally {
        if (this.capture === token) this.capture = null;
      }
    }
    attachHands(sample) {
      if (!sample || !Number.isFinite(sample.capturedAt) || !Array.isArray(sample.hands)) return;
      if (sample.capturedAt <= (this.handHistory.at(-1)?.capturedAt ?? -Infinity)) return;
      const valid = sample.hands.filter((hand) => hand.length === 21 && hand.every((point) => Number.isFinite(point[0]) && Number.isFinite(point[1])));
      this.handHistory.push({ capturedAt: sample.capturedAt, hands: valid });
      if (this.handHistory.length > 32) this.handHistory.shift();
      this.handCache = null;
    }
    handsAt(time) {
      if (!this.handHistory.length) return null;
      if (this.handCache?.time === time) return this.handCache.value;
      let a, b;
      for (let i = this.handHistory.length - 1; i >= 0; i--) {
        const sample = this.handHistory[i];
        if (sample.capturedAt <= time) {
          a = sample;
          break;
        }
        b = sample;
      }
      const age = a ? time - a.capturedAt : Infinity;
      const ahead = b ? b.capturedAt - time : Infinity;
      let hands;
      if (age + ahead <= 220) hands = HandOcclusion.interpolate(a.hands, b.hands, age / (age + ahead));
      else if (age <= 155) hands = a.hands;
      else if (ahead <= 65) hands = b.hands;
      const value = hands?.length ? new HandOcclusion(hands, this.video?.videoWidth || 1, this.video?.videoHeight || 1) : null;
      this.handCache = { time, value };
      return value;
    }
    /**
     * Records a completed AI inference sample in chronological history for per-frame interpolation.
     * Trims old history entries beyond MAX_HISTORY_SAMPLES to keep memory constant.
     */
    attachAnalysisResult(capturedAt, masks, debugFaces = [], whiskers = [], eyesHidden = false) {
      const history = this.analyzedHistory;
      const sample = { capturedAt, masks: masks ?? [], debugFaces: debugFaces ?? [], whiskers: whiskers ?? [], eyesHidden };
      const previous = history.at(-1);
      history.push(sample);
      if (previous && capturedAt < previous.capturedAt) {
        history.sort((a, b) => a.capturedAt - b.capturedAt);
      } else if (history.length >= 3) {
        this.stabilizeMiddle(history.at(-3), previous, sample);
      }
      if (history.length > _SyncedVideoBuffer.MAX_HISTORY_SAMPLES) history.shift();
    }
    // A time-weighted centered filter preserves constant motion even when inference
    // intervals differ. Only correct noise within a small fraction of an eye/cheek.
    stabilizeMiddle(left, middle, right) {
      const span = right.capturedAt - left.capturedAt;
      if (span <= 0 || span > 260) return;
      const t = (middle.capturedAt - left.capturedAt) / span;
      if (t <= 0 || t >= 1) return;
      const prev = left.raw ?? left;
      middle.raw = { masks: middle.masks, whiskers: middle.whiskers };
      if (prev.masks.length && middle.masks.length && right.masks.length) {
        const earlier = matchEyes(middle.masks, prev.masks, 0.12);
        const later = matchEyes(middle.masks, right.masks, 0.12);
        middle.masks = middle.masks.map((eye) => {
          const a = earlier.get(eye), b = later.get(eye);
          if (!a || !b || !eye.rx || !eye.ry) return eye;
          const x = a.cx + (b.cx - a.cx) * t;
          const y = a.cy + (b.cy - a.cy) * t;
          const delta = Math.hypot((eye.cx - x) / eye.rx, (eye.cy - y) / eye.ry);
          if (delta >= 0.45 || Math.abs(a.rx - b.rx) > eye.rx * 0.45) return eye;
          const trend = this.blendEye(a, b, t);
          const weight = 0.52 * (1 - (delta / 0.45) ** 2);
          const filtered = this.blendEye(eye, trend, weight);
          filtered.eyePatch = eye.eyePatch;
          return filtered;
        });
      }
      if (prev.whiskers.length && middle.whiskers.length && right.whiskers.length) {
        const trend = WhiskerGeometry.interpolateList(prev.whiskers, right.whiskers, t);
        middle.whiskers = middle.whiskers.map((face) => {
          const [x, y] = face.getCentroid();
          const scale = Math.max(...face.cheeks.map((c) => c.spanNorm));
          let best, distance = scale * 0.045;
          for (const candidate of trend) {
            const [u, v] = candidate.getCentroid();
            const d = Math.hypot(x - u, y - v);
            if (d < distance) {
              distance = d;
              best = candidate;
            }
          }
          if (!best || best.cheeks.length !== face.cheeks.length) return face;
          const weight = 0.52 * (1 - (distance / (scale * 0.045)) ** 2);
          const result = WhiskerGeometry.interpolatePair(face, best, weight);
          for (const cheek of result.cheeks) {
            const original = face.cheeks.find((c) => c.side === cheek.side);
            if (!original || original.strokes.length !== cheek.strokes.length) return face;
            cheek.strokes.forEach((stroke, i) => {
              stroke.visibleReach = Math.min(stroke.visibleReach, original.strokes[i].visibleReach ?? 1);
            });
          }
          return result;
        });
      }
    }
    /**
     * Renders the delayed frame matching (now - delayMs) and its interpolated iris masks onto the sibling canvas.
     * Respects border fade transparency, whisker paint styling, selective debug layers, and optional mask hiding.
     */
    renderDelayedFrame(now, delayMs, {
      maskOpacity = 1,
      borderFade = 0.35,
      irisStyle = "black",
      irisHeartColor = "#ff4d8d",
      whiskerEnabled = false,
      whiskerColor = "#1c1917",
      whiskerOpacity = 0.85,
      debugOverlay = false,
      debugShowBoxes = true,
      debugShowFaceMesh = true,
      debugShowEyes = true,
      debugShowIrises = true,
      debugHideMasks = false,
      motionPredictor = null,
      renderDimension = 0
    } = {}) {
      const targetTime = now - delayMs;
      const first = this.frames[0];
      const warmingUp = first && targetTime < first.capturedAt && now - first.capturedAt <= delayMs;
      const entry = warmingUp ? first : this.pickFrameForTime(targetTime);
      if (!entry || targetTime - entry.capturedAt > _SyncedVideoBuffer.MAX_FRAME_AGE_MS) {
        this.hideCanvas();
        return false;
      }
      this.ensureCanvasOverlay();
      const maxRenderDim = renderDimension === 0 ? 2560 : Math.max(360, Number(renderDimension) || 1920);
      const scale = Math.min(1, maxRenderDim / Math.max(entry.width, entry.height));
      const targetW = Math.max(1, Math.round(entry.width * scale));
      const targetH = Math.max(1, Math.round(entry.height * scale));
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.lastPainted = null;
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
      const latest = this.analyzedHistory.at(-1);
      if (this.context.isContextLost?.()) {
        this.hideCanvas();
        return false;
      }
      const latestHand = this.handHistory.at(-1)?.hands.length ? this.handHistory.at(-1) : null;
      if (this.isVisibleOnScreen && entry === this.lastPainted && entry.handSample === latestHand) {
        if (entry.analysis === latest || entry.settled) return true;
      }
      this.syncCanvasLayout();
      this.context.drawImage(entry.handle, 0, 0, targetW, targetH);
      const { masks, debugFaces, whiskers } = this.getMasksForTimestamp(entry.capturedAt, motionPredictor);
      if (!(debugOverlay && debugHideMasks)) {
        if (entry.visibilitySample !== latest || !entry.visibleMasks) {
          entry.visibilitySample = latest;
          entry.visibleMasks = this.visibility.filter(entry.handle, masks, entry.width, entry.height);
        }
        const hand = this.handsAt(entry.capturedAt);
        const visible = hand ? hand.filterEyes(entry.visibleMasks) : entry.visibleMasks;
        this.drawMasksOnFrame(visible, targetW, targetH, { maskOpacity, borderFade, irisStyle, irisHeartColor });
        if (whiskerEnabled && whiskers.length > 0) {
          WhiskerRenderer.drawWhiskers(
            this.context,
            hand ? hand.filterWhiskers(whiskers) : whiskers,
            { x: 0, y: 0, width: targetW, height: targetH },
            { whiskerColor, whiskerOpacity }
          );
        }
      }
      if (debugOverlay && debugFaces.length > 0) {
        DebugOverlayRenderer.drawDebugFaces(this.context, debugFaces, { x: 0, y: 0, width: targetW, height: targetH }, {
          showBoxes: debugShowBoxes,
          showFaceMesh: debugShowFaceMesh,
          showEyes: debugShowEyes,
          showIrises: debugShowIrises,
          minLabelY: 0,
          fontSize: 12,
          dotScale: 1
        });
      }
      entry.handSample = latestHand;
      entry.analysis = latest;
      entry.settled = this.analyzedHistory.at(-2)?.capturedAt >= entry.capturedAt && (masks.length > 0 || whiskers.length > 0);
      this.lastPainted = entry;
      this.showCanvas();
      this.pruneConsumedFrames(entry.capturedAt);
      return true;
    }
    /**
     * Computes smoothly interpolated iris masks, cheek whiskers, and debug faces for any buffered frame timestamp.
     * Bridges brief single-frame misses across adjacent non-empty samples to prevent flicker.
     */
    getMasksForTimestamp(timestamp, predictor = null) {
      const history = this.analyzedHistory;
      if (!history.length) return { masks: [], debugFaces: [], whiskers: [] };
      const latest = history.at(-1);
      const age = timestamp - latest.capturedAt;
      if (predictor && age > 0 && age <= _SyncedVideoBuffer.MAX_CARRY_FORWARD_MS && predictor.capturedAt === latest.capturedAt) {
        return {
          masks: predictor.getPredictedMasks(timestamp),
          whiskers: predictor.getPredictedWhiskers(timestamp),
          debugFaces: latest.debugFaces
        };
      }
      let beforeIdx = -1;
      let afterIdx = -1;
      for (let i = 0; i < history.length; i++) {
        if (history[i].capturedAt <= timestamp) beforeIdx = i;
        if (history[i].capturedAt >= timestamp) {
          afterIdx = i;
          break;
        }
      }
      let before = beforeIdx >= 0 ? history[beforeIdx] : null;
      let after = afterIdx >= 0 ? history[afterIdx] : null;
      const isEmpty = (sample) => !sample.eyesHidden && !sample.masks.length && !sample.whiskers?.length && !this.handsAt(sample.capturedAt);
      if (before && isEmpty(before) && after && isEmpty(after)) {
        const prevValid = this.findValidNeighbor(beforeIdx - 1, -1, timestamp, 200);
        const nextValid = this.findValidNeighbor(afterIdx + 1, 1, timestamp, 200);
        if (prevValid && nextValid && nextValid.capturedAt - prevValid.capturedAt <= 260) {
          before = prevValid;
          after = nextValid;
        }
      } else if (before && after && isEmpty(before) && !isEmpty(after)) {
        const prevValid = this.findValidNeighbor(beforeIdx - 1, -1, timestamp, 200);
        if (prevValid && after.capturedAt - prevValid.capturedAt <= 260) before = prevValid;
      } else if (before && after && isEmpty(after) && !isEmpty(before)) {
        const nextValid = this.findValidNeighbor(afterIdx + 1, 1, timestamp, 200);
        if (nextValid && nextValid.capturedAt - before.capturedAt <= 260) after = nextValid;
      }
      if (!before || !after || after.capturedAt - before.capturedAt > 400) {
        if (before && timestamp - before.capturedAt > _SyncedVideoBuffer.MAX_CARRY_FORWARD_MS) before = null;
        if (after && after.capturedAt - timestamp > _SyncedVideoBuffer.MAX_CARRY_FORWARD_MS) after = null;
      }
      if (before && after) {
        if (before === after || after.capturedAt === before.capturedAt) {
          return { masks: before.masks, debugFaces: before.debugFaces, whiskers: before.whiskers ?? [] };
        }
        const alpha = (timestamp - before.capturedAt) / (after.capturedAt - before.capturedAt);
        return {
          masks: this.interpolateMasks(before.masks, after.masks, alpha),
          whiskers: WhiskerGeometry.interpolateList(before.whiskers, after.whiskers, alpha),
          debugFaces: alpha < 0.5 ? before.debugFaces : after.debugFaces
        };
      }
      const nearest = before ?? after;
      return {
        masks: nearest?.masks ?? [],
        whiskers: nearest?.whiskers ?? [],
        debugFaces: nearest?.debugFaces ?? []
      };
    }
    /**
     * Walks backward or forward in analyzedHistory to bridge a single-frame AI miss within maxDeltaMs.
     * Returns null when no non-empty neighboring sample exists close enough to timestamp.
     */
    findValidNeighbor(startIdx, step, timestamp, maxDeltaMs) {
      for (let i = startIdx; i >= 0 && i < this.analyzedHistory.length; i += step) {
        const candidate = this.analyzedHistory[i];
        if (Math.abs(timestamp - candidate.capturedAt) > maxDeltaMs) break;
        if (candidate.eyesHidden || !candidate.masks.length && this.handsAt(candidate.capturedAt)) break;
        if (candidate.masks.length > 0 || (candidate.whiskers?.length ?? 0) > 0) return candidate;
      }
      return null;
    }
    /**
     * Linearly interpolates each iris mask from prevMasks toward its nearest match in nextMasks.
     * Preserves matching eyelid polygons when point counts align.
     */
    interpolateMasks(prevMasks, nextMasks, alpha) {
      if (!prevMasks.length) return alpha > 0.5 ? nextMasks : [];
      if (!nextMasks.length) return alpha < 0.5 ? prevMasks : [];
      const t = Math.min(1, Math.max(0, alpha));
      const matches = matchEyes(prevMasks, nextMasks, _SyncedVideoBuffer.MAX_INTERPOLATION_LINK);
      const usedNext = new Set(matches.values());
      const interpolated = [];
      for (const prev of prevMasks) {
        const next = matches.get(prev);
        if (!next) {
          if (t < 0.5) interpolated.push(prev);
          continue;
        }
        interpolated.push(this.blendEye(prev, next, t));
      }
      for (let i = 0; i < nextMasks.length; i++) {
        if (!usedNext.has(nextMasks[i]) && t >= 0.5) {
          interpolated.push(nextMasks[i]);
        }
      }
      return interpolated;
    }
    blendEye(prev, next, t) {
      const eyelidPolygon = prev.eyelidPolygon.length > 0 && prev.eyelidPolygon.length === next.eyelidPolygon.length ? prev.eyelidPolygon.map(([px, py], idx) => [
        px + (next.eyelidPolygon[idx][0] - px) * t,
        py + (next.eyelidPolygon[idx][1] - py) * t
      ]) : t < 0.5 ? prev.eyelidPolygon : next.eyelidPolygon;
      const scleraRgb = prev.scleraRgb.map((c, idx) => Math.round(c + ((next.scleraRgb[idx] ?? c) - c) * t));
      return new IrisMaskGeometry({
        side: prev.side ?? next.side,
        eyePatch: t < 0.5 ? prev.eyePatch : next.eyePatch,
        cx: prev.cx + (next.cx - prev.cx) * t,
        cy: prev.cy + (next.cy - prev.cy) * t,
        rx: prev.rx + (next.rx - prev.rx) * t,
        ry: prev.ry + (next.ry - prev.ry) * t,
        rotationRad: IrisMaskGeometry.lerpAngleRad(prev.rotationRad, next.rotationRad, t),
        ambientLight: prev.ambientLight + (next.ambientLight - prev.ambientLight) * t,
        scleraRgb,
        glint: IrisMaskGeometry.blendGlint(prev.glint, next.glint, t),
        eyelidPolygon
      });
    }
    /**
     * Round to the nearest frame within half a refresh at 60 Hz. Do not jump across gaps.
     * Returns null until the first frame is due.
     */
    pickFrameForTime(targetTime) {
      if (this.frames.length === 0) return null;
      let chosen = null;
      for (const entry of this.frames) {
        if (entry.capturedAt <= targetTime) {
          chosen = entry;
        } else {
          const ahead = entry.capturedAt - targetTime;
          if (chosen && ahead <= 8.34 && ahead < targetTime - chosen.capturedAt) return entry;
          break;
        }
      }
      return chosen;
    }
    /**
     * Closes and removes frames older than cutoffTime that have already been displayed.
     * Keeps at least the most recent frame so pauses do not blank the buffer prematurely.
     */
    pruneConsumedFrames(cutoffTime) {
      while (this.frames.length > 1 && this.frames[0].capturedAt < cutoffTime) {
        const stale = this.frames.shift();
        stale?.handle?.close();
      }
    }
    /**
     * Draws black contact-lens iris circles clipped to eyelid polygons directly onto the buffered video frame canvas.
     * Delegates opacity and border transparency fade rendering to IrisEyeRenderer.
     */
    drawMasksOnFrame(masks, width, height, renderOptions) {
      IrisEyeRenderer.drawIrisMasks(this.context, masks, { x: 0, y: 0, width, height }, renderOptions);
    }
    /**
     * Creates the sibling overlay <canvas> inside the video's stacking context so player controls stay on top.
     * Uses pointer-events: none and remains hidden until buffered frames are drawn.
     */
    ensureCanvasOverlay() {
      if (this.canvas || !this.video) return;
      const canvas = document.createElement("canvas");
      canvas.setAttribute("data-iris-shield-video", "");
      canvas.style.cssText = "position:absolute;pointer-events:none;background:#000;margin:0;padding:0;border:0;max-width:none;max-height:none;display:none;";
      this.video.parentNode?.insertBefore(canvas, this.video.nextSibling);
      this.canvas = canvas;
      this.context = canvas.getContext("2d", { alpha: false });
      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(() => this.syncCanvasLayout());
        this.resizeObserver.observe(this.video);
      }
    }
    /**
     * Synchronizes the buffered canvas CSS geometry, object-fit, transform, and z-index to the video element.
     * Clips only native browser controls when video.controls is true so custom player overlays stay unobstructed.
     */
    syncCanvasLayout() {
      if (!this.canvas || !this.video?.isConnected) return;
      if (this.canvas.parentNode !== this.video.parentNode) {
        this.video.parentNode?.insertBefore(this.canvas, this.video.nextSibling);
      }
      const cs = getComputedStyle(this.video);
      const st = this.canvas.style;
      st.left = `${this.video.offsetLeft}px`;
      st.top = `${this.video.offsetTop}px`;
      st.width = `${this.video.offsetWidth}px`;
      st.height = `${this.video.offsetHeight}px`;
      st.objectFit = cs.objectFit;
      st.objectPosition = cs.objectPosition;
      st.transform = cs.transform === "none" ? "" : cs.transform;
      st.transformOrigin = cs.transformOrigin;
      st.borderRadius = cs.borderRadius;
      st.zIndex = cs.zIndex === "auto" ? "" : cs.zIndex;
      const usesCustomPlayer = typeof this.video.closest === "function" && Boolean(this.video.closest(".html5-video-player, .video-js, .plyr, .jwplayer"));
      st.clipPath = this.video.controls && !usesCustomPlayer ? "inset(0 0 52px 0)" : "none";
    }
    /**
     * Reveals the buffered video canvas over the video element.
     * Avoids redundant style mutations when already visible.
     */
    showCanvas() {
      if (!this.canvas || this.isVisibleOnScreen) return;
      this.canvas.style.display = "block";
      this.isVisibleOnScreen = true;
    }
    /**
     * Hides the buffered video canvas so the underlying native video frame shows directly.
     * Used when buffer sync is disabled, paused, or cleared after seeking.
     */
    hideCanvas() {
      if (!this.canvas || !this.isVisibleOnScreen) return;
      this.canvas.style.display = "none";
      this.isVisibleOnScreen = false;
    }
    /**
     * Closes buffered ImageBitmaps and hides the sibling canvas while keeping analyzedHistory intact.
     * Used when yielding video surface rendering to an external extension such as SmoothFrames.
     */
    flushFramesOnly() {
      this.capture = null;
      this.lastPainted = null;
      for (const entry of this.frames) {
        entry?.handle?.close();
      }
      this.frames = [];
      this.hideCanvas();
    }
    /**
     * Closes every buffered ImageBitmap and clears history without removing the canvas element.
     * Called on pause, seek, disable, or source change.
     */
    flush() {
      this.flushFramesOnly();
      this.analyzedHistory = [];
      this.handHistory = [];
      this.handCache = null;
    }
    /**
     * Releases all buffered ImageBitmaps, ResizeObserver, and removes the sibling canvas from the DOM.
     * Called when VideoMediaTarget is disposed.
     */
    dispose() {
      this.flush();
      this.surface = this.surfaceContext = null;
      this.resizeObserver?.disconnect();
      this.resizeObserver = null;
      this.canvas?.remove();
      this.canvas = null;
      this.context = null;
    }
  };

  // src/content/ExternalVideoOverlayDetector.js
  var ExternalVideoOverlayDetector = class _ExternalVideoOverlayDetector {
    static OWN_CANVAS_ATTR = "data-iris-shield-video";
    static SMOOTHFRAMES_ATTR = "data-smoothframes";
    static MIN_OVERLAP_RATIO = 0.7;
    static DEFAULT_SMOOTHFRAMES_LAG_MULTIPLIER = 1.85;
    static MIN_SMOOTHFRAMES_DELAY_MS = 25;
    static MAX_SMOOTHFRAMES_DELAY_MS = 130;
    /**
     * Finds an active non-Iris-Shield sibling canvas covering at least 70% of videoElement's screen box.
     * Returns { element, isSmoothFrames } when found, or null when the native video surface is unoccluded.
     */
    static detect(videoElement) {
      if (!videoElement?.parentNode || typeof videoElement.getBoundingClientRect !== "function") {
        return null;
      }
      const candidates = _ExternalVideoOverlayDetector.collectCandidateCanvases(videoElement);
      if (!candidates.length) return null;
      const videoRect = videoElement.getBoundingClientRect();
      if (videoRect.width <= 0 || videoRect.height <= 0) return null;
      for (const canvas of candidates) {
        if (!_ExternalVideoOverlayDetector.isCanvasActive(canvas, videoRect)) continue;
        return {
          element: canvas,
          isSmoothFrames: canvas.hasAttribute(_ExternalVideoOverlayDetector.SMOOTHFRAMES_ATTR)
        };
      }
      return null;
    }
    /**
     * Estimates the display frame lag in milliseconds for an active external video overlay canvas.
     * Matches SmoothFrames' 1.5-to-2 source frame lookahead pipeline while leaving unknown overlays at 0 ms.
     */
    static estimateDelayMs(overlayInfo, frameDurationMs = 33.33) {
      if (!overlayInfo) return 0;
      const explicit = Number(overlayInfo.element?.dataset?.smoothframesDelay);
      if (Number.isFinite(explicit) && explicit >= 0) {
        return Math.min(250, explicit);
      }
      if (!overlayInfo.isSmoothFrames) return 0;
      const fd = Number.isFinite(frameDurationMs) && frameDurationMs > 4 ? frameDurationMs : 33.33;
      return Math.min(
        _ExternalVideoOverlayDetector.MAX_SMOOTHFRAMES_DELAY_MS,
        Math.max(
          _ExternalVideoOverlayDetector.MIN_SMOOTHFRAMES_DELAY_MS,
          fd * _ExternalVideoOverlayDetector.DEFAULT_SMOOTHFRAMES_LAG_MULTIPLIER
        )
      );
    }
    /**
     * Gathers sibling <canvas> elements adjacent to videoElement inside its parent container.
     * Ignores Iris Shield's own buffered canvas so it never mistakes itself for another extension.
     */
    static collectCandidateCanvases(videoElement) {
      const children = videoElement.parentNode?.children;
      if (!children) return [];
      const result = [];
      for (const node of children) {
        if (node === videoElement) continue;
        if (node.tagName === "CANVAS" && !node.hasAttribute(_ExternalVideoOverlayDetector.OWN_CANVAS_ATTR)) {
          result.push(node);
        }
      }
      return result;
    }
    /**
     * Verifies that a candidate canvas is visually displayed, opaque enough to replace video, and overlaps videoElement.
     * Ignores transparent HUD/subtitle canvases so Iris Shield's buffer delay stays active on normal players.
     */
    static isCanvasActive(canvas, videoRect) {
      const isSmoothFrames = canvas.hasAttribute(_ExternalVideoOverlayDetector.SMOOTHFRAMES_ATTR);
      if (typeof getComputedStyle === "function") {
        const style = getComputedStyle(canvas);
        if (style.display === "none" || style.visibility === "hidden" || Number.parseFloat(style.opacity) <= 0.05) {
          return false;
        }
        if (!isSmoothFrames && _ExternalVideoOverlayDetector.isTransparentBackground(style.backgroundColor)) {
          return false;
        }
      } else if (canvas.style?.display === "none") {
        return false;
      }
      if (typeof canvas.getBoundingClientRect !== "function") return true;
      const canvasRect = canvas.getBoundingClientRect();
      if (canvasRect.width <= 0 || canvasRect.height <= 0) return false;
      const overlapW = Math.max(0, Math.min(videoRect.right, canvasRect.right) - Math.max(videoRect.left, canvasRect.left));
      const overlapH = Math.max(0, Math.min(videoRect.bottom, canvasRect.bottom) - Math.max(videoRect.top, canvasRect.top));
      const overlapArea = overlapW * overlapH;
      const videoArea = videoRect.width * videoRect.height;
      return videoArea > 0 && overlapArea / videoArea >= _ExternalVideoOverlayDetector.MIN_OVERLAP_RATIO;
    }
    /**
     * Checks whether a computed CSS backgroundColor is effectively transparent.
     * Ensures non-video HUD canvases do not falsely disable SyncedVideoBuffer.
     */
    static isTransparentBackground(bgColor) {
      const val = String(bgColor ?? "").trim().toLowerCase();
      if (!val || val === "transparent") return true;
      const rgba = /^rgba\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\s*\)$/.exec(val);
      return rgba ? Number.parseFloat(rgba[1]) < 0.5 : false;
    }
  };

  // src/content/VideoMediaTarget.js
  var VideoMediaTarget = class _VideoMediaTarget extends MediaTarget {
    static nextMediaId = 0;
    static ANALYSIS_TIMEOUT_MS = 8e3;
    /**
     * Initializes video tracking state, smoother, motion predictor, ImageBitmap buffer, and audio delay.
     * Never mutates the webpage's video container DOM; OverlayCanvasHost handles all visual output.
     */
    constructor(element, callbacks) {
      super(element, callbacks);
      this.mediaId = `vid-${performance.timeOrigin}-${++_VideoMediaTarget.nextMediaId}`;
      this.smoother = new TemporalIrisSmoother();
      this.motionPredictor = new IrisMotionPredictor(element);
      this.audioDelay = new SyncedAudioDelay(element);
      this.videoBuffer = new SyncedVideoBuffer(element);
      this.isBufferRenderingActive = false;
      this.activeExternalOverlay = null;
      this.sourceFrameDurationMs = 33.33;
      this.lastMediaTime = -1;
      this.lastPresentedFrames = 0;
      this.visibility = new EyeVisibility();
      this.generation = 0;
      this.displayDelay = 0;
      this.lastDisplayAt = 0;
      this.lastInferenceAt = 0;
      this.lastBufferPushAt = -Infinity;
      this.frameHandle = 0;
      this.displayRafId = 0;
      this.usesVideoFrameCallback = typeof element.requestVideoFrameCallback === "function";
      this.isLoopRunning = false;
      this.boundReset = () => {
        this.generation++;
        this.generationStart = performance.now();
        this.lastInferenceAt = -Infinity;
        this.lastBufferPushAt = -Infinity;
        this.presentationTime = null;
        this.externalAt = null;
        this.lastOverlayFrame = null;
        this.lastMediaTime = -1;
        this.lastPresentedFrames = 0;
        this.smoother.reset();
        this.motionPredictor.updateSample([], 0);
        this.motionPredictor.updateWhiskerSample([], 0);
        this.videoBuffer.flush();
        this.useLiveVideo();
        this.applyAnalysisResult([], 0, [], []);
      };
      this.boundStop = () => {
        this.stopLoop();
        this.boundReset();
      };
      this.boundNewSource = () => {
        this.boundStop();
        if (this.isProtected) {
          this.isProtected = false;
          this.captureCanvas.width = 0;
        }
      };
      this.boundTriggerSingle = () => {
        this.boundReset();
        this.requestSingleSample();
        this.ensureLoopRunning();
      };
      this.boundOnPlay = () => this.ensureLoopRunning();
      this.boundOnPauseOrEnd = () => {
        this.boundStop();
        this.requestSingleSample();
      };
    }
    /**
     * Attaches playback/seek/readiness listeners and starts frame sampling if visible and ready.
     * Mutates event listeners on the tracked <video> element.
     */
    start() {
      this.element.addEventListener("play", this.boundOnPlay);
      this.element.addEventListener("playing", this.boundOnPlay);
      this.element.addEventListener("pause", this.boundOnPauseOrEnd);
      this.element.addEventListener("ended", this.boundOnPauseOrEnd);
      this.element.addEventListener("seeking", this.boundReset);
      this.element.addEventListener("emptied", this.boundNewSource);
      this.element.addEventListener("loadstart", this.boundNewSource);
      this.element.addEventListener("error", this.boundStop);
      this.element.addEventListener("waiting", this.boundStop);
      this.element.addEventListener("seeked", this.boundTriggerSingle);
      this.element.addEventListener("loadeddata", this.boundTriggerSingle);
      this.element.addEventListener("loadedmetadata", this.boundTriggerSingle);
      if (this.isVisible) {
        if (!this.element.paused) this.ensureLoopRunning();
        else this.requestSingleSample();
      }
    }
    /**
     * Applies updated buffer-sync, audio-delay, or threshold settings immediately.
     * Flushes buffered frames and bypasses audio delay when buffer sync is turned off.
     */
    refreshForSettingsChange() {
      this.videoBuffer.lastPainted = null;
      const settings = this.callbacks.getSettings();
      if (!settings.videoBufferSync) {
        this.videoBuffer.flush();
        this.useLiveVideo();
      } else if (this.isBufferRenderingActive) {
        this.audioDelay.syncDelay(this.getEffectiveDelayMs(settings));
      }
      this.callbacks.onMasksUpdated(false);
      if (this.isVisible && this.element.paused) {
        this.requestSingleSample();
      }
    }
    /**
     * Detaches all video listeners, releases buffered bitmaps, closes Web Audio nodes, and clears masks.
     * Calls base dispose() to prevent further inference callbacks.
     */
    dispose() {
      this.stopLoop();
      this.element.removeEventListener("play", this.boundOnPlay);
      this.element.removeEventListener("playing", this.boundOnPlay);
      this.element.removeEventListener("pause", this.boundOnPauseOrEnd);
      this.element.removeEventListener("ended", this.boundOnPauseOrEnd);
      this.element.removeEventListener("seeking", this.boundReset);
      this.element.removeEventListener("emptied", this.boundNewSource);
      this.element.removeEventListener("loadstart", this.boundNewSource);
      this.element.removeEventListener("error", this.boundStop);
      this.element.removeEventListener("waiting", this.boundStop);
      this.element.removeEventListener("seeked", this.boundTriggerSingle);
      this.element.removeEventListener("loadeddata", this.boundTriggerSingle);
      this.element.removeEventListener("loadedmetadata", this.boundTriggerSingle);
      this.smoother.reset();
      this.motionPredictor.resetMotion();
      this.videoBuffer.dispose();
      this.audioDelay.dispose();
      this.isBufferRenderingActive = false;
      super.dispose();
    }
    /**
     * Pauses continuous video inference and buffer capture when scrolled out of view.
     * Conserves GPU/CPU resources on pages containing many embedded video players.
     */
    setVisible(visible) {
      super.setVisible(visible);
      if (!visible) {
        this.stopLoop();
        this.boundReset();
        return;
      }
      if (!this.element.paused) {
        this.ensureLoopRunning();
      } else {
        this.requestSingleSample();
      }
    }
    /**
     * Returns intrinsic pixel dimensions of the current video stream.
     * Reads videoWidth and videoHeight from the HTMLVideoElement.
     */
    getIntrinsicSize() {
      return {
        width: this.element.videoWidth || 0,
        height: this.element.videoHeight || 0
      };
    }
    /**
     * Returns the video-specific AI capture resolution configured in Advanced Options.
     * Keeps video inference speed independent from full-detail photo analysis resolution.
     */
    getMaxInferenceDimension() {
      return this.callbacks.getSettings().videoInferenceDimension ?? 640;
    }
    /**
     * Returns false while SyncedVideoBuffer draws delayed frames and masks directly onto its sibling canvas.
     * Prevents OverlayCanvasHost from drawing duplicate masks on top of the buffered video.
     */
    shouldDrawOnOverlayHost() {
      return !this.isBufferRenderingActive;
    }
    /**
     * Toggles whether SyncedVideoBuffer owns frame presentation and notifies OverlayCanvasHost.
     * Triggers an immediate OverlayCanvasHost repaint when switching modes.
     */
    setBufferRenderingActive(active) {
      if (this.isBufferRenderingActive === active) return;
      this.isBufferRenderingActive = active;
      this.callbacks.onMasksUpdated(false);
    }
    // Keep the audio clock independent of per-frame inference jitter.
    getEffectiveDelayMs(settings) {
      return Math.max(80, Math.min(1e3, settings.videoBufferDelayMs ?? 300));
    }
    // OverlayCanvasHost asks for eyes, whiskers and debug geometry on the same tick.
    // Compute one timeline sample so all three stay locked to the same image.
    externalSample(now) {
      if (this.externalAt === now && this.externalOverlay === this.activeExternalOverlay) return this.externalResult;
      const delay = ExternalVideoOverlayDetector.estimateDelayMs(this.activeExternalOverlay, this.sourceFrameDurationMs);
      this.externalAt = now;
      this.externalOverlay = this.activeExternalOverlay;
      this.externalResult = delay > 0 && this.videoBuffer.analyzedHistory.length ? this.videoBuffer.getMasksForTimestamp(
        now - delay,
        this.callbacks.getSettings().motionCompensation ? this.motionPredictor : null
      ) : null;
      const hand = this.externalResult && this.videoBuffer.handsAt(now - delay);
      if (hand) {
        this.externalResult.masks = hand.filterEyes(this.externalResult.masks);
        this.externalResult.whiskers = hand.filterWhiskers(this.externalResult.whiskers);
      }
      return this.externalResult;
    }
    getRenderableMasks(now = performance.now()) {
      if (this.activeExternalOverlay) {
        const synced = this.externalSample(now);
        if (synced) return synced.masks;
        return this.videoBuffer.handsAt(now)?.filterEyes(this.masks) ?? this.masks;
      }
      const enabled = !this.isBufferRenderingActive && !this.element.paused && !this.element.ended && Boolean(this.callbacks.getSettings().motionCompensation);
      if (!this.element.paused && now - this.motionPredictor.capturedAt > IrisMotionPredictor.MAX_STALE_MS) return [];
      const masks = this.motionPredictor.getPredictedMasks(this.presentationTime ?? now, enabled);
      const visible = this.visibility.filter(this.element, masks, this.element.videoWidth, this.element.videoHeight);
      const hand = this.videoBuffer.handsAt(this.element.paused ? this.lastInferenceAt : this.presentationTime ?? now);
      return hand ? hand.filterEyes(visible) : visible;
    }
    /**
     * Returns motion-compensated smoothed whiskers, or timeline-synced whiskers when SmoothFrames is active.
     * Returns exact smoothed whiskers when video playback is paused.
     */
    getRenderableWhiskers(now = performance.now()) {
      if (this.activeExternalOverlay) {
        const synced = this.externalSample(now);
        if (synced) return synced.whiskers;
        return this.videoBuffer.handsAt(now)?.filterWhiskers(this.whiskers) ?? this.whiskers;
      }
      const enabled = !this.isBufferRenderingActive && !this.element.paused && !this.element.ended && Boolean(this.callbacks.getSettings().motionCompensation);
      if (!this.element.paused && now - this.motionPredictor.whiskerCapturedAt > IrisMotionPredictor.MAX_STALE_MS) return [];
      const whiskers = this.motionPredictor.getPredictedWhiskers(this.presentationTime ?? now, enabled);
      const hand = this.videoBuffer.handsAt(this.element.paused ? this.lastInferenceAt : this.presentationTime ?? now);
      return hand ? hand.filterWhiskers(whiskers) : whiskers;
    }
    /**
     * Returns debug face snapshots matching the active external overlay delay or latest frame.
     * Keeps debug overlays visually aligned when SmoothFrames introduces lookahead buffering lag.
     */
    getDebugFaces(now = performance.now()) {
      return this.activeExternalOverlay ? this.externalSample(now)?.debugFaces ?? this.debugFaces : this.debugFaces;
    }
    // Keep the frame and its analysis on one presentation clock. Callback arrival
    // can jitter by a refresh even when the original media timestamps are regular.
    updateSourceFrameCadence(metadata, now = performance.now()) {
      if (!Number.isFinite(metadata?.mediaTime)) return now;
      const rate = this.element.playbackRate || 1;
      const expected = Number.isFinite(metadata.expectedDisplayTime) ? metadata.expectedDisplayTime : now;
      const elapsed = (metadata.mediaTime - this.lastMediaTime) * 1e3 / rate;
      const presented = this.lastPresentedFrames && metadata.presentedFrames > this.lastPresentedFrames ? metadata.presentedFrames - this.lastPresentedFrames : 1;
      const frameMs = elapsed / presented;
      const continuous = this.lastMediaTime >= 0 && elapsed > 0 && elapsed < 250 && this.lastRate === rate;
      if (continuous && frameMs >= 6 && frameMs <= 125) {
        this.sourceFrameDurationMs += (frameMs - this.sourceFrameDurationMs) * 0.2;
      }
      const projected = this.presentationTime + elapsed;
      const drift = expected - projected;
      const stamp = continuous && Math.abs(drift) < 48 ? projected + Math.max(-0.5, Math.min(0.5, drift * 0.035)) : expected;
      this.lastMediaTime = metadata.mediaTime;
      this.lastPresentedFrames = metadata.presentedFrames || 0;
      this.lastRate = rate;
      this.presentationTime = Math.max(stamp, (this.presentationTime ?? -Infinity) + 0.01);
      return this.presentationTime;
    }
    /**
     * Starts the frame-sampling and 60 FPS overlay render loops if visible and playing.
     * Yields audio delay setup when another canvas extension already owns video presentation.
     */
    ensureLoopRunning() {
      if (this.isDisposed || this.isProtected || !this.isVisible || this.isLoopRunning) return;
      if (this.element.paused || this.element.ended) return;
      this.isLoopRunning = true;
      this.activeExternalOverlay = ExternalVideoOverlayDetector.detect(this.element);
      this.scheduleNextTick();
      this.scheduleDisplayTick();
    }
    canBuffer(settings) {
      return settings.videoBufferSync && !this.activeExternalOverlay && !this.isProtected && !this.element.seeking && !this.element.matches(":fullscreen") && document.pictureInPictureElement !== this.element;
    }
    /**
     * Stops capture callbacks and display rAF loop while keeping paused masks visible.
     * Cancels any pending video frame or animation frame handles cleanly.
     */
    stopLoop() {
      this.isLoopRunning = false;
      if (this.frameHandle) {
        if (this.usesVideoFrameCallback && typeof this.element.cancelVideoFrameCallback === "function") {
          this.element.cancelVideoFrameCallback(this.frameHandle);
        } else {
          cancelAnimationFrame(this.frameHandle);
        }
        this.frameHandle = 0;
      }
      if (this.displayRafId) {
        cancelAnimationFrame(this.displayRafId);
        this.displayRafId = 0;
      }
    }
    /**
     * Stops capture and display loops cleanly if the extension context was invalidated after an update.
     * Ensures reloaded scripts never leave frozen delayed canvases covering live video elements.
     */
    disposeIfContextInvalidated() {
      if (typeof chrome !== "undefined" && chrome.runtime && !chrome.runtime.id) {
        this.dispose();
        return true;
      }
      return false;
    }
    /**
     * Schedules the next frame capture callback on requestVideoFrameCallback (or rAF fallback).
     * Skips bitmap buffering when SmoothFrames or another video canvas extension owns the frame surface.
     */
    scheduleNextTick() {
      if (!this.isLoopRunning || this.isDisposed || this.disposeIfContextInvalidated()) return;
      const onTick = (metadata) => {
        this.frameHandle = 0;
        if (!this.isLoopRunning || this.isDisposed || this.disposeIfContextInvalidated()) return;
        const capturedAt = this.updateSourceFrameCadence(metadata);
        this.activeExternalOverlay = ExternalVideoOverlayDetector.detect(this.element);
        const settings = this.callbacks.getSettings();
        const ready = this.element.readyState >= 2 && !this.element.seeking && this.hasAnalyzableSize();
        if (ready && this.canBuffer(settings)) {
          const minPushGap = this.getEffectiveDelayMs(settings) / (SyncedVideoBuffer.MAX_BUFFER_FRAMES - 3);
          if (capturedAt - this.lastBufferPushAt >= minPushGap) {
            this.lastBufferPushAt = capturedAt;
            this.videoBuffer.pushCurrentFrame(capturedAt, settings.videoRenderDimension).catch((error) => {
              if (!this.isDisposed && error?.name === "SecurityError") this.markProtectedStream();
            });
          }
        }
        if (ready) this.sampleCurrentFrameIfDue(capturedAt, true);
        if (this.isLoopRunning && !this.isDisposed && !this.element.paused && !this.element.ended) {
          this.scheduleNextTick();
        } else {
          this.isLoopRunning = false;
        }
      };
      if (this.usesVideoFrameCallback) {
        this.frameHandle = this.element.requestVideoFrameCallback((_now, metadata) => {
          onTick(metadata);
        });
      } else {
        this.frameHandle = requestAnimationFrame(() => {
          onTick(null);
        });
      }
    }
    useLiveVideo() {
      this.missingSince = null;
      this.displayDelay = 0;
      this.lastDisplayAt = 0;
      if (this.videoBuffer.frames?.length || this.videoBuffer.capture) this.videoBuffer.flushFramesOnly();
      this.videoBuffer.hideCanvas();
      this.audioDelay.bypass();
      this.setBufferRenderingActive(false);
    }
    // Start at the configured delay. Only slew video for a manual slider change.
    advanceDelay(now, desired) {
      if (this.lastDisplayAt === 0) this.displayDelay = desired;
      const elapsed = this.lastDisplayAt ? Math.max(0, now - this.lastDisplayAt) : 0;
      this.lastDisplayAt = now;
      const step = Math.min(12, elapsed * 0.2);
      this.displayDelay += Math.max(-step, Math.min(step, desired - this.displayDelay));
      return this.displayDelay;
    }
    /**
     * Schedules smooth 60 FPS Shadow-DOM repaints during playback for buffer sync or motion prediction.
     * Ensures delayed video frames and predicted iris circles animate smoothly between inferences.
     */
    scheduleDisplayTick() {
      if (!this.isLoopRunning || this.isDisposed || this.displayRafId || this.disposeIfContextInvalidated()) return;
      this.displayRafId = requestAnimationFrame((now) => {
        this.displayRafId = 0;
        if (!this.isLoopRunning || this.isDisposed || this.disposeIfContextInvalidated()) return;
        this.activeExternalOverlay = ExternalVideoOverlayDetector.detect(this.element);
        const settings = this.callbacks.getSettings();
        const canUseBuffer = this.canBuffer(settings);
        let rendered = false;
        if (canUseBuffer) {
          const delayMs = this.advanceDelay(now, this.getEffectiveDelayMs(settings));
          try {
            rendered = this.videoBuffer.renderDelayedFrame(now, delayMs, {
              motionPredictor: settings.motionCompensation ? this.motionPredictor : null,
              maskOpacity: settings.maskOpacity,
              borderFade: settings.irisEdgeFade,
              irisStyle: settings.irisStyle,
              irisHeartColor: settings.irisHeartColor,
              whiskerEnabled: settings.whiskerEnabled,
              whiskerColor: settings.whiskerColor,
              whiskerOpacity: settings.whiskerOpacity,
              debugOverlay: settings.debugOverlay,
              debugShowBoxes: settings.debugShowBoxes,
              debugShowFaceMesh: settings.debugShowFaceMesh,
              debugShowEyes: settings.debugShowEyes,
              debugShowIrises: settings.debugShowIrises,
              debugHideMasks: settings.debugHideMasks,
              renderDimension: settings.videoRenderDimension
            });
          } catch {
            this.videoBuffer.flush();
          }
        }
        if (rendered) {
          this.missingSince = null;
          if (!this.isBufferRenderingActive) this.audioDelay.syncDelay(this.getEffectiveDelayMs(settings));
          this.setBufferRenderingActive(true);
        } else {
          if (canUseBuffer) {
            this.videoBuffer.hideCanvas();
            this.missingSince ??= now;
            if (now - this.missingSince > 900) this.audioDelay.bypass();
            this.setBufferRenderingActive(false);
          } else {
            this.useLiveVideo();
          }
          const frame = this.presentationTime ?? now;
          if (this.activeExternalOverlay || frame !== this.lastOverlayFrame && (this.masks?.length || this.whiskers?.length || this.debugFaces?.length)) {
            this.lastOverlayFrame = frame;
            if (this.callbacks.paintVideoFrame) this.callbacks.paintVideoFrame(now);
            else this.callbacks.onMasksUpdated(false);
          }
        }
        if (this.isLoopRunning && !this.isDisposed && !this.element.paused && !this.element.ended) {
          this.scheduleDisplayTick();
        }
      });
    }
    /**
     * Runs one-off frame analysis on paused, loaded, or freshly seeked visible videos.
     * Ensures paused video frames still receive accurate iris masks.
     */
    async requestSingleSample() {
      if (this.isDisposed || this.isProtected || !this.isVisible) return;
      this.lastInferenceAt = -Infinity;
      await this.sampleCurrentFrameIfDue();
    }
    /**
     * Captures and analyzes the current video frame when throttling and readiness conditions are met.
     * Feeds TemporalIrisSmoother, IrisMotionPredictor, and SyncedVideoBuffer with exact timestamps.
     */
    async sampleCurrentFrameIfDue(capturedAt = performance.now(), sizeChecked = false) {
      if (this.isDisposed || this.isProtected || this.isAnalyzing || !this.isVisible) return;
      if (this.element.seeking || this.element.readyState < 2 || !sizeChecked && !this.hasAnalyzableSize()) return;
      const intervalMs = this.callbacks.getSettings().videoIntervalMs ?? 16;
      if (capturedAt - this.lastInferenceAt + 0.5 < intervalMs) return;
      const generation = this.generation;
      this.isAnalyzing = true;
      this.lastInferenceAt = capturedAt;
      let timer;
      try {
        const queued = this.videoBuffer?.frames.at(-1);
        const source = queued?.capturedAt === capturedAt ? queued.handle : this.element;
        const dataUrl = await this.captureElementAsDataUrl(true, source);
        if (!dataUrl || this.isDisposed || generation !== this.generation) return;
        const analysis = this.callbacks.analyzeFrame(dataUrl, {
          mediaId: this.mediaId,
          capturedAt,
          paused: this.element.paused,
          maxInferenceDimension: this.getMaxInferenceDimension()
        });
        const timeout = new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("Video analysis timeout")), _VideoMediaTarget.ANALYSIS_TIMEOUT_MS);
        });
        const { masks, whiskers = [], femaleFaceCount, debugFaces, superseded, handSample } = await Promise.race([analysis, timeout]);
        if (!superseded && !this.isDisposed && !this.isProtected && generation === this.generation) {
          if (handSample && handSample.capturedAt >= (this.generationStart ?? 0)) this.videoBuffer.attachHands(handSample);
          const covered = !femaleFaceCount && this.videoBuffer.handsAt(capturedAt);
          if (covered) this.smoother.reset();
          const eyesHidden = !masks.length && (femaleFaceCount > 0 || Boolean(covered));
          this.videoBuffer.attachAnalysisResult(capturedAt, masks, debugFaces, whiskers, eyesHidden);
          const delayed = this.isBufferRenderingActive || this.activeExternalOverlay?.isSmoothFrames;
          const smoothed = delayed ? masks : this.smoother.update(masks, capturedAt, eyesHidden);
          const smoothedWhiskers = delayed ? whiskers : this.smoother.updateWhiskers(whiskers, capturedAt);
          this.motionPredictor.updateSample(smoothed, capturedAt);
          this.motionPredictor.updateWhiskerSample(smoothedWhiskers, capturedAt);
          this.applyAnalysisResult(smoothed, femaleFaceCount, debugFaces, smoothedWhiskers);
        }
      } catch (error) {
        if (this.isDisposed || generation !== this.generation) return;
        if (error?.name === "SecurityError") this.markProtectedStream();
        else this.lastInferenceAt = performance.now() + 500;
      } finally {
        clearTimeout(timer);
        this.isAnalyzing = false;
        if (generation !== this.generation && this.element.paused) this.requestSingleSample();
      }
    }
    /**
     * Marks a cross-origin or DRM-protected video stream as protected and releases buffer resources.
     * Restores native audio and stops inference cleanly without breaking video playback.
     */
    markProtectedStream() {
      this.isProtected = true;
      this.stopLoop();
      this.smoother.reset();
      this.motionPredictor.resetMotion();
      this.videoBuffer.dispose();
      this.audioDelay.bypass();
      this.setBufferRenderingActive(false);
      this.applyAnalysisResult([], 0, [], []);
    }
  };

  // src/content/MediaObserver.js
  var MediaObserver = class _MediaObserver {
    static RESCAN_INTERVAL_MS = 1e4;
    static VIEWPORT_MARGIN_PX = 150;
    /**
     * Initializes target registry, shadow root observer cache, and lifecycle callbacks.
     * Uses direct bounding-box visibility checks instead of IntersectionObserver so occluded/iframe media never stalls.
     */
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.targets = /* @__PURE__ */ new Map();
      this.shadowObservers = /* @__PURE__ */ new WeakMap();
      this.activeShadowObservers = /* @__PURE__ */ new Set();
      this.mutationObserver = null;
      this.rescanTimer = 0;
      this.visibilityRaf = 0;
      this.boundScheduleVisibility = () => this.scheduleVisibilitySync();
    }
    /**
     * Starts observing existing and future <img> and <video> elements within document.documentElement.
     * Performs immediate viewport visibility sync plus periodic rescanning for dynamic SPAs and players.
     */
    start() {
      if (this.mutationObserver) return;
      this.mutationObserver = this.createMutationObserver();
      this.scanSubtree(document.body ?? document.documentElement);
      this.mutationObserver.observe(document.documentElement, { childList: true, subtree: true });
      window.addEventListener("scroll", this.boundScheduleVisibility, { capture: true, passive: true });
      window.addEventListener("resize", this.boundScheduleVisibility, { passive: true });
      this.rescanTimer = window.setInterval(() => {
        this.scanSubtree(document.body ?? document.documentElement);
        this.pruneDisconnectedTargets();
        this.syncAllVisibility();
      }, _MediaObserver.RESCAN_INTERVAL_MS);
      this.syncAllVisibility();
      this.callbacks.onMasksUpdated();
    }
    /**
     * Creates a MutationObserver that registers added media and disposes removed elements.
     * Shared between documentElement and any discovered open shadowRoot subtrees.
     */
    createMutationObserver() {
      return new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          for (const node of mutation.addedNodes) {
            this.scanSubtree(node);
          }
          for (const node of mutation.removedNodes) {
            this.removeSubtree(node);
          }
        }
        this.scheduleVisibilitySync();
      });
    }
    /**
     * Stops all DOM observers, timers, and scroll listeners, and disposes every tracked MediaTarget.
     * Frees listeners and clears cached masks when disabled or paused on the current site.
     */
    stop() {
      this.mutationObserver?.disconnect();
      this.mutationObserver = null;
      for (const observer of this.activeShadowObservers) {
        observer.disconnect();
      }
      this.activeShadowObservers.clear();
      this.shadowObservers = /* @__PURE__ */ new WeakMap();
      if (this.rescanTimer) {
        clearInterval(this.rescanTimer);
        this.rescanTimer = 0;
      }
      if (this.visibilityRaf) {
        cancelAnimationFrame(this.visibilityRaf);
        this.visibilityRaf = 0;
      }
      window.removeEventListener("scroll", this.boundScheduleVisibility, { capture: true });
      window.removeEventListener("resize", this.boundScheduleVisibility);
      for (const target of this.targets.values()) {
        target.dispose();
      }
      this.targets.clear();
    }
    /**
     * Returns an array of all currently tracked MediaTarget instances.
     * Used by OverlayCanvasHost and ContentController to draw masks and aggregate stats.
     */
    getTargets() {
      return Array.from(this.targets.values());
    }
    /**
     * Coalesces scroll/resize visibility checks into a single requestAnimationFrame pass.
     * Prevents redundant getBoundingClientRect calls during rapid scrolling.
     */
    scheduleVisibilitySync() {
      if (this.visibilityRaf) return;
      this.visibilityRaf = requestAnimationFrame(() => {
        this.visibilityRaf = 0;
        this.syncAllVisibility();
      });
    }
    /**
     * Updates visibility state on all tracked targets based on their current viewport bounding boxes.
     * Avoids IntersectionObserver stalls in occluded tabs, transformed players, or nested iframes.
     */
    syncAllVisibility() {
      for (const target of this.targets.values()) {
        if (!target.element.isConnected) continue;
        const visible = this.isElementNearViewport(target.element);
        if (visible !== target.isVisible) {
          target.setVisible(visible);
        }
      }
    }
    /**
     * Checks whether an element has non-zero layout dimensions and lies within the viewport plus margin.
     * Pure geometry check replacing async IntersectionObserver callbacks.
     */
    isElementNearViewport(element) {
      const rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      const margin = _MediaObserver.VIEWPORT_MARGIN_PX;
      const viewW = window.innerWidth || document.documentElement.clientWidth || 0;
      const viewH = window.innerHeight || document.documentElement.clientHeight || 0;
      return rect.bottom >= -margin && rect.top <= viewH + margin && rect.right >= -margin && rect.left <= viewW + margin;
    }
    /**
     * Disposes and removes targets whose DOM elements have been detached outside MutationObserver scope.
     * Keeps tracked target memory bounded during SPA route transitions.
     */
    pruneDisconnectedTargets() {
      for (const [element, target] of this.targets.entries()) {
        if (element.isConnected) continue;
        target.dispose();
        this.targets.delete(element);
        this.callbacks.onMasksUpdated();
      }
    }
    /**
     * Walks an added DOM subtree and any open Shadow DOM roots to register <img> and <video> elements.
     * Ignores non-element nodes such as text and comment nodes.
     */
    scanSubtree(rootNode) {
      if (!rootNode) return;
      if (rootNode instanceof ShadowRoot) {
        this.observeShadowRoot(rootNode);
        for (const child of rootNode.children) {
          this.scanSubtree(child);
        }
        return;
      }
      if (!(rootNode instanceof Element)) return;
      if (rootNode.matches("img, video")) this.registerElement(rootNode);
      if (rootNode.shadowRoot) this.scanSubtree(rootNode.shadowRoot);
      const descendants = rootNode.querySelectorAll("*");
      for (const el of descendants) {
        if (el.matches("img, video")) this.registerElement(el);
        if (el.shadowRoot) this.scanSubtree(el.shadowRoot);
      }
    }
    /**
     * Attaches a MutationObserver to an open ShadowRoot once so dynamically inserted media inside components is tracked.
     * Uses a WeakMap to avoid duplicate observers on the same shadowRoot.
     */
    observeShadowRoot(shadowRoot) {
      if (this.shadowObservers.has(shadowRoot)) return;
      const observer = this.createMutationObserver();
      observer.observe(shadowRoot, { childList: true, subtree: true });
      this.shadowObservers.set(shadowRoot, observer);
      this.activeShadowObservers.add(observer);
    }
    /**
     * Walks a removed DOM subtree to dispose and unregister detached <img> and <video> elements.
     * Prevents memory leaks and ghost masks on single-page apps and infinite scrolls.
     */
    removeSubtree(rootNode) {
      if (!(rootNode instanceof Element)) return;
      if (rootNode.matches("img, video")) this.unregisterElement(rootNode);
      const descendants = rootNode.querySelectorAll("img, video");
      for (const el of descendants) {
        this.unregisterElement(el);
      }
    }
    /**
     * Instantiates the appropriate MediaTarget subclass for an <img> or <video> element.
     * Immediately evaluates viewport visibility and starts element lifecycle tracking.
     */
    registerElement(element) {
      if (this.targets.has(element)) return;
      const target = element instanceof HTMLVideoElement ? new VideoMediaTarget(element, this.callbacks) : new ImageMediaTarget(element, this.callbacks);
      this.targets.set(element, target);
      target.setVisible(this.isElementNearViewport(element));
      target.start();
      this.callbacks.onMasksUpdated();
    }
    /**
     * Unregisters and disposes a removed media element and notifies the overlay renderer.
     * Cleans up target resources immediately upon DOM removal.
     */
    unregisterElement(element) {
      const target = this.targets.get(element);
      if (!target) return;
      target.dispose();
      this.targets.delete(element);
      this.callbacks.onMasksUpdated();
    }
  };

  // src/content/MediaCoordinateMapper.js
  var MediaCoordinateMapper = class {
    /**
     * Computes the rendered media content rectangle inside an element's bounding box.
     * Accounts for object-fit (fill, contain, cover, none, scale-down) and percentage object-position.
     */
    computeContentRect(elementRect, naturalWidth, naturalHeight, objectFit = "fill", objectPosition = "50% 50%") {
      const { left, top, width, height } = elementRect;
      if (!width || !height || !naturalWidth || !naturalHeight || objectFit === "fill") {
        return { x: left, y: top, width, height };
      }
      const fitResolvers = {
        contain: () => {
          const scale = Math.min(width / naturalWidth, height / naturalHeight);
          return { contentWidth: naturalWidth * scale, contentHeight: naturalHeight * scale };
        },
        cover: () => {
          const scale = Math.max(width / naturalWidth, height / naturalHeight);
          return { contentWidth: naturalWidth * scale, contentHeight: naturalHeight * scale };
        },
        none: () => ({ contentWidth: naturalWidth, contentHeight: naturalHeight }),
        "scale-down": () => {
          const scale = Math.min(1, width / naturalWidth, height / naturalHeight);
          return { contentWidth: naturalWidth * scale, contentHeight: naturalHeight * scale };
        }
      };
      const resolveSize = fitResolvers[objectFit] ?? fitResolvers.fill;
      if (!fitResolvers[objectFit]) return { x: left, y: top, width, height };
      const { contentWidth, contentHeight } = resolveSize();
      const [posX, posY] = this.parseObjectPosition(objectPosition, width - contentWidth, height - contentHeight);
      return {
        x: left + posX,
        y: top + posY,
        width: contentWidth,
        height: contentHeight
      };
    }
    /**
     * Parses computed CSS object-position values (percentages, keywords, or px) into pixel offsets.
     * Falls back to centered alignment when unknown CSS units are encountered.
     */
    parseObjectPosition(objectPosition, slackX = 0, slackY = 0) {
      const keywordMap = { left: 0, top: 0, center: 0.5, right: 1, bottom: 1 };
      const tokens = String(objectPosition ?? "50% 50%").trim().split(/\s+/);
      const parseToken = (token, slack) => {
        if (!token) return slack * 0.5;
        if (token in keywordMap) return slack * keywordMap[token];
        if (token.endsWith("%")) {
          const val = Number.parseFloat(token);
          return Number.isFinite(val) ? slack * (val / 100) : slack * 0.5;
        }
        if (token.endsWith("px")) {
          const px = Number.parseFloat(token);
          return Number.isFinite(px) ? px : slack * 0.5;
        }
        return slack * 0.5;
      };
      return [parseToken(tokens[0], slackX), parseToken(tokens[1] ?? tokens[0], slackY)];
    }
    /**
     * Maps an IrisMaskGeometry instance to viewport pixel coordinates for a DOM media element.
     * Reads element bounding rect and computed object-fit styles without modifying the DOM.
     */
    mapGeometryToViewport(geometry, elementRect, naturalWidth, naturalHeight, computedStyle) {
      const contentRect = this.computeContentRect(
        elementRect,
        naturalWidth,
        naturalHeight,
        computedStyle?.objectFit ?? "fill",
        computedStyle?.objectPosition ?? "50% 50%"
      );
      return geometry.toRenderRectPixels(contentRect);
    }
  };

  // src/content/OverlayCanvasHost.js
  var OverlayCanvasHost = class _OverlayCanvasHost {
    static HOST_TAG = "iris-shield-overlay";
    /**
     * Initializes the overlay host with a coordinate mapper and pending animation frame state.
     * Defers DOM mounting until mount() is called by ContentController.
     */
    constructor(mapper = new MediaCoordinateMapper()) {
      this.mapper = mapper;
      this.hostElement = null;
      this.shadowRoot = null;
      this.canvas = null;
      this.context = null;
      this.rafId = 0;
      this.activeTargetsProvider = () => [];
      this.settingsProvider = () => ({ maskOpacity: 1, debugOverlay: false });
      this.boundSchedule = () => this.scheduleRender();
    }
    /**
     * Mounts a closed Shadow DOM overlay canvas onto document.documentElement and attaches viewport listeners.
     * Uses pointer-events: none so page clicks, hovers, and video player controls stay unaffected.
     */
    mount(activeTargetsProvider, settingsProvider = () => ({ maskOpacity: 1, debugOverlay: false })) {
      this.activeTargetsProvider = activeTargetsProvider;
      this.settingsProvider = settingsProvider;
      if (this.hostElement) return;
      const host = document.createElement(_OverlayCanvasHost.HOST_TAG);
      host.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646;margin:0;padding:0;border:0;";
      const shadow = host.attachShadow({ mode: "closed" });
      const style = document.createElement("style");
      style.textContent = `
      /* [:host] - Non-interactive full-viewport container for iris masks */
      :host {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 2147483646;
      }
      /* [canvas] - Full-viewport crisp drawing surface aligned to CSS pixels */
      canvas {
        display: block;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
    `;
      const canvas = document.createElement("canvas");
      shadow.append(style, canvas);
      (document.documentElement ?? document.body).appendChild(host);
      this.hostElement = host;
      this.shadowRoot = shadow;
      this.canvas = canvas;
      this.context = canvas.getContext("2d");
      this.resizeCanvas();
      window.addEventListener("scroll", this.boundSchedule, { capture: true, passive: true });
      window.addEventListener("resize", this.boundSchedule, { passive: true });
    }
    /**
     * Removes the Shadow DOM overlay host and detaches scroll/resize listeners from window.
     * Clears pending animation frames when the extension is disabled or paused on a site.
     */
    unmount() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      window.removeEventListener("scroll", this.boundSchedule, { capture: true });
      window.removeEventListener("resize", this.boundSchedule);
      this.hostElement?.remove();
      this.hostElement = null;
      this.shadowRoot = null;
      this.canvas = null;
      this.context = null;
    }
    /**
     * Coalesces multiple render triggers into a single requestAnimationFrame repaint.
     * Prevents redundant canvas clears during rapid scrolling or video frame callbacks.
     */
    scheduleRender() {
      if (!this.canvas || this.rafId) return;
      this.rafId = requestAnimationFrame((now) => {
        this.rafId = 0;
        this.paintVideoFrame(now);
      });
    }
    // The player is already in rAF. Scheduling another rAF here costs a refresh.
    paintVideoFrame(now) {
      if (!this.canvas || this.paintedAt === now) return;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = 0;
      this.paintedAt = now;
      this.render(now);
    }
    /**
     * Synchronizes backing canvas resolution to window.devicePixelRatio for sharp iris edges.
     * Resizes the canvas only when viewport dimensions or DPR actually change.
     */
    resizeCanvas() {
      if (!this.canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetWidth = Math.max(1, Math.round(window.innerWidth * dpr));
      const targetHeight = Math.max(1, Math.round(window.innerHeight * dpr));
      if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
        this.canvas.width = targetWidth;
        this.canvas.height = targetHeight;
      }
      this.context?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    /**
     * Clears the overlay canvas and draws black iris circles and optional debug boxes for visible media.
     * Clips drawings strictly inside each media element's viewport bounding rectangle.
     */
    render(now = performance.now()) {
      if (!this.context || !this.canvas) return;
      this.resizeCanvas();
      const ctx = this.context;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const settings = this.settingsProvider();
      const {
        maskOpacity = 1,
        irisEdgeFade = 0.35,
        irisStyle = "black",
        irisHeartColor = "#ff4d8d",
        whiskerEnabled = false,
        whiskerColor = "#1c1917",
        whiskerOpacity = 0.85,
        debugOverlay = false,
        debugShowBoxes = true,
        debugShowFaceMesh = true,
        debugShowEyes = true,
        debugShowIrises = true,
        debugHideMasks = false
      } = settings;
      const hideMasksForDebug = Boolean(debugOverlay && debugHideMasks);
      const targets = this.activeTargetsProvider();
      for (const target of targets) {
        if (!target.isVisible || !target.shouldDrawOnOverlayHost()) continue;
        const renderMasks = hideMasksForDebug ? [] : target.getRenderableMasks(now);
        const renderWhiskers = !hideMasksForDebug && whiskerEnabled ? target.getRenderableWhiskers(now) : [];
        const renderDebugFaces = debugOverlay ? target.getDebugFaces(now) : [];
        const hasContent = renderMasks.length > 0 || renderWhiskers.length > 0 || renderDebugFaces.length > 0;
        if (!hasContent) continue;
        const rect = target.element.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) continue;
        const { width: naturalWidth, height: naturalHeight } = target.getIntrinsicSize();
        if (!naturalWidth || !naturalHeight) continue;
        const computedStyle = getComputedStyle(target.element);
        const contentRect = this.mapper.computeContentRect(
          rect,
          naturalWidth,
          naturalHeight,
          computedStyle.objectFit ?? "fill",
          computedStyle.objectPosition ?? "50% 50%"
        );
        if (renderMasks.length > 0 || renderWhiskers.length > 0) {
          this.drawTargetMasks(ctx, renderMasks, renderWhiskers, rect, contentRect, {
            maskOpacity,
            borderFade: irisEdgeFade,
            irisStyle,
            irisHeartColor,
            whiskerColor,
            whiskerOpacity
          });
        }
        if (renderDebugFaces.length > 0) {
          this.drawDebugBoxes(ctx, renderDebugFaces, rect, contentRect, {
            showBoxes: debugShowBoxes,
            showFaceMesh: debugShowFaceMesh,
            showEyes: debugShowEyes,
            showIrises: debugShowIrises
          });
        }
      }
    }
    /**
     * Draws all iris masks and cheek whiskers for one media element clipped to its viewport box.
     * Delegates eye painting to IrisEyeRenderer and cheek stroke painting to WhiskerRenderer.
     */
    drawTargetMasks(ctx, masks, whiskers, rect, contentRect, renderOptions) {
      if (!masks.length && !whiskers.length) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.left, rect.top, rect.width, rect.height);
      ctx.clip();
      if (masks.length > 0) {
        IrisEyeRenderer.drawIrisMasks(ctx, masks, contentRect, renderOptions);
      }
      if (whiskers.length > 0) {
        WhiskerRenderer.drawWhiskers(ctx, whiskers, contentRect, renderOptions);
      }
      ctx.restore();
    }
    /**
     * Draws enabled diagnostic boxes and AI landmark layers clipped strictly inside the media rectangle.
     * Delegates rendering to DebugOverlayRenderer so live overlays match buffered video frames.
     */
    drawDebugBoxes(ctx, debugFaces, rect, contentRect, layerOptions) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.left, rect.top, rect.width, rect.height);
      ctx.clip();
      DebugOverlayRenderer.drawDebugFaces(ctx, debugFaces, contentRect, {
        ...layerOptions,
        minLabelY: rect.top,
        fontSize: 11,
        dotScale: 1
      });
      ctx.restore();
    }
  };

  // src/content/ContentController.js
  var ContentController = class _ContentController {
    static STATS_THROTTLE_MS = 250;
    /**
     * Initializes settings state, overlay host, media observer, and IPC helper bindings.
     * Defers DOM attachment until start() confirms the extension is active on this hostname.
     */
    constructor() {
      this.settings = new ExtensionSettings();
      this.overlayHost = new OverlayCanvasHost();
      this.isActive = false;
      this.activationEpoch = 0;
      this.syncQueue = Promise.resolve();
      this.statsTimer = 0;
      this.lastError = "";
      this.offscreenReadyPromise = null;
      this.mediaObserver = new MediaObserver({
        analyzeFrame: (dataUrl, options) => this.analyzeFrame(dataUrl, options),
        fetchCrossOriginImage: (imageUrl) => this.fetchCrossOriginImage(imageUrl),
        paintVideoFrame: (now) => this.overlayHost.paintVideoFrame(now),
        onMasksUpdated: (syncStats, repaint) => this.handleMasksUpdated(syncStats, repaint),
        getSettings: () => this.settings
      });
    }
    /**
     * Loads persisted settings, activates masking if enabled for the host, and subscribes to setting changes.
     * Serializes rapid enable/disable toggles so observer start and stop calls never interleave.
     */
    async start() {
      this.settings = await ExtensionSettings.loadFromStorage();
      await this.enqueueSync(() => this.syncActiveState());
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== "local" || !changes[ExtensionSettings.STORAGE_KEY]) return;
        const rawNext = changes[ExtensionSettings.STORAGE_KEY].newValue ?? {};
        this.enqueueSync(async () => {
          this.settings = new ExtensionSettings(rawNext);
          const toggled = await this.syncActiveState();
          if (!toggled && this.isActive) {
            this.overlayHost.scheduleRender();
            for (const target of this.mediaObserver.getTargets()) {
              target.refreshForSettingsChange();
            }
          }
        });
      });
    }
    /**
     * Serializes async state transitions onto a single FIFO promise chain.
     * Ignores individual errors so subsequent setting updates continue reliably.
     */
    enqueueSync(work) {
      const next = this.syncQueue.then(() => work());
      this.syncQueue = next.catch(() => {
      });
      return next;
    }
    /**
     * Removes orphaned Iris Shield video canvases and overlay hosts left behind by prior extension reloads.
     * Keeps active overlays belonging to the current OverlayCanvasHost intact.
     */
    cleanupOrphanOverlays() {
      if (typeof document === "undefined") return;
      for (const el of document.querySelectorAll("canvas[data-iris-shield-video], iris-shield-overlay")) {
        if (el !== this.overlayHost.hostElement) {
          el.remove();
        }
      }
    }
    /**
     * Enables or disables the overlay host and media observer immediately based on current site settings.
     * Increments activationEpoch so stale in-flight offscreen responses are ignored safely.
     */
    async syncActiveState() {
      const shouldBeActive = this.settings.isActiveForHost(window.location.hostname);
      if (shouldBeActive === this.isActive) return false;
      this.isActive = shouldBeActive;
      this.activationEpoch += 1;
      if (shouldBeActive) {
        this.cleanupOrphanOverlays();
        this.overlayHost.mount(
          () => this.mediaObserver.getTargets(),
          () => this.settings
        );
        this.mediaObserver.start();
        this.overlayHost.scheduleRender();
        this.ensureOffscreenReady().catch((error) => {
          this.lastError = error?.message ?? "Analyse-engine kon niet starten";
          this.reportTabStats();
        });
      } else {
        this.mediaObserver.stop();
        this.overlayHost.unmount();
        this.offscreenReadyPromise = null;
        await this.reportTabStats();
      }
      return true;
    }
    /**
     * Requests BackgroundService to ensure the singleton offscreen inference document is ready.
     * Shares one pending readiness promise across concurrent frame requests and resets on failure.
     */
    async ensureOffscreenReady() {
      if (this.offscreenReadyPromise) return this.offscreenReadyPromise;
      this.offscreenReadyPromise = (async () => {
        const response = await chrome.runtime.sendMessage(
          MessageProtocol.createMessage(MessageProtocol.TARGETS.BACKGROUND, MessageProtocol.TYPES.ENSURE_OFFSCREEN)
        );
        if (!response?.ok) {
          throw new Error(response?.error ?? "Kan analyse-engine niet starten");
        }
      })();
      try {
        await this.offscreenReadyPromise;
      } catch (error) {
        this.offscreenReadyPromise = null;
        throw error;
      }
    }
    /**
     * Sends a captured frame data URL plus tuning options to the offscreen analyzer.
     * Ensures offscreen readiness, retries once if the offscreen document restarted, and records diagnostics.
     */
    async analyzeFrame(dataUrl, { mediaId = "", maxInferenceDimension, capturedAt, paused } = {}) {
      if (typeof chrome !== "undefined" && chrome.runtime && !chrome.runtime.id) {
        this.mediaObserver.stop();
        this.overlayHost.unmount();
        return { masks: [], whiskers: [], femaleFaceCount: 0, debugFaces: [], superseded: true };
      }
      const epoch = this.activationEpoch;
      await this.ensureOffscreenReady();
      if (!this.isActive || epoch !== this.activationEpoch) {
        return { masks: [], whiskers: [], femaleFaceCount: 0, debugFaces: [], superseded: true };
      }
      const payload = MessageProtocol.createMessage(
        MessageProtocol.TARGETS.OFFSCREEN,
        MessageProtocol.TYPES.ANALYZE_FRAME,
        {
          dataUrl,
          mediaId,
          capturedAt,
          paused,
          fastVideoTracking: this.settings.fastVideoTracking,
          minFemaleConfidence: this.settings.minFemaleConfidence,
          faceDetectorConfidence: this.settings.faceDetectorConfidence,
          maskMode: this.settings.maskMode,
          irisScale: this.settings.irisScale,
          irisRoundness: this.settings.irisRoundness,
          clipToEyelids: this.settings.clipToEyelids,
          eyelidMargin: this.settings.eyelidMargin,
          whiskerEnabled: this.settings.whiskerEnabled,
          whiskerScale: this.settings.whiskerScale,
          whiskerOffsetX: this.settings.whiskerOffsetX,
          whiskerOffsetY: this.settings.whiskerOffsetY,
          whiskerAngle: this.settings.whiskerAngle,
          maxInferenceDimension: maxInferenceDimension ?? this.settings.maxInferenceDimension,
          backend: this.settings.backend,
          debugOverlay: this.settings.debugOverlay
        }
      );
      let response;
      try {
        response = await chrome.runtime.sendMessage(payload);
      } catch {
        response = null;
      }
      if (!response && this.isActive && epoch === this.activationEpoch) {
        this.offscreenReadyPromise = null;
        await this.ensureOffscreenReady();
        response = await chrome.runtime.sendMessage(payload);
      }
      if (!this.isActive || epoch !== this.activationEpoch || response?.superseded) {
        return { masks: [], femaleFaceCount: 0, debugFaces: [], superseded: true };
      }
      if (!response?.ok) {
        const errMessage = response?.error ?? "Frame-analyse mislukt";
        this.lastError = errMessage;
        this.reportTabStats();
        throw new Error(errMessage);
      }
      this.lastError = "";
      const masks = (response.masks ?? []).map((raw) => IrisMaskGeometry.fromPlainObject(raw)).filter(Boolean);
      const whiskers = (response.whiskers ?? []).map((raw) => WhiskerGeometry.fromPlainObject(raw)).filter(Boolean);
      return {
        masks,
        whiskers,
        handSample: response.handSample,
        femaleFaceCount: Number(response.femaleFaceCount ?? 0),
        debugFaces: Array.isArray(response.debugFaces) ? response.debugFaces : [],
        superseded: false
      };
    }
    /**
     * Requests BackgroundService to download a CORS-restricted image and return a base64 data URL.
     * Used only as a fallback when direct canvas capture raises SecurityError.
     */
    async fetchCrossOriginImage(imageUrl) {
      const response = await chrome.runtime.sendMessage(
        MessageProtocol.createMessage(
          MessageProtocol.TARGETS.BACKGROUND,
          MessageProtocol.TYPES.FETCH_IMAGE_BASE64,
          { imageUrl }
        )
      );
      if (!response?.ok || !response.dataUrl) {
        const error = new Error(response?.error ?? "Cross-origin afbeelding kon niet worden geladen");
        error.isFetchError = true;
        throw error;
      }
      return response.dataUrl;
    }
    /**
     * Repaints the overlay canvas and optionally schedules a throttled tab statistics update.
     * Skips stats IPC during high-frequency motion-prediction repaints between video inferences.
     */
    handleMasksUpdated(syncStats = true, repaint = true) {
      if (repaint) this.overlayHost.scheduleRender();
      if (!syncStats || this.statsTimer) return;
      this.statsTimer = window.setTimeout(async () => {
        this.statsTimer = 0;
        await this.reportTabStats();
      }, _ContentController.STATS_THROTTLE_MS);
    }
    /**
     * Aggregates detected faces, masked irises, discovered media counts, and protected streams for this frame.
     * Sends the summary to BackgroundService to update session stats and the toolbar badge.
     */
    async reportTabStats() {
      const targets = this.mediaObserver.getTargets();
      let femaleFaces = 0;
      let maskedIrises = 0;
      let protectedMedia = 0;
      let discoveredImages = 0;
      let discoveredVideos = 0;
      for (const target of targets) {
        femaleFaces += target.femaleFaceCount;
        maskedIrises += target.masks.length;
        if (target.isProtected) protectedMedia += 1;
        if (target instanceof VideoMediaTarget) discoveredVideos += 1;
        else discoveredImages += 1;
      }
      try {
        await chrome.runtime.sendMessage(
          MessageProtocol.createMessage(
            MessageProtocol.TARGETS.BACKGROUND,
            MessageProtocol.TYPES.UPDATE_TAB_STATS,
            {
              femaleFaces,
              maskedIrises,
              protectedMedia,
              discoveredImages,
              discoveredVideos,
              lastError: this.lastError
            }
          )
        );
      } catch {
      }
    }
  };

  // src/content/index.js
  if (!globalThis.__irisShieldContentLoaded) {
    globalThis.__irisShieldContentLoaded = true;
    const controller = new ContentController();
    controller.start();
  }
})();
