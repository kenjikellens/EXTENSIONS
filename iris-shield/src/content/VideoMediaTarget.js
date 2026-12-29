import { MediaTarget } from './MediaTarget.js';
import { IrisMotionPredictor } from './IrisMotionPredictor.js';
import { TemporalIrisSmoother } from './TemporalIrisSmoother.js';
import { SyncedAudioDelay } from './SyncedAudioDelay.js';
import { SyncedVideoBuffer } from './SyncedVideoBuffer.js';

/**
 * Tracks a <video> element non-invasively, supporting optional Shadow-DOM buffer delay and audio sync.
 */
export class VideoMediaTarget extends MediaTarget {
  static nextMediaId = 0;

  /**
   * Initializes video tracking state, smoother, motion predictor, ImageBitmap buffer, and audio delay.
   * Never mutates the webpage's video container DOM; OverlayCanvasHost handles all visual output.
   */
  constructor(element, callbacks) {
    super(element, callbacks);
    this.mediaId = `vid-${++VideoMediaTarget.nextMediaId}`;
    this.smoother = new TemporalIrisSmoother();
    this.motionPredictor = new IrisMotionPredictor();
    this.audioDelay = new SyncedAudioDelay(element);
    this.videoBuffer = new SyncedVideoBuffer(element);
    this.isBufferRenderingActive = false;
    this.avgInferenceMs = 80;
    this.lastInferenceAt = 0;
    this.lastBufferPushAt = 0;
    this.frameHandle = 0;
    this.displayRafId = 0;
    this.usesVideoFrameCallback = typeof element.requestVideoFrameCallback === 'function';
    this.isLoopRunning = false;

    this.boundTriggerSingle = () => {
      this.smoother.reset();
      this.motionPredictor.resetMotion();
      this.videoBuffer.flush();
      this.setBufferRenderingActive(false);
      this.requestSingleSample();
    };
    this.boundOnPlay = () => this.ensureLoopRunning();
    this.boundOnPauseOrEnd = () => {
      this.motionPredictor.resetMotion();
      this.stopLoop();
      this.videoBuffer.flush();
      this.audioDelay.bypass();
      this.setBufferRenderingActive(false);
      this.requestSingleSample();
    };
  }

  /**
   * Attaches playback/seek/readiness listeners and starts frame sampling if visible and ready.
   * Mutates event listeners on the tracked <video> element.
   */
  start() {
    this.element.addEventListener('play', this.boundOnPlay);
    this.element.addEventListener('playing', this.boundOnPlay);
    this.element.addEventListener('pause', this.boundOnPauseOrEnd);
    this.element.addEventListener('ended', this.boundOnPauseOrEnd);
    this.element.addEventListener('seeked', this.boundTriggerSingle);
    this.element.addEventListener('loadeddata', this.boundTriggerSingle);
    this.element.addEventListener('loadedmetadata', this.boundTriggerSingle);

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
    const settings = this.callbacks.getSettings();
    if (!settings.videoBufferSync) {
      this.videoBuffer.flush();
      this.audioDelay.bypass();
      this.setBufferRenderingActive(false);
    } else if (!this.element.paused && this.isVisible) {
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
    this.element.removeEventListener('play', this.boundOnPlay);
    this.element.removeEventListener('playing', this.boundOnPlay);
    this.element.removeEventListener('pause', this.boundOnPauseOrEnd);
    this.element.removeEventListener('ended', this.boundOnPauseOrEnd);
    this.element.removeEventListener('seeked', this.boundTriggerSingle);
    this.element.removeEventListener('loadeddata', this.boundTriggerSingle);
    this.element.removeEventListener('loadedmetadata', this.boundTriggerSingle);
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
      this.videoBuffer.flush();
      this.audioDelay.bypass();
      this.setBufferRenderingActive(false);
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
      height: this.element.videoHeight || 0,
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

  /**
   * Computes effective buffer delay clamped to keep delayed frames safely behind measured AI inference latency.
   * Prevents delayed frames from outrunning inference up to the 1000 ms maximum buffer limit.
   */
  getEffectiveDelayMs(settings) {
    return Math.max(settings.videoBufferDelayMs, Math.min(1000, Math.round(this.avgInferenceMs + 35)));
  }

  /**
   * Returns motion-compensated smoothed iris masks during playback when buffer sync is inactive.
   * Returns exact smoothed masks when paused.
   */
  getRenderableMasks(now = performance.now()) {
    const enabled = !this.isBufferRenderingActive
      && !this.element.paused
      && !this.element.ended
      && Boolean(this.callbacks.getSettings().motionCompensation);
    return this.motionPredictor.getPredictedMasks(now, enabled);
  }

  /**
   * Starts the frame-sampling and 60 FPS overlay render loops if visible and playing.
   * Avoids duplicate scheduling when loops are already active.
   */
  ensureLoopRunning() {
    if (this.isDisposed || this.isProtected || !this.isVisible || this.isLoopRunning) return;
    if (this.element.paused || this.element.ended) return;

    this.isLoopRunning = true;
    const settings = this.callbacks.getSettings();
    if (settings.videoBufferSync) {
      this.audioDelay.syncDelay(this.getEffectiveDelayMs(settings));
    }
    this.scheduleNextTick();
    this.scheduleDisplayTick();
  }

  /**
   * Stops capture callbacks and display rAF loop while keeping paused masks visible.
   * Cancels any pending video frame or animation frame handles cleanly.
   */
  stopLoop() {
    this.isLoopRunning = false;
    if (this.frameHandle) {
      if (this.usesVideoFrameCallback && typeof this.element.cancelVideoFrameCallback === 'function') {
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
   * Schedules the next frame capture callback on requestVideoFrameCallback (or rAF fallback).
   * Copies non-blocking ImageBitmap frames into SyncedVideoBuffer when buffer sync is enabled.
   */
  scheduleNextTick() {
    if (!this.isLoopRunning || this.isDisposed) return;
    const onTick = async () => {
      this.frameHandle = 0;
      if (!this.isLoopRunning || this.isDisposed) return;

      const settings = this.callbacks.getSettings();
      if (settings.videoBufferSync && !this.isProtected && this.element.readyState >= 2 && this.hasAnalyzableSize()) {
        const now = performance.now();
        const minPushGap = this.getEffectiveDelayMs(settings) >= 600 ? 28 : 0;
        if (now - this.lastBufferPushAt >= minPushGap) {
          this.lastBufferPushAt = now;
          try {
            await this.videoBuffer.pushCurrentFrame(now, settings.videoRenderDimension);
          } catch (error) {
            if (error?.name === 'SecurityError') {
              this.markProtectedStream();
              return;
            }
          }
        }
      }

      this.sampleCurrentFrameIfDue();

      if (this.isLoopRunning && !this.isDisposed && !this.element.paused && !this.element.ended) {
        this.scheduleNextTick();
      } else {
        this.isLoopRunning = false;
      }
    };

    if (this.usesVideoFrameCallback) {
      this.frameHandle = this.element.requestVideoFrameCallback(() => {
        onTick();
      });
    } else {
      this.frameHandle = requestAnimationFrame(() => {
        onTick();
      });
    }
  }

  /**
   * Schedules smooth 60 FPS Shadow-DOM repaints during playback for buffer sync or motion prediction.
   * Ensures delayed video frames and predicted iris circles animate smoothly between inferences.
   */
  scheduleDisplayTick() {
    if (!this.isLoopRunning || this.isDisposed || this.displayRafId) return;
    this.displayRafId = requestAnimationFrame((now) => {
      this.displayRafId = 0;
      if (!this.isLoopRunning || this.isDisposed) return;

      const settings = this.callbacks.getSettings();
      const canUseBuffer = settings.videoBufferSync
        && !this.isProtected
        && !this.element.matches(':fullscreen')
        && document.pictureInPictureElement !== this.element
        && this.audioDelay.isReadyForVideoDelay();

      if (canUseBuffer) {
        const delayMs = this.getEffectiveDelayMs(settings);
        this.audioDelay.syncDelay(delayMs);
        const rendered = this.videoBuffer.renderDelayedFrame(now, delayMs, {
          maskOpacity: settings.maskOpacity,
          borderFade: settings.irisEdgeFade,
          debugOverlay: settings.debugOverlay,
          debugShowBoxes: settings.debugShowBoxes,
          debugShowFaceMesh: settings.debugShowFaceMesh,
          debugShowEyes: settings.debugShowEyes,
          debugShowIrises: settings.debugShowIrises,
          debugHideMasks: settings.debugHideMasks,
          renderDimension: settings.videoRenderDimension,
        });
        this.setBufferRenderingActive(rendered);
      } else {
        this.videoBuffer.hideCanvas();
        this.setBufferRenderingActive(false);
        if (this.masks.length > 0 && settings.motionCompensation) {
          this.callbacks.onMasksUpdated(false);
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
    this.lastInferenceAt = 0;
    await this.sampleCurrentFrameIfDue();
  }

  /**
   * Captures and analyzes the current video frame when throttling and readiness conditions are met.
   * Feeds TemporalIrisSmoother, IrisMotionPredictor, and SyncedVideoBuffer with exact timestamps.
   */
  async sampleCurrentFrameIfDue() {
    if (this.isDisposed || this.isProtected || this.isAnalyzing || !this.isVisible) return;
    if (this.element.readyState < 2 || !this.hasAnalyzableSize()) return;

    const intervalMs = this.callbacks.getSettings().videoIntervalMs ?? 16;
    const capturedAt = performance.now();
    if (capturedAt - this.lastInferenceAt < intervalMs) return;

    this.isAnalyzing = true;
    this.lastInferenceAt = capturedAt;
    try {
      const dataUrl = this.captureElementAsDataUrl();
      if (!dataUrl || this.isDisposed) return;
      const { masks, femaleFaceCount, debugFaces } = await this.callbacks.analyzeFrame(dataUrl, {
        mediaId: this.mediaId,
        maxInferenceDimension: this.getMaxInferenceDimension(),
      });
      if (!this.isDisposed) {
        const roundTripMs = performance.now() - capturedAt;
        this.avgInferenceMs = this.avgInferenceMs * 0.7 + roundTripMs * 0.3;
        this.videoBuffer.attachAnalysisResult(capturedAt, masks, debugFaces);
        const smoothed = this.smoother.update(masks, performance.now());
        this.motionPredictor.updateSample(smoothed, capturedAt);
        this.applyAnalysisResult(smoothed, femaleFaceCount, debugFaces);
      }
    } catch (error) {
      if (error?.name === 'SecurityError') {
        this.markProtectedStream();
      }
    } finally {
      this.isAnalyzing = false;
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
    this.applyAnalysisResult([], 0, []);
  }
}
