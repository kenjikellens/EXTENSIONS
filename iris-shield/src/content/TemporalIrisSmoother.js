import { matchEyes } from './matchEyes.js';
import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';
import { WhiskerGeometry } from '../shared/WhiskerGeometry.js';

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
    this.smoothedWhiskers = [];
    this.lastWhiskerUpdatedAt = 0;
  }

  /**
   * Clears smoothed mask and whisker state so seeks or source changes do not drag artifacts across scenes.
   * Called on pause, seeked, ended, or dispose.
   */
  reset() {
    this.smoothedMasks = [];
    this.lastUpdatedAt = 0;
    this.smoothedWhiskers = [];
    this.lastWhiskerUpdatedAt = 0;
  }

  /**
   * Blends fresh AI-detected masks into the smoothed mask state and applies hold-over hysteresis.
   * Prevents brief single-frame misses or landmark jitter from strobing on video playback.
   */
  update(freshMasks, now = performance.now(), eyesHidden = false) {
    const incoming = Array.isArray(freshMasks) ? freshMasks : [];

    if (!incoming.length) {
      if (!eyesHidden && this.smoothedMasks.length && now - this.lastUpdatedAt <= TemporalIrisSmoother.HOLD_OVER_MS) {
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

    const matches = matchEyes(incoming, this.smoothedMasks, TemporalIrisSmoother.MAX_MATCH_DISTANCE);
    const nextSmoothed = incoming.map((mask) => {
      const prev = matches.get(mask);
      if (!prev) return mask;
      const jump = Math.hypot(mask.cx - prev.cx, mask.cy - prev.cy);
      const movement = Math.hypot((mask.cx - prev.cx) / mask.rx, (mask.cy - prev.cy) / mask.ry);
      const alpha = jump > TemporalIrisSmoother.SNAP_DISTANCE ? 1 : 0.36 + 0.57 * Math.min(1, movement / 0.4);
      if (alpha >= 1.0) return mask;

      const eyelidPolygon = prev.eyelidPolygon.length > 0 && prev.eyelidPolygon.length === mask.eyelidPolygon.length
        ? prev.eyelidPolygon.map(([px, py], i) => [
            px + (mask.eyelidPolygon[i][0] - px) * alpha,
            py + (mask.eyelidPolygon[i][1] - py) * alpha,
          ])
        : mask.eyelidPolygon;

      const scleraRgb = prev.scleraRgb.map((c, idx) => Math.round(c + ((mask.scleraRgb[idx] ?? c) - c) * alpha));
      return new IrisMaskGeometry({
        side: mask.side,
        eyePatch: mask.eyePatch,
        cx: prev.cx + (mask.cx - prev.cx) * alpha,
        cy: prev.cy + (mask.cy - prev.cy) * alpha,
        rx: prev.rx + (mask.rx - prev.rx) * alpha,
        ry: prev.ry + (mask.ry - prev.ry) * alpha,
        rotationRad: IrisMaskGeometry.lerpAngleRad(prev.rotationRad, mask.rotationRad, alpha),
        ambientLight: prev.ambientLight + (mask.ambientLight - prev.ambientLight) * alpha,
        scleraRgb,
        glint: IrisMaskGeometry.blendGlint(prev.glint, mask.glint, 0.32),
        eyelidPolygon,
      });
    });

    this.smoothedMasks = nextSmoothed;
    this.lastUpdatedAt = now;
    return this.smoothedMasks;
  }

  /**
   * Blends fresh cheek whisker geometries into smoothed state with brief hold-over hysteresis.
   * Prevents painted whiskers from jittering or blinking out across isolated frame misses.
   */
  updateWhiskers(freshWhiskers, now = performance.now()) {
    const incoming = Array.isArray(freshWhiskers) ? freshWhiskers : [];
    if (!incoming.length) {
      if (this.smoothedWhiskers.length && now - this.lastWhiskerUpdatedAt <= TemporalIrisSmoother.HOLD_OVER_MS) {
        return this.smoothedWhiskers;
      }
      this.smoothedWhiskers = [];
      return this.smoothedWhiskers;
    }

    if (!this.smoothedWhiskers.length || now - this.lastWhiskerUpdatedAt > TemporalIrisSmoother.HOLD_OVER_MS * 2) {
      this.smoothedWhiskers = incoming;
      this.lastWhiskerUpdatedAt = now;
      return this.smoothedWhiskers;
    }

    this.smoothedWhiskers = WhiskerGeometry.interpolateList(
      this.smoothedWhiskers,
      incoming,
      TemporalIrisSmoother.SMOOTH_ALPHA,
    );
    this.lastWhiskerUpdatedAt = now;
    return this.smoothedWhiskers;
  }
}
