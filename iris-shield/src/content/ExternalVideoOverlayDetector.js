/**
 * Detects third-party video replacement canvases (such as SmoothFrames) so overlays cooperate cleanly.
 */
export class ExternalVideoOverlayDetector {
  static OWN_CANVAS_ATTR = 'data-iris-shield-video';
  static SMOOTHFRAMES_ATTR = 'data-smoothframes';
  static MIN_OVERLAP_RATIO = 0.7;
  static DEFAULT_SMOOTHFRAMES_LAG_MULTIPLIER = 1.85;
  static MIN_SMOOTHFRAMES_DELAY_MS = 25;
  static MAX_SMOOTHFRAMES_DELAY_MS = 130;

  /**
   * Finds an active non-Iris-Shield sibling canvas covering at least 70% of videoElement's screen box.
   * Returns { element, isSmoothFrames } when found, or null when the native video surface is unoccluded.
   */
  static detect(videoElement) {
    if (!videoElement?.parentNode || typeof videoElement.getBoundingClientRect !== 'function') {
      return null;
    }

    const candidates = ExternalVideoOverlayDetector.collectCandidateCanvases(videoElement);
    if (!candidates.length) return null;

    const videoRect = videoElement.getBoundingClientRect();
    if (videoRect.width <= 0 || videoRect.height <= 0) return null;

    for (const canvas of candidates) {
      if (!ExternalVideoOverlayDetector.isCanvasActive(canvas, videoRect)) continue;
      return {
        element: canvas,
        isSmoothFrames: canvas.hasAttribute(ExternalVideoOverlayDetector.SMOOTHFRAMES_ATTR),
      };
    }
    return null;
  }

  /**
   * Estimates the display frame lag in milliseconds for an active external video overlay canvas.
   * Matches SmoothFrames' 1.5-to-2 source frame lookahead pipeline while leaving unknown overlays at 0 ms.
   */
  static estimateDelayMs(overlayInfo, frameDurationMs = 33.33) {
    if (!overlayInfo) return 0;
    const explicit = Number(overlayInfo.element?.dataset?.smoothframesDelay);
    if (Number.isFinite(explicit) && explicit >= 0) {
      return Math.min(250, explicit);
    }
    if (!overlayInfo.isSmoothFrames) return 0;

    const fd = Number.isFinite(frameDurationMs) && frameDurationMs > 4 ? frameDurationMs : 33.33;
    return Math.min(
      ExternalVideoOverlayDetector.MAX_SMOOTHFRAMES_DELAY_MS,
      Math.max(
        ExternalVideoOverlayDetector.MIN_SMOOTHFRAMES_DELAY_MS,
        fd * ExternalVideoOverlayDetector.DEFAULT_SMOOTHFRAMES_LAG_MULTIPLIER,
      ),
    );
  }

  /**
   * Gathers sibling <canvas> elements adjacent to videoElement inside its parent container.
   * Ignores Iris Shield's own buffered canvas so it never mistakes itself for another extension.
   */
  static collectCandidateCanvases(videoElement) {
    const children = videoElement.parentNode?.children;
    if (!children) return [];

    const result = [];
    for (const node of children) {
      if (node === videoElement) continue;
      if (node.tagName === 'CANVAS' && !node.hasAttribute(ExternalVideoOverlayDetector.OWN_CANVAS_ATTR)) {
        result.push(node);
      }
    }
    return result;
  }

  /**
   * Verifies that a candidate canvas is visually displayed, opaque enough to replace video, and overlaps videoElement.
   * Ignores transparent HUD/subtitle canvases so Iris Shield's buffer delay stays active on normal players.
   */
  static isCanvasActive(canvas, videoRect) {
    const isSmoothFrames = canvas.hasAttribute(ExternalVideoOverlayDetector.SMOOTHFRAMES_ATTR);
    if (typeof getComputedStyle === 'function') {
      const style = getComputedStyle(canvas);
      if (style.display === 'none' || style.visibility === 'hidden' || Number.parseFloat(style.opacity) <= 0.05) {
        return false;
      }
      if (!isSmoothFrames && ExternalVideoOverlayDetector.isTransparentBackground(style.backgroundColor)) {
        return false;
      }
    } else if (canvas.style?.display === 'none') {
      return false;
    }

    if (typeof canvas.getBoundingClientRect !== 'function') return true;
    const canvasRect = canvas.getBoundingClientRect();
    if (canvasRect.width <= 0 || canvasRect.height <= 0) return false;

    const overlapW = Math.max(0, Math.min(videoRect.right, canvasRect.right) - Math.max(videoRect.left, canvasRect.left));
    const overlapH = Math.max(0, Math.min(videoRect.bottom, canvasRect.bottom) - Math.max(videoRect.top, canvasRect.top));
    const overlapArea = overlapW * overlapH;
    const videoArea = videoRect.width * videoRect.height;
    return videoArea > 0 && overlapArea / videoArea >= ExternalVideoOverlayDetector.MIN_OVERLAP_RATIO;
  }

  /**
   * Checks whether a computed CSS backgroundColor is effectively transparent.
   * Ensures non-video HUD canvases do not falsely disable SyncedVideoBuffer.
   */
  static isTransparentBackground(bgColor) {
    const val = String(bgColor ?? '').trim().toLowerCase();
    if (!val || val === 'transparent') return true;
    const rgba = /^rgba\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\s*\)$/.exec(val);
    return rgba ? Number.parseFloat(rgba[1]) < 0.5 : false;
  }
}
