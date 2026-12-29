import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';

/**
 * Smooths iris positions across frames with EMA filtering and short hold-over hysteresis to prevent flickering.
 */
export class TemporalIrisSmoother {
  static SMOOTH_ALPHA = 0.78;
  static MAX_MATCH_DISTANCE = 0.14;
  static SNAP_DISTANCE = 0.06;
  static HOLD_OVER_MS = 180;

  /**
   * Initializes smoothed mask history and last-seen timestamp for one media element.
   * Resets cleanly when video playback pauses or seeks.
   */
  constructor() {
    this.smoothedMasks = [];
    this.lastUpdatedAt = 0;
  }

  /**
   * Clears smoothed state so seeks or source changes do not drag masks from prior scenes.
   * Called on pause, seeked, ended, or dispose.
   */
  reset() {
    this.smoothedMasks = [];
    this.lastUpdatedAt = 0;
  }

  /**
   * Blends fresh AI-detected masks into the smoothed mask state and applies hold-over hysteresis.
   * Prevents brief single-frame misses or landmark jitter from strobing on video playback.
   */
  update(freshMasks, now = performance.now()) {
    const incoming = Array.isArray(freshMasks) ? freshMasks : [];

    if (!incoming.length) {
      if (this.smoothedMasks.length && now - this.lastUpdatedAt <= TemporalIrisSmoother.HOLD_OVER_MS) {
        return this.smoothedMasks;
      }
      this.smoothedMasks = [];
      return this.smoothedMasks;
    }

    if (!this.smoothedMasks.length || now - this.lastUpdatedAt > TemporalIrisSmoother.HOLD_OVER_MS * 2) {
      this.smoothedMasks = incoming;
      this.lastUpdatedAt = now;
      return this.smoothedMasks;
    }

    const usedPrev = new Set();
    const nextSmoothed = incoming.map((mask) => {
      const matchIdx = this.findNearestIndex(mask, this.smoothedMasks, usedPrev);
      if (matchIdx < 0) return mask;

      usedPrev.add(matchIdx);
      const prev = this.smoothedMasks[matchIdx];
      const jump = Math.hypot(mask.cx - prev.cx, mask.cy - prev.cy);
      const alpha = jump > TemporalIrisSmoother.SNAP_DISTANCE ? 1.0 : TemporalIrisSmoother.SMOOTH_ALPHA;
      if (alpha >= 1.0) return mask;

      const eyelidPolygon = prev.eyelidPolygon.length > 0 && prev.eyelidPolygon.length === mask.eyelidPolygon.length
        ? prev.eyelidPolygon.map(([px, py], i) => [
            px + (mask.eyelidPolygon[i][0] - px) * alpha,
            py + (mask.eyelidPolygon[i][1] - py) * alpha,
          ])
        : mask.eyelidPolygon;

      return new IrisMaskGeometry({
        cx: prev.cx + (mask.cx - prev.cx) * alpha,
        cy: prev.cy + (mask.cy - prev.cy) * alpha,
        rx: prev.rx + (mask.rx - prev.rx) * alpha,
        ry: prev.ry + (mask.ry - prev.ry) * alpha,
        rotationRad: IrisMaskGeometry.lerpAngleRad(prev.rotationRad, mask.rotationRad, alpha),
        eyelidPolygon,
      });
    });

    this.smoothedMasks = nextSmoothed;
    this.lastUpdatedAt = now;
    return this.smoothedMasks;
  }

  /**
   * Finds the nearest unused previous iris geometry within MAX_MATCH_DISTANCE.
   * Returns -1 when no close match exists across consecutive frames.
   */
  findNearestIndex(target, candidates, usedSet) {
    let bestIdx = -1;
    let bestDist = TemporalIrisSmoother.MAX_MATCH_DISTANCE;
    for (let i = 0; i < candidates.length; i++) {
      if (usedSet.has(i)) continue;
      const dist = Math.hypot(target.cx - candidates[i].cx, target.cy - candidates[i].cy);
      if (dist <= bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  }
}
