/**
 * Delays an HTMLVideoElement's audio output via Web Audio DelayNode to stay lip-synced with video frame buffering.
 */
export class SyncedAudioDelay {
  static MAX_DELAY_SECONDS = 2.0;
  static videoAudioGraphs = new WeakMap();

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
    if (this.isAttached || !this.video || typeof this.video !== 'object') return false;
    const cached = SyncedAudioDelay.videoAudioGraphs.get(this.video);
    if (!cached || cached.audioContext?.state === 'closed') return false;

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
    const src = this.video.currentSrc || this.video.src || '';
    if (!src && this.video.srcObject) return true;
    if (src.startsWith('blob:') || src.startsWith('data:')) return true;
    if (this.video.crossOrigin === 'anonymous' || this.video.crossOrigin === 'use-credentials') return true;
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
    this.desiredDelayMs = Math.max(0, Math.min(1000, Number(delayMs) || 0));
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
        this.audioContext = new AudioCtx({ latencyHint: 'playback' });
      } catch {
        try {
          this.audioContext = new AudioCtx();
        } catch {
          this.hasFailed = true;
          return false;
        }
      }
      this.audioContext.addEventListener('statechange', () => {
        if (this.audioContext?.state === 'interrupted') {
          this.tryResumeAndSync();
        }
      });
      document.addEventListener('pointerdown', this.boundResume, { capture: true, passive: true });
      document.addEventListener('keydown', this.boundResume, { capture: true, passive: true });
    }

    if (this.audioContext.state === 'suspended' || this.audioContext.state === 'interrupted') {
      // A suspended context can wait indefinitely for user activation.
      // Keep just one resume request while video frames keep arriving.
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
    if (this.audioContext?.state !== 'running') {
      return false;
    }

    if (!this.isAttached) {
      try {
        this.output = this.audioContext.createGain();
        this.output.connect(this.audioContext.destination);
        this.sourceNode = this.audioContext.createMediaElementSource(this.video);
        this.isAttached = true;
        if (this.video && typeof this.video === 'object') {
          SyncedAudioDelay.videoAudioGraphs.set(this.video, {
            audioContext: this.audioContext,
            sourceNode: this.sourceNode,
            output: this.output,
            delayNode: null,
            lastAppliedDelayMs: -1,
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
    const next = ctx.createDelay(SyncedAudioDelay.MAX_DELAY_SECONDS);
    next.delayTime.value = ms / 1000;
    this.delayNode?.disconnect();
    this.sourceNode.disconnect();
    this.sourceNode.connect(next);
    next.connect(this.output);
    this.delayNode = next;
    this.lastAppliedDelayMs = ms;

    const cached = this.video && typeof this.video === 'object'
      ? SyncedAudioDelay.videoAudioGraphs.get(this.video)
      : null;
    if (cached) {
      cached.delayNode = next;
      cached.lastAppliedDelayMs = ms;
    }

    const gain = this.output.gain;
    gain.cancelScheduledValues(ctx.currentTime);
    if (ms > 0 && prevMs <= 0) {
      gain.setValueAtTime(0, ctx.currentTime);
      gain.setValueAtTime(0, ctx.currentTime + ms / 1000);
      gain.linearRampToValueAtTime(1, ctx.currentTime + ms / 1000 + 0.008);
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
    if (this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch {
        return;
      }
    }
    if (this.audioContext?.state === 'running') {
      document.removeEventListener('pointerdown', this.boundResume, { capture: true });
      document.removeEventListener('keydown', this.boundResume, { capture: true });
      await this.syncDelay(this.desiredDelayMs);
    }
  }

  /**
   * Restores direct 0 ms audio pass-through and detaches gesture listeners without closing the AudioContext.
   * Keeping the cached MediaElementSourceNode running prevents Chromium MSE playback stalls on toggle.
   */
  dispose() {
    document.removeEventListener('pointerdown', this.boundResume, { capture: true });
    document.removeEventListener('keydown', this.boundResume, { capture: true });
    try {
      this.bypass();
      if (this.audioContext?.state === 'suspended') {
        this.audioContext.resume().catch(() => {});
      }
    } catch {
      // Ignore already-closed audio context errors.
    }
    this.sourceNode = null;
    this.delayNode = null;
    this.output = null;
    this.audioContext = null;
    this.isAttached = false;
  }
}
