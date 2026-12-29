import { ExtensionSettings } from '../shared/ExtensionSettings.js';
import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';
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
    this.statsTimer = 0;
    this.lastError = '';
    this.offscreenReadyPromise = null;
    this.mediaObserver = new MediaObserver({
      analyzeFrame: (dataUrl, options) => this.analyzeFrame(dataUrl, options),
      fetchCrossOriginImage: (imageUrl) => this.fetchCrossOriginImage(imageUrl),
      onMasksUpdated: (syncStats = true) => this.handleMasksUpdated(syncStats),
      getSettings: () => this.settings,
    });
  }

  /**
   * Loads persisted settings, activates masking if enabled for the host, and subscribes to setting changes.
   * Triggers live re-analysis on visible media whenever Advanced Options values change.
   */
  async start() {
    this.settings = await ExtensionSettings.loadFromStorage();
    await this.syncActiveState();

    chrome.storage.onChanged.addListener(async (changes, areaName) => {
      if (areaName !== 'local' || !changes[ExtensionSettings.STORAGE_KEY]) return;
      this.settings = new ExtensionSettings(changes[ExtensionSettings.STORAGE_KEY].newValue ?? {});
      const toggled = await this.syncActiveState();
      if (!toggled && this.isActive) {
        this.overlayHost.scheduleRender();
        for (const target of this.mediaObserver.getTargets()) {
          target.refreshForSettingsChange();
        }
      }
    });
  }

  /**
   * Enables or disables the overlay host and media observer immediately based on current site settings.
   * Starts offscreen preparation in parallel so media discovery is never blocked.
   */
  async syncActiveState() {
    const shouldBeActive = this.settings.isActiveForHost(window.location.hostname);
    if (shouldBeActive === this.isActive) return false;

    this.isActive = shouldBeActive;
    if (shouldBeActive) {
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
  async analyzeFrame(dataUrl, { mediaId = '', maxInferenceDimension } = {}) {
    await this.ensureOffscreenReady();
    const payload = MessageProtocol.createMessage(
      MessageProtocol.TARGETS.OFFSCREEN,
      MessageProtocol.TYPES.ANALYZE_FRAME,
      {
        dataUrl,
        mediaId,
        fastVideoTracking: this.settings.fastVideoTracking,
        minFemaleConfidence: this.settings.minFemaleConfidence,
        faceDetectorConfidence: this.settings.faceDetectorConfidence,
        maskMode: this.settings.maskMode,
        irisScale: this.settings.irisScale,
        irisRoundness: this.settings.irisRoundness,
        clipToEyelids: this.settings.clipToEyelids,
        eyelidMargin: this.settings.eyelidMargin,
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

    if (!response) {
      this.offscreenReadyPromise = null;
      await this.ensureOffscreenReady();
      response = await chrome.runtime.sendMessage(payload);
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

    return {
      masks,
      femaleFaceCount: Number(response.femaleFaceCount ?? 0),
      debugFaces: Array.isArray(response.debugFaces) ? response.debugFaces : [],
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
  handleMasksUpdated(syncStats = true) {
    this.overlayHost.scheduleRender();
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
