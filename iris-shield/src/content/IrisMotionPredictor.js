import { matchEyes } from './matchEyes.js';
import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';

/**
 * Tracks per-iris motion across consecutive video frames and extrapolates positions to reduce visual lag.
 */
export class IrisMotionPredictor {
  static MAX_LINK_DISTANCE = 0.08;
  static MAX_LEAD_MS = 85;
  static MAX_STALE_MS = 320;
  static MAX_SHIFT_RATIO = 0.045;
  static VELOCITY_DAMPING = 0.75;

  /**
   * Initializes empty sample history and velocity vectors for a single video element.
   * Resets cleanly whenever playback pauses or seeks.
   */
  constructor() {
    this.currentMasks = [];
    this.velocities = [];
    this.capturedAt = 0;
    this.currentWhiskers = [];
    this.whiskerVelocities = [];
    this.whiskerCapturedAt = 0;
  }

  /**
   * Clears stored velocity state so paused or seeked frames render exact detected coordinates.
   * Preserves no stale motion vectors across video jumps.
   */
  resetMotion() {
    this.velocities = this.currentMasks.map(() => ({ vx: 0, vy: 0 }));
    this.whiskerVelocities = this.currentWhiskers.map(() => ({ vx: 0, vy: 0 }));
  }

  /**
   * Updates the predictor with a fresh frame's masks and the exact timestamp when the frame was captured.
   * Matches irises to the prior sample by nearest neighbor to compute damped screen-space velocities.
   */
  updateSample(masks, capturedAt) {
    const dt = capturedAt - this.capturedAt;
    const prevMasks = this.currentMasks;

    if (!prevMasks.length || dt <= 8 || dt > IrisMotionPredictor.MAX_STALE_MS) {
      this.currentMasks = masks;
      this.capturedAt = capturedAt;
      this.velocities = masks.map(() => ({ vx: 0, vy: 0 }));
      return;
    }

    const matches = matchEyes(masks, prevMasks, IrisMotionPredictor.MAX_LINK_DISTANCE);
    const nextVelocities = masks.map((mask) => {
      const prev = matches.get(mask);
      if (!prev) return { vx: 0, vy: 0 };
      return IrisMotionPredictor.velocity(mask.cx - prev.cx, mask.cy - prev.cy, dt, mask.rx * 0.18);
    });

    this.currentMasks = masks;
    this.velocities = nextVelocities;
    this.capturedAt = capturedAt;
  }

  /**
   * Returns IrisMaskGeometry instances shifted forward by elapsed frame latency when motion prediction is active.
   * Clamps extrapolation time and maximum offset to prevent overshoot when head movement stops abruptly.
   */
  getPredictedMasks(now = performance.now(), enabled = true) {
    if (!enabled || !this.currentMasks.length || !this.capturedAt) {
      return this.currentMasks;
    }

    const elapsed = now - this.capturedAt;
    if (elapsed <= 0 || elapsed > IrisMotionPredictor.MAX_STALE_MS) {
      return this.currentMasks;
    }

    const leadMs = Math.min(elapsed, IrisMotionPredictor.MAX_LEAD_MS);
    return this.currentMasks.map((mask, index) => {
      const vel = this.velocities[index];
      if (!vel || (vel.vx === 0 && vel.vy === 0)) return mask;

      const dx = IrisMotionPredictor.clampShift(vel.vx * leadMs);
      const dy = IrisMotionPredictor.clampShift(vel.vy * leadMs);
      if (dx === 0 && dy === 0) return mask;

      return new IrisMaskGeometry({
        side: mask.side,
        cx: mask.cx + dx,
        cy: mask.cy + dy,
        rx: mask.rx,
        ry: mask.ry,
        rotationRad: mask.rotationRad,
        ambientLight: mask.ambientLight,
        scleraRgb: mask.scleraRgb,
        glint: mask.glint,
        eyelidPolygon: mask.eyelidPolygon.map(([px, py]) => [px + dx, py + dy]),
      });
    });
  }

  /**
   * Updates damped face velocities for whisker geometry interpolation between video inferences.
   * Matches each face's cheek centroid against the prior frame within MAX_LINK_DISTANCE.
   */
  updateWhiskerSample(whiskers, capturedAt) {
    const dt = capturedAt - this.whiskerCapturedAt;
    const prevList = this.currentWhiskers;
    if (!prevList.length || dt <= 8 || dt > IrisMotionPredictor.MAX_STALE_MS) {
      this.currentWhiskers = whiskers;
      this.whiskerCapturedAt = capturedAt;
      this.whiskerVelocities = whiskers.map(() => ({ vx: 0, vy: 0 }));
      return;
    }

    const usedPrev = new Set();
    const nextVelocities = whiskers.map((item) => {
      const [cx, cy] = item.getCentroid();
      let best = null;
      let bestDist = IrisMotionPredictor.MAX_LINK_DISTANCE * 1.5;
      for (const prev of prevList) {
        if (usedPrev.has(prev)) continue;
        const [px, py] = prev.getCentroid();
        const d = Math.hypot(cx - px, cy - py);
        if (d <= bestDist) {
          bestDist = d;
          best = prev;
        }
      }
      if (!best) return { vx: 0, vy: 0 };
      usedPrev.add(best);
      const [px, py] = best.getCentroid();
      const span = Math.max(...item.cheeks.map(cheek => cheek.spanNorm));
      return IrisMotionPredictor.velocity(cx - px, cy - py, dt, span * 0.03);
    });

    this.currentWhiskers = whiskers;
    this.whiskerVelocities = nextVelocities;
    this.whiskerCapturedAt = capturedAt;
  }

  /**
   * Returns WhiskerGeometry instances shifted forward by elapsed frame latency during active motion prediction.
   * Clamps displacement inside [-MAX_SHIFT_RATIO, MAX_SHIFT_RATIO] to avoid overshoot on scene cuts.
   */
  getPredictedWhiskers(now = performance.now(), enabled = true) {
    if (!enabled || !this.currentWhiskers.length || !this.whiskerCapturedAt) {
      return this.currentWhiskers;
    }
    const elapsed = now - this.whiskerCapturedAt;
    if (elapsed <= 0 || elapsed > IrisMotionPredictor.MAX_STALE_MS) {
      return this.currentWhiskers;
    }
    const leadMs = Math.min(elapsed, IrisMotionPredictor.MAX_LEAD_MS);
    return this.currentWhiskers.map((item, idx) => {
      const vel = this.whiskerVelocities[idx];
      if (!vel || (vel.vx === 0 && vel.vy === 0)) return item;
      const dx = IrisMotionPredictor.clampShift(vel.vx * leadMs);
      const dy = IrisMotionPredictor.clampShift(vel.vy * leadMs);
      return item.shiftBy(dx, dy);
    });
  }

  // Tiny landmark fluctuations should not be multiplied into visible movement.
  static velocity(dx, dy, dt, noiseScale) {
    const confidence = noiseScale > 0 ? Math.min(1, Math.hypot(dx, dy) / noiseScale) : 1;
    const gain = IrisMotionPredictor.VELOCITY_DAMPING * confidence / dt;
    return { vx: dx * gain, vy: dy * gain };
  }

  /**
   * Clamps a single-axis extrapolated displacement inside [-MAX_SHIFT_RATIO, MAX_SHIFT_RATIO].
   * Pure bounds helper preventing visual artifacts during sudden scene cuts.
   */
  static clampShift(delta) {
    const max = IrisMotionPredictor.MAX_SHIFT_RATIO;
    return Math.min(max, Math.max(-max, delta));
  }
}
