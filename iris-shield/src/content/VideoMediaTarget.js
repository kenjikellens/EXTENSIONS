import { EyeVisibility } from './EyeVisibility.js';
import { MediaTarget } from './MediaTarget.js';
import { IrisMotionPredictor } from './IrisMotionPredictor.js';
import { TemporalIrisSmoother } from './TemporalIrisSmoother.js';
import { SyncedAudioDelay } from './SyncedAudioDelay.js';
import { SyncedVideoBuffer } from './SyncedVideoBuffer.js';
import { ExternalVideoOverlayDetector } from './ExternalVideoOverlayDetector.js';

/**
 * Tracks a <video> element non-invasively, supporting optional Shadow-DOM buffer delay and audio sync.
 */
export class VideoMediaTarget extends MediaTarget {
  static nextMediaId = 0;
  static ANALYSIS_TIMEOUT_MS = 8000;

  /**
   * Initializes video tracking state, smoother, motion predictor, ImageBitmap buffer, and audio delay.
   * Never mutates the webpage's video container DOM; OverlayCanvasHost handles all visual output.
   */
  constructor(element, callbacks) {
    super(element, callbacks);
    this.mediaId = `vid-${performance.timeOrigin}-${++VideoMediaTarget.nextMediaId}`;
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
    this.usesVideoFrameCallback = typeof element.requestVideoFrameCallback === 'function';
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
      // A player may reuse the same element for ads and the next video.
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
    this.element.addEventListener('play', this.boundOnPlay);
    this.element.addEventListener('playing', this.boundOnPlay);
    this.element.addEventListener('pause', this.boundOnPauseOrEnd);
    this.element.addEventListener('ended', this.boundOnPauseOrEnd);
    this.element.addEventListener('seeking', this.boundReset);
    this.element.addEventListener('emptied', this.boundNewSource);
    this.element.addEventListener('loadstart', this.boundNewSource);
    this.element.addEventListener('error', this.boundStop);
    this.element.addEventListener('waiting', this.boundStop);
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
    this.element.removeEventListener('play', this.boundOnPlay);
    this.element.removeEventListener('playing', this.boundOnPlay);
    this.element.removeEventListener('pause', this.boundOnPauseOrEnd);
    this.element.removeEventListener('ended', this.boundOnPauseOrEnd);
    this.element.removeEventListener('seeking', this.boundReset);
    this.element.removeEventListener('emptied', this.boundNewSource);
    this.element.removeEventListener('loadstart', this.boundNewSource);
    this.element.removeEventListener('error', this.boundStop);
    this.element.removeEventListener('waiting', this.boundStop);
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

  // Keep the audio clock independent of per-frame inference jitter.
  getEffectiveDelayMs(settings) {
    return Math.max(80, Math.min(1000, settings.videoBufferDelayMs ?? 300));
  }

  // OverlayCanvasHost asks for eyes, whiskers and debug geometry on the same tick.
  // Compute one timeline sample so all three stay locked to the same image.
  externalSample(now) {
    if (this.externalAt === now && this.externalOverlay === this.activeExternalOverlay) return this.externalResult;
    const delay = ExternalVideoOverlayDetector.estimateDelayMs(this.activeExternalOverlay, this.sourceFrameDurationMs);
    this.externalAt = now;
    this.externalOverlay = this.activeExternalOverlay;
    this.externalResult = delay > 0 && this.videoBuffer.analyzedHistory.length
      ? this.videoBuffer.getMasksForTimestamp(now - delay,
          this.callbacks.getSettings().motionCompensation ? this.motionPredictor : null)
      : null;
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

    const enabled = !this.isBufferRenderingActive
      && !this.element.paused
      && !this.element.ended
      && Boolean(this.callbacks.getSettings().motionCompensation);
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

    const enabled = !this.isBufferRenderingActive
      && !this.element.paused
      && !this.element.ended
      && Boolean(this.callbacks.getSettings().motionCompensation);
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
    const elapsed = (metadata.mediaTime - this.lastMediaTime) * 1000 / rate;
    const presented = this.lastPresentedFrames && metadata.presentedFrames > this.lastPresentedFrames
      ? metadata.presentedFrames - this.lastPresentedFrames : 1;
    const frameMs = elapsed / presented;
    const continuous = this.lastMediaTime >= 0 && elapsed > 0 && elapsed < 250 && this.lastRate === rate;
    if (continuous && frameMs >= 6 && frameMs <= 125) {
      this.sourceFrameDurationMs += (frameMs - this.sourceFrameDurationMs) * 0.2;
    }
    const projected = this.presentationTime + elapsed;
    const drift = expected - projected;
    // Small corrections avoid adding callback jitter back into 24/30/60 fps streams.
    const stamp = continuous && Math.abs(drift) < 48
      ? projected + Math.max(-0.5, Math.min(0.5, drift * 0.035))
      : expected;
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
    return settings.videoBufferSync && !this.activeExternalOverlay && !this.isProtected
      && !this.element.seeking && !this.element.matches(':fullscreen')
      && document.pictureInPictureElement !== this.element;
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
   * Stops capture and display loops cleanly if the extension context was invalidated after an update.
   * Ensures reloaded scripts never leave frozen delayed canvases covering live video elements.
   */
  disposeIfContextInvalidated() {
    if (typeof chrome !== 'undefined' && chrome.runtime && !chrome.runtime.id) {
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
            if (!this.isDisposed && error?.name === 'SecurityError') this.markProtectedStream();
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
            renderDimension: settings.videoRenderDimension,
          });
        } catch {
          // A lost canvas or invalid bitmap must never leave a frozen overlay.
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
        // The native frame only changes at video cadence. External interpolators
        // can produce a new image on every display refresh.
        const frame = this.presentationTime ?? now;
        if (this.activeExternalOverlay || (frame !== this.lastOverlayFrame
            && (this.masks?.length || this.whiskers?.length || this.debugFaces?.length))) {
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
    if (this.element.seeking || this.element.readyState < 2 || (!sizeChecked && !this.hasAnalyzableSize())) return;

    const intervalMs = this.callbacks.getSettings().videoIntervalMs ?? 16;
    if (capturedAt - this.lastInferenceAt + 0.5 < intervalMs) return;

    const generation = this.generation;
    this.isAnalyzing = true;
    this.lastInferenceAt = capturedAt;
    let timer;
    try {
      // Sample the bitmap already queued for display, even if the decoder has
      // advanced since requestVideoFrameCallback. drawImage snapshots it synchronously.
      const queued = this.videoBuffer?.frames.at(-1);
      const source = queued?.capturedAt === capturedAt ? queued.handle : this.element;
      const dataUrl = await this.captureElementAsDataUrl(true, source);
      if (!dataUrl || this.isDisposed || generation !== this.generation) return;
      // A stalled extension message must not lock this player indefinitely.
      const analysis = this.callbacks.analyzeFrame(dataUrl, {
        mediaId: this.mediaId,
        capturedAt,
        paused: this.element.paused,
        maxInferenceDimension: this.getMaxInferenceDimension(),
      });
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Video analysis timeout')), VideoMediaTarget.ANALYSIS_TIMEOUT_MS);
      });
      const { masks, whiskers = [], femaleFaceCount, debugFaces, superseded, handSample } = await Promise.race([analysis, timeout]);
      if (!superseded && !this.isDisposed && !this.isProtected && generation === this.generation) {
        // Delayed playback can see both sides of a sample. Feeding it the live
        // predictor's trailing average would make every overlay follow the face late.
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
      if (error?.name === 'SecurityError') this.markProtectedStream();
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
}
