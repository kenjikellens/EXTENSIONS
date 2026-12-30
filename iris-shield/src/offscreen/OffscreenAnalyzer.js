import { HandSampler } from './HandSampler.js';
import { MessageProtocol } from '../shared/MessageProtocol.js';
import { FemaleFaceFilter } from '../shared/FemaleFaceFilter.js';
import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';
import { FaceDebugSnapshot } from '../shared/FaceDebugSnapshot.js';
import { HumanInferenceEngine } from './HumanInferenceEngine.js';
import { MediaPipeLandmarkerEngine } from './MediaPipeLandmarkerEngine.js';
import { ImageFrameDecoder } from './ImageFrameDecoder.js';
import { VideoGenderTracker } from './VideoGenderTracker.js';
import { EyeLightingSampler } from './EyeLightingSampler.js';
import { EyeVisibility } from '../content/EyeVisibility.js';
import { AnalysisPriorityQueue } from './AnalysisPriorityQueue.js';
import { WhiskerGeometry } from '../shared/WhiskerGeometry.js';
import { WhiskerSkinVisibility } from './WhiskerSkinVisibility.js';

/**
 * Handles offscreen inference requests using MediaPipe FaceLandmarker v2 with Human gender and fallback.
 */
export class OffscreenAnalyzer {
  /**
   * Initializes the analyzer with MediaPipe landmarker, Human fallback/gender engine, decoder, and occlusion filter.
   * Serializing requests prevents concurrent GPU tensor allocation spikes across tabs.
   */
  constructor(
    engine = new HumanInferenceEngine(),
    decoder = new ImageFrameDecoder(),
    genderTracker = new VideoGenderTracker(),
    lightingSampler = new EyeLightingSampler(),
    landmarkerEngine = new MediaPipeLandmarkerEngine(),
    eyeVisibility = new EyeVisibility(),
    whiskerVisibility = new WhiskerSkinVisibility(),
  ) {
    this.handSampler = new HandSampler();
    this.engine = engine;
    this.landmarkerEngine = landmarkerEngine;
    this.decoder = decoder;
    this.genderTracker = genderTracker;
    this.lightingSampler = lightingSampler;
    this.eyeVisibility = eyeVisibility;
    this.whiskerVisibility = whiskerVisibility;
    this.mediaPipeUnavailable = false;
    this.lastStatusReportAt = 0;
    this.priorityQueue = new AnalysisPriorityQueue(
      (message) => this.analyzeFrame(message),
      (error) => this.reportStatus({
        activeBackend: this.engine.activeBackend,
        inferenceMs: 0,
        lastError: error?.message ?? 'Analyse mislukt',
      }, true),
    );
  }

  /**
   * Registers the chrome.runtime.onMessage listener for offscreen-targeted analysis requests.
   * Keeps the response channel open until queued inference completes.
   */
  register() {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (!MessageProtocol.isTarget(message, MessageProtocol.TARGETS.OFFSCREEN)) return false;
      if (message.type === MessageProtocol.TYPES.PING_OFFSCREEN) {
        sendResponse({ ok: true, ready: true });
        return false;
      }
      if (message.type !== MessageProtocol.TYPES.ANALYZE_FRAME) return false;

      this.handleAnalyzeMessage(message, sendResponse);
      return true;
    });
  }

  /**
   * Delegates incoming frame analysis requests to AnalysisPriorityQueue for video-first scheduling.
   * Keeps the response callback open until inference completes or is superseded.
   */
  handleAnalyzeMessage(message, sendResponse) {
    this.priorityQueue.enqueue(message, sendResponse);
  }

  /**
   * Decodes one frame, detects faces (reusing cached video gender when fastVideoTracking is active), and extracts masks.
   * Automatically runs a full gender pass if a new uncached face enters a video frame.
   */
  async analyzeFrame({
    dataUrl,
    mediaId = '',
    capturedAt,
    paused,
    fastVideoTracking = true,
    minFemaleConfidence,
    faceDetectorConfidence,
    maskMode,
    irisScale,
    irisRoundness,
    clipToEyelids,
    eyelidMargin,
    whiskerEnabled = false,
    whiskerScale = 0.90,
    whiskerOffsetX = 0,
    whiskerOffsetY = 0,
    whiskerAngle = 0,
    maxInferenceDimension,
    backend,
    debugOverlay,
  }) {
    if (!dataUrl) throw new Error('Leeg frame ontvangen');

    const startTime = performance.now();
    const { canvas, width, height } = await this.decoder.decodeToCanvas(dataUrl, maxInferenceDimension);

    const isVideo = Boolean(mediaId);
    const needGenderModel = maskMode === 'female' && (!isVideo || !fastVideoTracking || this.genderTracker.needsGenderRefresh(mediaId));

    let allFaces;
    let activeBackend = this.engine.activeBackend;
    if (!this.mediaPipeUnavailable) {
      try {
        allFaces = await this.landmarkerEngine.detectFaces(canvas, { backend, faceDetectorConfidence, mediaId });
        activeBackend = this.landmarkerEngine.activeBackend;
        if (needGenderModel && allFaces.length > 0) {
          await this.engine.classifyFacesGender(canvas, allFaces, backend);
        }
      } catch {
        this.mediaPipeUnavailable = true;
        allFaces = null;
      }
    }

    if (!allFaces) {
      const detection = await this.engine.detect(canvas, {
        backend,
        faceDetectorConfidence,
        enableGender: needGenderModel,
      });
      allFaces = Array.isArray(detection?.face) ? detection.face : [];
      activeBackend = this.engine.activeBackend;
    }

    if (maskMode === 'female' && isVideo) {
      if (needGenderModel) {
        allFaces = this.genderTracker.recordFreshFaces(mediaId, allFaces, width, height);
      } else {
        const applied = this.genderTracker.applyCachedGenders(mediaId, allFaces, width, height);
        allFaces = applied.faces;
        if (applied.hasUnmatchedFace) {
          if (!this.mediaPipeUnavailable) {
            await this.engine.classifyFacesGender(canvas, allFaces, backend);
          } else {
            const detection = await this.engine.detect(canvas, {
              backend,
              faceDetectorConfidence,
              enableGender: true,
            });
            allFaces = Array.isArray(detection?.face) ? detection.face : [];
          }
          allFaces = this.genderTracker.recordFreshFaces(mediaId, allFaces, width, height);
        }
      }
    }

    const inferenceMs = Math.round(performance.now() - startTime);
    const filter = new FemaleFaceFilter(minFemaleConfidence, maskMode);
    const matchingFaces = filter.filterFaces(allFaces);

    const handSample = await this.handSampler.sample(canvas, mediaId, capturedAt, paused, matchingFaces.length > 0);
    const rawMasks = matchingFaces.flatMap((face) =>
      IrisMaskGeometry.fromFaceResult(face, width, height, { irisScale, irisRoundness, clipToEyelids, eyelidMargin }),
    );
    const visibleMasks = this.eyeVisibility.filterOccluded(canvas, rawMasks, width, height, isVideo);
    const masks = visibleMasks.map((geometry) => {
      const appearance = this.lightingSampler.sampleEyeAppearance(canvas, geometry, width, height);
      geometry.ambientLight = appearance.ambientLight;
      geometry.scleraRgb = appearance.scleraRgb;
      geometry.glint = appearance.glint ?? geometry.glint;
      return geometry.toPlainObject();
    });
    const avgLight = masks.length
      ? masks.reduce((sum, item) => sum + (item.ambientLight ?? 0.65), 0) / masks.length
      : 0.65;
    let whiskers = [];
    if (whiskerEnabled) {
      const pairs = matchingFaces
        .map((face) => ({
          face,
          geometry: WhiskerGeometry.fromFaceResult(face, width, height, {
            ambientLight: avgLight,
            whiskerScale,
            whiskerOffsetX,
            whiskerOffsetY,
            whiskerAngle,
          }),
        }))
        .filter((pair) => Boolean(pair.geometry));
      whiskers = this.whiskerVisibility
        .filterOccluded(canvas, pairs, width, height)
        .map((geometry) => geometry.toPlainObject());
    }

    const debugFaces = debugOverlay
      ? allFaces.map((face) => this.buildDebugFaceRecord(face, width, height, filter.isTargetFace(face)))
      : [];

    await this.reportStatus({
      activeBackend,
      inferenceMs,
      lastError: '',
    });

    return {
      masks,
      whiskers,
      handSample,
      femaleFaceCount: matchingFaces.length,
      debugFaces,
      activeBackend,
      inferenceMs,
    };
  }

  /**
   * Builds a normalized diagnostic record including bounding box, gender score, and facial feature dots.
   * Delegates landmark extraction to FaceDebugSnapshot.
   */
  buildDebugFaceRecord(face, width, height, masked) {
    return FaceDebugSnapshot.fromFaceResult(face, width, height, masked).toPlainObject();
  }

  /**
   * Sends throttled engine status updates to BackgroundService for popup and options diagnostics.
   * Bypasses throttling when force=true so errors surface immediately.
   */
  async reportStatus(status, force = false) {
    const now = Date.now();
    if (!force && now - this.lastStatusReportAt < 1000) return;
    this.lastStatusReportAt = now;
    try {
      await chrome.runtime.sendMessage(
        MessageProtocol.createMessage(
          MessageProtocol.TARGETS.BACKGROUND,
          MessageProtocol.TYPES.UPDATE_ENGINE_STATUS,
          status,
        ),
      );
    } catch {
      // Ignore transient status delivery errors.
    }
  }
}
