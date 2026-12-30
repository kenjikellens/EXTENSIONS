import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';

// Check the displayed pixels because a face mesh can still predict an eye
// behind a hand. Batch all eye crops into one small canvas read per frame.
export class EyeVisibility {
  // Check the exact displayed frame, including frames between AI samples.
  // Search a small area around each projected eye using a single batched readback.
  filter(source, masks, width, height) {
    if (!masks.some(m => m.eyePatch)) return this.filterOccluded(source, masks, width, height);
    const sampled = this.sampleEyePatches(source, masks, width, height, 3);
    if (!sampled) return masks;
    const { pixels, stride } = sampled;
    const result = [];
    const patch = this.patch ??= new Float32Array(15 * 11);
    for (let i = 0; i < masks.length; i++) {
      const mask = masks[i];
      const offset = i * 15;
      const center = 3 * stride + offset + 3;
      if (!mask.eyePatch || Math.min(mask.rx * width, mask.ry * height) < 4) {
        if (EyeVisibility.hasEyeContrast(pixels, stride, center)) result.push(mask);
        continue;
      }
      for (let y = 0; y < 11; y++) {
        for (let x = 0; x < 15; x++) {
          const p = (y * stride + offset + x) * 4;
          patch[y * 15 + x] = (pixels[p] + 2 * pixels[p + 1] + pixels[p + 2]) / 4;
        }
      }
      const match = this.locate(mask.eyePatch, patch);
      if (!match) {
        if (EyeVisibility.hasEyeContrast(pixels, stride, center)) result.push(mask);
        continue;
      }
      const pos = center + Math.round(match.y) * stride + Math.round(match.x);
      if (match.score < 0.48 || !EyeVisibility.hasEyeContrast(pixels, stride, pos)) continue;
      if (match.score < 0.72 || Math.hypot(match.x, match.y) < 0.23) {
        result.push(mask);
        continue;
      }
      // Move the entire eye crop in pixel space, preserving the eyelid clipping contour.
      const c = Math.cos(mask.rotationRad), s = Math.sin(mask.rotationRad);
      const u = match.x * width * mask.rx * 5 / 14;
      const v = match.y * height * mask.ry * 5 / 14;
      const dx = (u * c - v * s) / width;
      const dy = (v * c + u * s) / height;
      result.push(new IrisMaskGeometry({
        ...mask, cx: mask.cx + dx, cy: mask.cy + dy,
        eyelidPolygon: mask.eyelidPolygon.map(([x, y]) => [x + dx, y + dy]),
      }));
    }
    return result;
  }

  // Zero-mean normalized correlation rejects uniform skin and tolerates exposure changes.
  // Fit a parabola around the peak to avoid stepping in whole sample pixels.
  locate(reference, patch) {
    const scores = this.scores ??= new Float32Array(49);
    let sum = 0, squares = 0;
    for (const value of reference) {
      sum += value;
      squares += value * value;
    }
    const energy = squares - sum * sum / 45;
    if (energy < 45 * 25) return null;
    let best = -Infinity, index = 0;
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        let total = 0, totalSq = 0, dot = 0, k = 0;
        for (let row = y; row < y + 5; row++) {
          for (let col = x; col < x + 9; col++) {
            const v = patch[row * 15 + col];
            total += v;
            totalSq += v * v;
            dot += reference[k++] * v;
          }
        }
        const variance = totalSq - total * total / 45;
        const correlation = variance < Math.max(45 * 16, energy * 0.08)
          ? 0 : (dot - sum * total / 45) / Math.sqrt(energy * variance);
        const score = correlation - 0.009 * ((x - 3) ** 2 + (y - 3) ** 2);
        scores[y * 7 + x] = score;
        if (score > best) {
          index = y * 7 + x;
          best = score;
        }
      }
    }
    const refine = (coord, step) => {
      if (!coord || coord === 6) return coord - 3;
      const l = scores[index - step], r = scores[index + step];
      return coord - 3 + 0.5 * (r - l) / Math.max(0.001, 2 * best - l - r);
    };
    return { x: refine(index % 7, 1), y: refine(Math.floor(index / 7), 7), score: best };
  }

  filterOccluded(source, masks, width, height, captureReference = false) {
    const sampled = this.sampleEyePatches(source, masks, width, height);
    if (!sampled) return masks;
    const { pixels, stride } = sampled;
    return masks.filter((mask, i) => {
      if (mask.rx * width < 3 || mask.ry * height < 3) return true;
      if (!EyeVisibility.hasEyeContrast(pixels, stride, i * 9)) return false;
      if (captureReference) {
        mask.eyePatch = Array.from({ length: 45 }, (_, j) => {
          const p = (Math.floor(j / 9) * stride + i * 9 + j % 9) * 4;
          return Math.round((pixels[p] + 2 * pixels[p + 1] + pixels[p + 2]) / 4);
        });
      }
      return true;
    });
  }

  sampleEyePatches(source, masks, width, height, margin = 0) {
    if (!masks.length || !width || !height) return null;
    try {
      if (!this.ctx) {
        this.ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      }
      const ctx = this.ctx;
      const w = 9 + 2 * margin, h = 5 + 2 * margin;
      const stride = w * masks.length;
      if (ctx.canvas.width !== stride) ctx.canvas.width = stride;
      if (ctx.canvas.height !== h) ctx.canvas.height = h;
      ctx.clearRect(0, 0, stride, h);
      masks.forEach(({ cx, cy, rx, ry, rotationRad }, i) => {
        ctx.save();
        ctx.translate(i * w + w / 2, h / 2);
        ctx.beginPath();
        ctx.rect(-w / 2, -h / 2, w, h);
        ctx.clip();
        ctx.scale(14 / (5 * rx * width), 14 / (5 * ry * height));
        ctx.rotate(-rotationRad);
        const pad = Math.ceil(Math.hypot(w * rx * width, h * ry * height) * 5 / 28) + 1;
        ctx.drawImage(source, cx * width - pad, cy * height - pad, 2 * pad, 2 * pad,
          -pad, -pad, 2 * pad, 2 * pad);
        ctx.restore();
      });
      return { pixels: ctx.getImageData(0, 0, stride, h).data, stride };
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
