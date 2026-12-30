/**
 * Abstract base class representing a tracked DOM media element (<img> or <video>) and its iris masks.
 */
export class MediaTarget {
  /**
   * Initializes shared media state, visibility flags, and an offscreen capture canvas helper.
   * Subclasses specialize capture, lifecycle events, and continuous vs one-shot analysis.
   */
  constructor(element, callbacks) {
    this.element = element;
    this.callbacks = callbacks;
    this.masks = [];
    this.whiskers = [];
    this.debugFaces = [];
    this.femaleFaceCount = 0;
    this.isVisible = false;
    this.isProtected = false;
    this.isDisposed = false;
    this.isAnalyzing = false;
    this.captureCanvas = document.createElement('canvas');
    this.captureContext = this.captureCanvas.getContext('2d');
  }

  /**
   * Starts observing element readiness and triggers initial analysis when eligible.
   * Subclasses override this method to attach image-load or video-frame listeners.
   */
  start() {}

  /**
   * Triggers re-evaluation when extension settings change on an already-loaded visible target.
   * Subclasses override this to invalidate cached inference signatures or sample paused frames.
   */
  refreshForSettingsChange() {}

  /**
   * Stops active listeners/loops and releases cached mask geometry and debug boxes.
   * Subclasses override this method to clean up media-specific timers or callbacks.
   */
  dispose() {
    this.isDisposed = true;
    this.masks = [];
    this.whiskers = [];
    this.debugFaces = [];
    this.femaleFaceCount = 0;
  }

  /**
   * Updates element visibility state from IntersectionObserver and notifies the overlay renderer.
   * Subclasses can resume or pause frame processing when visibility changes.
   */
  setVisible(visible) {
    this.isVisible = visible;
    this.callbacks.onMasksUpdated();
  }

  /**
   * Returns whether this media element meets the configured minimum pixel size for face analysis.
   * Filters out tiny UI icons, avatars, and tracking pixels.
   */
  hasAnalyzableSize() {
    const minSize = this.callbacks.getSettings().minElementSizePx ?? 48;
    const rect = this.element.getBoundingClientRect();
    const { width: intrinsicW, height: intrinsicH } = this.getIntrinsicSize();
    return (
      rect.width >= minSize &&
      rect.height >= minSize &&
      intrinsicW >= minSize &&
      intrinsicH >= minSize
    );
  }

  /**
   * Returns the intrinsic pixel dimensions of the underlying media element.
   * Subclasses override this to return naturalWidth/Height or videoWidth/Height.
   */
  getIntrinsicSize() {
    return { width: 0, height: 0 };
  }

  /**
   * Returns the maximum capture dimension for AI inference on this target.
   * Images default to maxInferenceDimension; VideoMediaTarget overrides this with videoInferenceDimension.
   */
  getMaxInferenceDimension() {
    return this.callbacks.getSettings().maxInferenceDimension ?? 1280;
  }

  /**
   * Draws the media element onto a scaled capture canvas and exports a compact JPEG data URL.
   * Throws SecurityError when the media element is cross-origin tainted without CORS headers.
   */
  captureElementAsDataUrl(asyncEncode = false, source = this.element) {
    const { width: intrinsicW, height: intrinsicH } = this.getIntrinsicSize();
    if (!intrinsicW || !intrinsicH) return null;

    const configured = this.getMaxInferenceDimension();
    const maxDim = configured === 0 ? 2560 : configured;
    const scale = Math.min(1, maxDim / Math.max(intrinsicW, intrinsicH));
    const width = Math.max(1, Math.round(intrinsicW * scale));
    const height = Math.max(1, Math.round(intrinsicH * scale));

    if (this.captureCanvas.width !== width) this.captureCanvas.width = width;
    if (this.captureCanvas.height !== height) this.captureCanvas.height = height;
    this.captureContext.clearRect(0, 0, width, height);
    this.captureContext.drawImage(source, 0, 0, width, height);
    if (asyncEncode) {
      return new Promise((resolve, reject) => {
        this.captureCanvas.toBlob(blob => {
          if (!blob) return resolve(null);
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        }, 'image/jpeg', 0.90);
      });
    }
    return this.captureCanvas.toDataURL('image/jpeg', 0.90);
  }

  /**
   * Returns whether OverlayCanvasHost should paint masks/debug boxes for this target.
   * VideoMediaTarget returns false while SyncedVideoBuffer renders directly onto its own synced canvas.
   */
  shouldDrawOnOverlayHost() {
    return true;
  }

  /**
   * Returns an optional buffered frame bundle ({ frameHandle, masks, debugFaces }) for synchronized rendering.
   * Default implementation returns null so OverlayCanvasHost draws only iris masks over native media.
   */
  getSyncedRenderFrame(_now) {
    return null;
  }

  /**
   * Returns the iris masks to draw for the current render timestamp.
   * Subclasses such as VideoMediaTarget can override this for smooth motion compensation.
   */
  getRenderableMasks(_now) {
    return this.masks;
  }

  /**
   * Returns cheek whisker geometries to draw for the current render timestamp.
   * Subclasses such as VideoMediaTarget can override this for motion prediction or buffer sync.
   */
  getRenderableWhiskers(_now = 0) {
    return this.whiskers;
  }

  /**
   * Returns debug face annotations aligned to the current render timestamp.
   * Subclasses such as VideoMediaTarget can offset lookup to match external frame buffers.
   */
  getDebugFaces(_now = 0) {
    return this.debugFaces;
  }

  /**
   * Stores newly computed IrisMaskGeometry, WhiskerGeometry, and debug boxes, then schedules a repaint.
   * Clears existing overlays when no qualifying faces are present.
   */
  applyAnalysisResult(masks, femaleFaceCount, debugFaces = [], whiskers = []) {
    if (this.isDisposed) return;
    this.masks = masks;
    this.whiskers = whiskers;
    this.femaleFaceCount = femaleFaceCount;
    this.debugFaces = debugFaces;
    this.callbacks.onMasksUpdated(true, this.shouldDrawOnOverlayHost());
  }
}
