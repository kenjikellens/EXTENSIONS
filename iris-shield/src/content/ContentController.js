import { ExtensionSettings } from '../shared/ExtensionSettings.js';
import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';
import { WhiskerGeometry } from '../shared/WhiskerGeometry.js';
import { MessageProtocol } from '../shared/MessageProtocol.js';
import { MediaObserver } from './MediaObserver.js';
import { OverlayCanvasHost } from './OverlayCanvasHost.js';
import { VideoMediaTarget } from './VideoMediaTarget.js';

/**
 * Coordinates content-script settings, offscreen inference communication, media discovery, and mask rendering.
 */
export class ContentController {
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
    this.lastError = '';
    this.offscreenReadyPromise = null;
    this.mediaObserver = new MediaObserver({
      analyzeFrame: (dataUrl, options) => this.analyzeFrame(dataUrl, options),
      fetchCrossOriginImage: (imageUrl) => this.fetchCrossOriginImage(imageUrl),
      paintVideoFrame: now => this.overlayHost.paintVideoFrame(now),
      onMasksUpdated: (syncStats, repaint) => this.handleMasksUpdated(syncStats, repaint),
      getSettings: () => this.settings,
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
      if (areaName !== 'local' || !changes[ExtensionSettings.STORAGE_KEY]) return;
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
    this.syncQueue = next.catch(() => {});
    return next;
  }

  /**
   * Removes orphaned Iris Shield video canvases and overlay hosts left behind by prior extension reloads.
   * Keeps active overlays belonging to the current OverlayCanvasHost intact.
   */
  cleanupOrphanOverlays() {
    if (typeof document === 'undefined') return;
    for (const el of document.querySelectorAll('canvas[data-iris-shield-video], iris-shield-overlay')) {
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
        () => this.settings,
      );
      this.mediaObserver.start();
      this.overlayHost.scheduleRender();
      this.ensureOffscreenReady().catch((error) => {
        this.lastError = error?.message ?? 'Analyse-engine kon niet starten';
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
        MessageProtocol.createMessage(MessageProtocol.TARGETS.BACKGROUND, MessageProtocol.TYPES.ENSURE_OFFSCREEN),
      );
      if (!response?.ok) {
        throw new Error(response?.error ?? 'Kan analyse-engine niet starten');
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
  async analyzeFrame(dataUrl, { mediaId = '', maxInferenceDimension, capturedAt, paused } = {}) {
    if (typeof chrome !== 'undefined' && chrome.runtime && !chrome.runtime.id) {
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
        debugOverlay: this.settings.debugOverlay,
      },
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
      const errMessage = response?.error ?? 'Frame-analyse mislukt';
      this.lastError = errMessage;
      this.reportTabStats();
      throw new Error(errMessage);
    }

    this.lastError = '';
    const masks = (response.masks ?? [])
      .map((raw) => IrisMaskGeometry.fromPlainObject(raw))
      .filter(Boolean);
    const whiskers = (response.whiskers ?? [])
      .map((raw) => WhiskerGeometry.fromPlainObject(raw))
      .filter(Boolean);

    return {
      masks,
      whiskers,
      handSample: response.handSample,
      femaleFaceCount: Number(response.femaleFaceCount ?? 0),
      debugFaces: Array.isArray(response.debugFaces) ? response.debugFaces : [],
      superseded: false,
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
        { imageUrl },
      ),
    );
    if (!response?.ok || !response.dataUrl) {
      const error = new Error(response?.error ?? 'Cross-origin afbeelding kon niet worden geladen');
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
    }, ContentController.STATS_THROTTLE_MS);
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
            lastError: this.lastError,
          },
        ),
      );
    } catch {
      // Ignore transient errors when navigating away.
    }
  }
}
