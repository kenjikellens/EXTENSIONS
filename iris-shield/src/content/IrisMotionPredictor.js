import { WhiskerGeometry } from '../shared/WhiskerGeometry.js';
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
  constructor(video = null) {
    this.video = video;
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
    this.whiskerVelocities = this.currentWhiskers.map(() => null);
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
      const velocity = IrisMotionPredictor.velocity(mask.cx - prev.cx, mask.cy - prev.cy, dt, mask.rx * 0.18);
      velocity.spin = IrisMotionPredictor.spin(mask.rotationRad - prev.rotationRad, dt);
      return velocity;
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
      if (!vel) return mask;
      const dx = IrisMotionPredictor.clampShift(vel.vx * leadMs);
      const dy = IrisMotionPredictor.clampShift(vel.vy * leadMs);
      const angle = IrisMotionPredictor.turn(vel.spin, leadMs);
      if (!dx && !dy && !angle) return mask;
      const move = this.transform(mask.cx, mask.cy, dx, dy, angle);
      return new IrisMaskGeometry({
        ...mask,
        cx: mask.cx + dx,
        cy: mask.cy + dy,
        rotationRad: mask.rotationRad + angle,
        eyelidPolygon: mask.eyelidPolygon.map(move),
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
      this.whiskerVelocities = whiskers.map(() => null);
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
      if (!best) return null;
      usedPrev.add(best);
      // Turning a head can move the two cheeks in opposite directions.
      // Keep independent velocities so a disappearing cheek cannot shift the other.
      return item.cheeks.map(cheek => {
        const old = best.cheeks.find(c => c.side === cheek.side);
        if (!old) return null;
        const velocity = IrisMotionPredictor.velocity(cheek.centerX - old.centerX,
          cheek.centerY - old.centerY, dt, cheek.spanNorm * 0.03);
        velocity.spin = IrisMotionPredictor.spin(this.cheekAngle(cheek) - this.cheekAngle(old), dt);
        return velocity;
      });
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
      const velocities = this.whiskerVelocities[idx];
      if (!Array.isArray(velocities)) return item;
      const cheeks = item.cheeks.map((cheek, i) => {
        const vel = velocities[i];
        if (!vel) return cheek;
        const dx = IrisMotionPredictor.clampShift(vel.vx * leadMs);
        const dy = IrisMotionPredictor.clampShift(vel.vy * leadMs);
        const angle = IrisMotionPredictor.turn(vel.spin, leadMs);
        if (!dx && !dy && !angle) return cheek;
        const move = this.transform(cheek.centerX, cheek.centerY, dx, dy, angle);
        return {
          ...cheek, centerX: cheek.centerX + dx, centerY: cheek.centerY + dy,
          strokes: cheek.strokes.map(s => ({
            ...s, start: move(s.start), control: move(s.control), end: move(s.end),
          })),
        };
      });
      return new WhiskerGeometry({ cheeks, ambientLight: item.ambientLight });
    });
  }

  get aspect() {
    return this.video?.videoWidth && this.video.videoHeight ? this.video.videoWidth / this.video.videoHeight : 1;
  }

  cheekAngle(cheek) {
    const stroke = cheek.strokes[1] ?? cheek.strokes[0];
    return Math.atan2(stroke.end[1] - stroke.start[1], (stroke.end[0] - stroke.start[0]) * this.aspect);
  }

  transform(cx, cy, dx, dy, angle) {
    const c = Math.cos(angle), s = Math.sin(angle), aspect = this.aspect;
    return ([x, y]) => [
      cx + dx + c * (x - cx) - s * (y - cy) / aspect,
      cy + dy + s * (x - cx) * aspect + c * (y - cy),
    ];
  }

  static spin(delta, dt) {
    const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
    if (Math.abs(angle) < 0.014 || Math.abs(angle) > 0.55) return 0;
    return 0.75 * angle / dt;
  }

  static turn(spin, leadMs) {
    return Math.max(-0.18, Math.min(0.18, (spin || 0) * Math.min(60, leadMs)));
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
