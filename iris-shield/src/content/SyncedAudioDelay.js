/**
 * Delays an HTMLVideoElement's audio output via Web Audio DelayNode to stay lip-synced with video frame buffering.
 */
export class SyncedAudioDelay {
  static MAX_DELAY_SECONDS = 2.0;

  /**
   * Initializes audio graph state for a single video element without mutating playback prematurely.
   * Defers AudioContext creation until user interaction allows running audio cleanly.
   */
  constructor(videoElement) {
    this.video = videoElement;
    this.audioContext = null;
    this.sourceNode = null;
    this.delayNode = null;
    this.isAttached = false;
    this.hasFailed = false;
    this.desiredDelayMs = 0;
    this.lastAppliedDelayMs = -1;
    this.boundResume = () => this.tryResumeAndSync();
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
   * Ensures the Web Audio DelayNode graph is attached when possible and updates delayTime.
   * Waits for user activation if AudioContext starts suspended and skips unsafe cross-origin sources.
   */
  async syncDelay(delayMs) {
    this.desiredDelayMs = Math.max(0, Math.min(1000, Number(delayMs) || 0));
    if (this.hasFailed) return false;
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

    if (this.audioContext?.state !== 'running') {
      return false;
    }

    if (!this.isAttached) {
      try {
        this.output = this.audioContext.createGain();
        this.output.connect(this.audioContext.destination);
        this.sourceNode = this.audioContext.createMediaElementSource(this.video);
        this.isAttached = true;
      } catch {
        this.hasFailed = true;
        return false;
      }
    }
    this.applyDelay(this.desiredDelayMs);
    return true;
  }

  // Never modulate a playing delay line. A moving read head bends pitch.
  // A fresh line also prevents pre-seek audio leaking into the next scene.
  applyDelay(ms) {
    if (!this.isAttached || this.lastAppliedDelayMs === ms) return;
    const ctx = this.audioContext;
    const next = ctx.createDelay(SyncedAudioDelay.MAX_DELAY_SECONDS);
    next.delayTime.value = ms / 1000;
    this.delayNode?.disconnect();
    this.sourceNode.disconnect();
    this.sourceNode.connect(next);
    next.connect(this.output);
    this.delayNode = next;
    this.lastAppliedDelayMs = ms;
    const gain = this.output.gain;
    gain.cancelScheduledValues(ctx.currentTime);
    gain.setValueAtTime(0, ctx.currentTime);
    gain.setValueAtTime(0, ctx.currentTime + ms / 1000);
    gain.linearRampToValueAtTime(1, ctx.currentTime + ms / 1000 + 0.008);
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
   * Releases Web Audio nodes, gesture listeners, and closes the AudioContext when disposed.
   * Restores clean resource state when the video element leaves the DOM.
   */
  dispose() {
    document.removeEventListener('pointerdown', this.boundResume, { capture: true });
    document.removeEventListener('keydown', this.boundResume, { capture: true });
    try {
      this.sourceNode?.disconnect();
      this.delayNode?.disconnect();
      this.output?.disconnect();
      this.audioContext?.close();
    } catch {
      // Ignore already-closed audio context errors.
    }
    this.sourceNode = null;
    this.delayNode = null;
    this.audioContext = null;
    this.isAttached = false;
  }
}
