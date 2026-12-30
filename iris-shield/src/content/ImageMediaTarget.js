import { MediaTarget } from './MediaTarget.js';

/**
 * Tracks a single <img> element, capturing frames locally or via background fetch when cross-origin tainted.
 */
export class ImageMediaTarget extends MediaTarget {
  /**
   * Initializes image tracking state and binds load listeners for dynamic src changes.
   * Caches the last analyzed image URL plus settings fingerprint to prevent redundant inference.
   */
  constructor(element, callbacks) {
    super(element, callbacks);
    this.analyzedSignature = '';
    this.boundOnLoad = () => {
      if (this.isVisible) this.analyzeIfNeeded();
    };
  }

  /**
   * Attaches the image load listener and triggers immediate analysis if already loaded and visible.
   * Mutates DOM event listeners on the tracked <img> element.
   */
  start() {
    this.element.addEventListener('load', this.boundOnLoad);
    if (this.isVisible && this.element.complete) {
      this.analyzeIfNeeded();
    }
  }

  /**
   * Re-runs analysis on visible images when detection or iris settings change in storage.
   * Leaves off-screen images deferred until they enter the viewport.
   */
  refreshForSettingsChange() {
    if (this.isVisible && this.element.complete) {
      this.analyzeIfNeeded();
    }
  }

  /**
   * Removes the load listener and clears stored masks when the image leaves the DOM or extension pauses.
   * Calls base dispose() to mark the instance inactive.
   */
  dispose() {
    this.element.removeEventListener('load', this.boundOnLoad);
    super.dispose();
  }

  /**
   * Updates visibility and triggers analysis when a loaded image enters the viewport or settings changed.
   * Skips re-analysis when the active currentSrc and settings fingerprint already matched.
   */
  setVisible(visible) {
    super.setVisible(visible);
    if (visible && this.element.complete) {
      this.analyzeIfNeeded();
    }
  }

  /**
   * Returns the intrinsic pixel dimensions of the tracked <img> element.
   * Reads naturalWidth and naturalHeight without layout reflow.
   */
  getIntrinsicSize() {
    return {
      width: this.element.naturalWidth || 0,
      height: this.element.naturalHeight || 0,
    };
  }

  /**
   * Captures the image frame, falling back to background fetch on cross-origin canvas tainting, and runs analysis.
   * Guards against duplicate concurrent runs and records the analyzed source+settings signature.
   */
  async analyzeIfNeeded() {
    if (this.isDisposed || this.isAnalyzing || !this.element.complete) return;
    if (!this.hasAnalyzableSize()) return;

    const currentSrc = this.element.currentSrc || this.element.src || '';
    const signature = `${currentSrc}|${this.callbacks.getSettings().getAnalysisFingerprint()}`;
    if (!currentSrc || signature === this.analyzedSignature) return;

    this.isAnalyzing = true;
    try {
      const dataUrl = await this.obtainDataUrl(currentSrc);
      if (!dataUrl || this.isDisposed) return;

      const { masks, whiskers = [], femaleFaceCount, debugFaces } = await this.callbacks.analyzeFrame(dataUrl);
      if (this.isDisposed) return;

      this.analyzedSignature = signature;
      this.isProtected = false;
      this.applyAnalysisResult(masks, femaleFaceCount, debugFaces, whiskers);
    } catch (error) {
      if (error?.name === 'SecurityError' || error?.isFetchError) {
        this.isProtected = true;
      }
      this.applyAnalysisResult([], 0, [], []);
    } finally {
      this.isAnalyzing = false;
    }
  }

  /**
   * Obtains a frame data URL via direct canvas capture or via BackgroundService when CORS-tainted.
   * Skips non-HTTP(S) URLs if local canvas draw fails with SecurityError.
   */
  async obtainDataUrl(imageUrl) {
    try {
      return this.captureElementAsDataUrl();
    } catch (error) {
      if (error?.name !== 'SecurityError') throw error;
      if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) return null;
      return this.callbacks.fetchCrossOriginImage(imageUrl);
    }
  }
}
