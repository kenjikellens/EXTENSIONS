import { MessageProtocol } from '../shared/MessageProtocol.js';
import { FemaleFaceFilter } from '../shared/FemaleFaceFilter.js';
import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';
import { FaceDebugSnapshot } from '../shared/FaceDebugSnapshot.js';
import { HumanInferenceEngine } from './HumanInferenceEngine.js';
import { ImageFrameDecoder } from './ImageFrameDecoder.js';
import { VideoGenderTracker } from './VideoGenderTracker.js';
import { EyeLightingSampler } from './EyeLightingSampler.js';

/**
 * Handles offscreen inference requests, serializing WebGL calls and returning normalized iris masks.
 */
export class OffscreenAnalyzer {
  /**
   * Initializes the analyzer with inference engine, decoder, gender tracker, lighting sampler, and queue.
   * Serializing requests prevents concurrent WebGL tensor allocation spikes across tabs.
   */
  constructor(
    engine = new HumanInferenceEngine(),
    decoder = new ImageFrameDecoder(),
    genderTracker = new VideoGenderTracker(),
    lightingSampler = new EyeLightingSampler(),
  ) {
    this.engine = engine;
    this.decoder = decoder;
    this.genderTracker = genderTracker;
    this.lightingSampler = lightingSampler;
    this.queue = Promise.resolve();
    this.lastStatusReportAt = 0;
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
   * Enqueues frame analysis and replies with normalized iris masks, optional debug faces, or error info.
   * Guarantees the promise chain continues even if an individual frame fails to decode.
   */
  handleAnalyzeMessage(message, sendResponse) {
    const task = this.queue.then(() => this.analyzeFrame(message));
    this.queue = task.catch(() => {});

    (async () => {
      try {
        const result = await task;
        sendResponse({ ok: true, ...result });
      } catch (error) {
        await this.reportStatus({
          activeBackend: this.engine.activeBackend,
          inferenceMs: 0,
          lastError: error?.message ?? 'Analyse mislukt',
        }, true);
        sendResponse({ ok: false, error: error?.message ?? 'Analyse mislukt' });
      }
    })();
  }

  /**
   * Decodes one frame, detects faces (reusing cached video gender when fastVideoTracking is active), and extracts masks.
   * Automatically runs a full gender pass if a new uncached face enters a video frame.
   */
  async analyzeFrame({
    dataUrl,
    mediaId = '',
    fastVideoTracking = true,
    minFemaleConfidence,
    faceDetectorConfidence,
    maskMode,
    irisScale,
    irisRoundness,
    clipToEyelids,
    eyelidMargin,
    maxInferenceDimension,
    backend,
    debugOverlay,
  }) {
    if (!dataUrl) throw new Error('Leeg frame ontvangen');

    const startTime = performance.now();
    const { canvas, width, height } = await this.decoder.decodeToCanvas(dataUrl, maxInferenceDimension);

    const isVideo = Boolean(mediaId);
    const needGenderModel = maskMode === 'female' && (!isVideo || !fastVideoTracking || this.genderTracker.needsGenderRefresh(mediaId));

    let detection = await this.engine.detect(canvas, {
      backend,
      faceDetectorConfidence,
      enableGender: needGenderModel,
    });
    let allFaces = Array.isArray(detection?.face) ? detection.face : [];

    if (maskMode === 'female' && isVideo) {
      if (needGenderModel) {
        allFaces = this.genderTracker.recordFreshFaces(mediaId, allFaces, width, height);
      } else {
        const applied = this.genderTracker.applyCachedGenders(mediaId, allFaces, width, height);
        allFaces = applied.faces;
        if (applied.hasUnmatchedFace) {
          detection = await this.engine.detect(canvas, {
            backend,
            faceDetectorConfidence,
            enableGender: true,
          });
          allFaces = Array.isArray(detection?.face) ? detection.face : [];
          allFaces = this.genderTracker.recordFreshFaces(mediaId, allFaces, width, height);
        }
      }
    }

    const inferenceMs = Math.round(performance.now() - startTime);
    const filter = new FemaleFaceFilter(minFemaleConfidence, maskMode);
    const matchingFaces = filter.filterFaces(allFaces);

    const masks = matchingFaces
      .flatMap((face) =>
        IrisMaskGeometry.fromFaceResult(face, width, height, { irisScale, irisRoundness, clipToEyelids, eyelidMargin }),
      )
      .map((geometry) => {
        geometry.ambientLight = this.lightingSampler.sampleAroundMask(canvas, geometry, width, height);
        return geometry.toPlainObject();
      });

    const debugFaces = debugOverlay
      ? allFaces.map((face) => this.buildDebugFaceRecord(face, width, height, filter.isTargetFace(face)))
      : [];

    await this.reportStatus({
      activeBackend: this.engine.activeBackend,
      inferenceMs,
      lastError: '',
    });

    return {
      masks,
      femaleFaceCount: matchingFaces.length,
      debugFaces,
      activeBackend: this.engine.activeBackend,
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
