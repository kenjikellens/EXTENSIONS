import { FaceLandmarker } from '@mediapipe/tasks-vision';
import { MediaPipeFaceConverter } from './MediaPipeFaceConverter.js';

/**
 * Wraps Google MediaPipe FaceLandmarker v2 running locally offline in Chrome MV3 via WASM/GPU.
 */
export class MediaPipeLandmarkerEngine {
  static MAX_FACES = 12;
  static hasFilteredWasmLogs = false;

  /**
   * Routes benign MediaPipe C++ stderr lines prefixed with INFO: or WARNING: away from console.error.
   * Prevents Chrome's extension manager from flagging normal WASM startup status lines as errors.
   */
  static installWasmLogFilter() {
    if (MediaPipeLandmarkerEngine.hasFilteredWasmLogs || typeof console === 'undefined') return;
    MediaPipeLandmarkerEngine.hasFilteredWasmLogs = true;
    const originalError = console.error.bind(console);
    console.error = (...args) => {
      const first = typeof args[0] === 'string' ? args[0] : '';
      if (first.startsWith('INFO:') || first.startsWith('WARNING:')) {
        return;
      }
      originalError(...args);
    };
  }

  /**
   * Initializes local asset paths and lazy singleton FaceLandmarker instances for image and video modes.
   * Defers WASM/GPU allocation until the first frame inference request arrives.
   */
  constructor(baseUrl = chrome.runtime.getURL('models/mediapipe/')) {
    this.baseUrl = baseUrl;
    this.landmarkers = { IMAGE: null, VIDEO: null };
    this.initPromises = { IMAGE: null, VIDEO: null };
    this.requestedBackend = 'auto';
    this.activeBackend = 'stand-by';
    this.backends = new WeakMap();
    this.confidences = new WeakMap();
    this.lastVideoTimestampMs = 0;
    this.activeVideoMediaId = null;
    this.lastVideoFrameAt = 0;
  }

  /**
   * Loads local WASM files and face_landmarker.task for the requested running mode ('IMAGE' or 'VIDEO').
   * In auto mode reserve GPU capacity for playback and compositing when tracking video.
   */
  async initialize(preferredBackend = 'auto', minConfidence = 0.25, runningMode = 'IMAGE') {
    const mode = runningMode === 'VIDEO' ? 'VIDEO' : 'IMAGE';
    const normalizedBackend = ['auto', 'webgl', 'cpu'].includes(preferredBackend) ? preferredBackend : 'auto';

    if (this.requestedBackend !== normalizedBackend) {
      this.requestedBackend = normalizedBackend;
      this.landmarkers = { IMAGE: null, VIDEO: null };
      this.initPromises = { IMAGE: null, VIDEO: null };
    }

    if (this.landmarkers[mode]) {
      await this.syncConfidence(this.landmarkers[mode], minConfidence);
      return this.landmarkers[mode];
    }
    if (this.initPromises[mode]) {
      const instance = await this.initPromises[mode];
      await this.syncConfidence(instance, minConfidence);
      return instance;
    }

    this.initPromises[mode] = (async () => {
      if (normalizedBackend === 'cpu') {
        return this.createLandmarker('CPU', minConfidence, mode);
      }
      const cpuFirst = normalizedBackend === 'auto' && mode === 'VIDEO';
      try {
        return await this.createLandmarker(cpuFirst ? 'CPU' : 'GPU', minConfidence, mode);
      } catch {
        return this.createLandmarker(cpuFirst ? 'GPU' : 'CPU', minConfidence, mode);
      }
    })();

    try {
      this.landmarkers[mode] = await this.initPromises[mode];
      return this.landmarkers[mode];
    } catch (error) {
      this.initPromises[mode] = null;
      throw error;
    }
  }

  /**
   * Instantiates FaceLandmarker using explicit extension-local WASM and float16 model URLs.
   * Avoids CDN lookups completely to satisfy Manifest V3 CSP and offline execution.
   */
  async createLandmarker(delegate, minConfidence, runningMode = 'IMAGE') {
    MediaPipeLandmarkerEngine.installWasmLogFilter();
    const fileset = {
      wasmLoaderPath: `${this.baseUrl}vision_wasm_internal.js`,
      wasmBinaryPath: `${this.baseUrl}vision_wasm_internal.wasm`,
    };
    const instance = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: `${this.baseUrl}face_landmarker.task`,
        delegate,
      },
      runningMode,
      numFaces: MediaPipeLandmarkerEngine.MAX_FACES,
      minFaceDetectionConfidence: minConfidence,
      minFacePresenceConfidence: minConfidence,
      minTrackingConfidence: minConfidence,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    });
    this.activeBackend = delegate === 'GPU' ? 'mediapipe-gpu' : 'mediapipe-cpu';
    this.backends.set(instance, this.activeBackend);
    this.confidences.set(instance, minConfidence);
    return instance;
  }

  /**
   * Updates detection confidence thresholds on an active FaceLandmarker only when the value changed.
   * Avoids unnecessary graph re-configuration between frames.
   */
  async syncConfidence(landmarker, minConfidence) {
    if (!landmarker) return;
    const clamped = Math.min(0.95, Math.max(0.05, Number(minConfidence) || 0.25));
    this.activeBackend = this.backends.get(landmarker) ?? this.activeBackend;
    if (Math.abs(clamped - this.confidences.get(landmarker)) < 0.01) return;
    await landmarker.setOptions({
      minFaceDetectionConfidence: clamped,
      minFacePresenceConfidence: clamped,
      minTrackingConfidence: clamped,
    });
    this.confidences.set(landmarker, clamped);
  }

  /**
   * Detects 478-point face meshes using temporal VIDEO tracking for single active video streams or IMAGE mode.
   * Falls back seamlessly to IMAGE mode if multiple video elements track concurrently so ROIs never collide.
   */
  async detectFaces(canvas, { backend = 'auto', faceDetectorConfidence = 0.25, mediaId = '' } = {}) {
    let useVideoMode = false;
    if (mediaId) {
      const now = performance.now();
      if (!this.activeVideoMediaId || (this.activeVideoMediaId !== mediaId && now - this.lastVideoFrameAt > 1200)) {
        this.activeVideoMediaId = mediaId;
      }
      useVideoMode = this.activeVideoMediaId === mediaId;
      if (useVideoMode) this.lastVideoFrameAt = now;
    }

    if (useVideoMode) {
      const landmarker = await this.initialize(backend, faceDetectorConfidence, 'VIDEO');
      const nowMs = Math.round(performance.now());
      this.lastVideoTimestampMs = Math.max(this.lastVideoTimestampMs + 1, nowMs);
      const result = landmarker.detectForVideo(canvas, this.lastVideoTimestampMs);
      return MediaPipeFaceConverter.fromResult(result, canvas.width, canvas.height);
    }

    const landmarker = await this.initialize(backend, faceDetectorConfidence, 'IMAGE');
    const result = landmarker.detect(canvas);
    return MediaPipeFaceConverter.fromResult(result, canvas.width, canvas.height);
  }
}
