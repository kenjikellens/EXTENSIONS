import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';

// Check the displayed pixels because a face mesh can still predict an eye
// behind a hand. Batch all eye crops into one small canvas read per frame.
export class EyeVisibility {
  /**
   * Evaluates pixel contrast around each eye and removes occluded eyes while preserving exact AI coordinates.
   * Prevents 1D shadow shifts from pulling sub-pixel MediaPipe iris masks off center during video motion.
   */
  filter(source, masks, width, height) {
    return this.filterOccluded(source, masks, width, height);
  }

  /**
   * Filters out masks occluded by hands, microphones, or foreground objects without shifting landmarks.
   * Safe to run inside OffscreenAnalyzer for static photos and unbuffered video frames.
   */
  filterOccluded(source, masks, width, height) {
    const sampled = this.sampleEyePatches(source, masks, width, height);
    if (!sampled) return masks;

    const { pixels, stride } = sampled;
    return masks.filter((mask, i) => {
      if (mask.rx * width < 3 || mask.ry * height < 3) return true;
      return EyeVisibility.hasEyeContrast(pixels, stride, i * 9);
    });
  }

  /**
   * Samples compact 9x5 rotated luminance patches centered on every candidate mask in one batched readback.
   * Returns null when pixel reading fails or source bounds are empty.
   */
  sampleEyePatches(source, masks, width, height) {
    if (!masks.length || !width || !height) return null;
    try {
      if (!this.ctx) {
        const canvas = document.createElement('canvas');
        canvas.height = 5;
        this.ctx = canvas.getContext('2d', { willReadFrequently: true });
      }
      const ctx = this.ctx;
      const stride = 9 * masks.length;
      if (ctx.canvas.width !== stride) ctx.canvas.width = stride;
      ctx.clearRect(0, 0, stride, 5);
      masks.forEach(({ cx, cy, rx, ry, rotationRad }, i) => {
        ctx.setTransform(1, 0, 0, 1, i * 9 + 4.5, 2.5);
        ctx.save();
        ctx.beginPath();
        ctx.rect(-4.5, -2.5, 9, 5);
        ctx.clip();
        ctx.rotate(-rotationRad);
        const w = rx * width * 5;
        const h = ry * height * 5;
        ctx.drawImage(source, cx * width - w / 2, cy * height - h / 2, w, h, -7, -7, 14, 14);
        ctx.restore();
      });
      ctx.resetTransform();
      return { pixels: ctx.getImageData(0, 0, stride, 5).data, stride };
    } catch {
      this.ctx = null;
      return null;
    }
  }

  // Estimate the iris centre along the eyelid axis. Both sides must be
  // brighter than the centre, so a single shadow edge cannot pull the mask.
  static alignPupil(mask, pixels, stride, offset, width, height) {
    const columns = [];
    for (let x = 0; x < 9; x++) {
      let sum = 0;
      for (let y = 1; y <= 3; y++) {
        const p = 4 * (y * stride + offset + x);
        if (pixels[p + 3] !== 255) return mask;
        sum += pixels[p] + 2 * pixels[p + 1] + pixels[p + 2];
      }
      columns.push(sum / 12);
    }
    const reference = Math.min(columns[0], columns[8]);
    const contrast = reference - Math.min(...columns.slice(3, 6));
    if (contrast < 24) return mask;
    let weight = 0;
    let moment = 0;
    for (let x = 1; x <= 7; x++) {
      const darkness = Math.max(0, reference - columns[x] - contrast * 0.2);
      weight += darkness;
      moment += darkness * (x - 4);
    }
    const shift = Math.max(-1.5, Math.min(1.5, moment / weight));
    if (Math.abs(shift) < 0.15) return mask;
    const dx = shift * mask.rx * 5 / 14 * 0.85;
    return new IrisMaskGeometry({
      ...mask,
      cx: mask.cx + dx * Math.cos(mask.rotationRad),
      cy: mask.cy + dx * width / height * Math.sin(mask.rotationRad),
    });
  }

  /**
   * Verifies that the sampled eye patch shows a genuine dark central pupil surrounded by brighter eye contrast.
   * Rejects flat foreground obstructions such as hands, microphones, or bright shadows covering an eye.
   */
  static hasEyeContrast(pixels, stride, offset) {
    let low = 255;
    let high = 0;
    let pupil = 255;
    let surround = 0;
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 9; x++) {
        const p = 4 * (y * stride + offset + x);
        if (pixels[p + 3] < 255) return true;
        const luma = (pixels[p] + 2 * pixels[p + 1] + pixels[p + 2]) / 4;
        low = Math.min(low, luma);
        high = Math.max(high, luma);
        if (x >= 3 && x <= 5 && y >= 1 && y <= 3) pupil = Math.min(pupil, luma);
        if (x <= 1 || x >= 7) surround = Math.max(surround, luma);
      }
    }
    return high - low >= 18 && pupil <= surround - 8;
  }
}
