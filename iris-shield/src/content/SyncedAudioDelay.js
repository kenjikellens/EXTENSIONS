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
   * Returns true when audio is either delayed in sync or the video itself is currently muted.
   * Used by VideoMediaTarget to decide if delayed video frame buffering can engage safely.
   */
  isReadyForVideoDelay() {
    if (this.video.muted || this.video.volume === 0) return true;
    return this.isAttached && this.audioContext?.state === 'running';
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
    if (!this.isAudioRouteSafe()) {
      this.hasFailed = true;
      return false;
    }

    if (!this.audioContext) {
      const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AudioCtx) {
        this.hasFailed = true;
        return false;
      }
      try {
        this.audioContext = new AudioCtx({ latencyHint: 'playback' });
      } catch {
        this.audioContext = new AudioCtx();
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
      try {
        await this.audioContext.resume();
      } catch {
        // Still suspended prior to user gesture.
      }
    }

    if (this.audioContext.state !== 'running') {
      return false;
    }

    if (!this.isAttached) {
      try {
        this.sourceNode = this.audioContext.createMediaElementSource(this.video);
        this.delayNode = this.audioContext.createDelay(SyncedAudioDelay.MAX_DELAY_SECONDS);
        this.sourceNode.connect(this.delayNode);
        this.delayNode.connect(this.audioContext.destination);
        this.isAttached = true;
      } catch {
        this.hasFailed = true;
        return false;
      }
    }

    if (this.delayNode && this.audioContext && this.lastAppliedDelayMs !== this.desiredDelayMs) {
      const targetSeconds = Math.min(SyncedAudioDelay.MAX_DELAY_SECONDS - 0.1, this.desiredDelayMs / 1000);
      this.delayNode.delayTime.setTargetAtTime(targetSeconds, this.audioContext.currentTime, 0.015);
      this.lastAppliedDelayMs = this.desiredDelayMs;
    }
    return true;
  }

  /**
   * Sets the audio delay back to zero milliseconds without tearing down the connected audio graph.
   * Called when buffer sync is turned off or the extension is paused.
   */
  bypass() {
    this.desiredDelayMs = 0;
    if (this.delayNode && this.audioContext && this.audioContext.state === 'running' && this.lastAppliedDelayMs !== 0) {
      this.delayNode.delayTime.setTargetAtTime(0, this.audioContext.currentTime, 0.01);
      this.lastAppliedDelayMs = 0;
    }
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
    if (this.audioContext.state === 'running') {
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
    this.bypass();
    try {
      this.sourceNode?.disconnect();
      this.delayNode?.disconnect();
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
