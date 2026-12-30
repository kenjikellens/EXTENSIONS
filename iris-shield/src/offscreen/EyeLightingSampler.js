/**
 * Samples local perceptual brightness around detected eyes for realistic lighting and glare adaptation.
 */
export class EyeLightingSampler {
  static SAMPLE_WIDTH = 32;
  static SAMPLE_HEIGHT = 16;
  static DEFAULT_LIGHT = 0.65;
  static DEFAULT_SCLERA = [228, 224, 220];

  /**
   * Initializes a tiny reusable 32x16 scratch canvas for fast zero-stall luminance and sclera readbacks.
   * Defers canvas allocation cleanly when running outside a browser DOM environment.
   */
  constructor() {
    this.canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (this.canvas) {
      this.canvas.width = EyeLightingSampler.SAMPLE_WIDTH;
      this.canvas.height = EyeLightingSampler.SAMPLE_HEIGHT;
      this.context = this.canvas.getContext('2d', { willReadFrequently: true });
    } else {
      this.context = null;
    }
  }

  /**
   * Measures average normalized ambient luminance around a mask's eye neighborhood in sourceCanvas.
   * Delegates to sampleEyeAppearance for shared pixel sampling.
   */
  sampleAroundMask(sourceCanvas, mask, frameWidth, frameHeight) {
    return this.sampleEyeAppearance(sourceCanvas, mask, frameWidth, frameHeight).ambientLight;
  }

  /**
   * Samples both surrounding ambient luminance and the sclera's natural RGB tone flanking the iris.
   * Bounds the sample box inside eyelid corners when available and prefers bright low-chroma sclera pixels.
   */
  sampleEyeAppearance(sourceCanvas, mask, frameWidth, frameHeight) {
    const fallback = {
      ambientLight: EyeLightingSampler.DEFAULT_LIGHT,
      scleraRgb: [...EyeLightingSampler.DEFAULT_SCLERA],
    };
    if (!this.context || !sourceCanvas || !mask || !frameWidth || !frameHeight) {
      return fallback;
    }

    const rxPx = mask.rx * frameWidth;
    const ryPx = mask.ry * frameHeight;
    if (rxPx < 1 || ryPx < 1) return fallback;
    const w = EyeLightingSampler.SAMPLE_WIDTH;
    const h = EyeLightingSampler.SAMPLE_HEIGHT;
    const angle = mask.rotationRad || 0;
    try {
      // The center 16x16 square represents the lens in its own coordinate system.
      // Both flanks and the reflection come from a single readback.
      const ctx = this.context;
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      try {
        ctx.translate(w / 2, h / 2);
        ctx.scale(8 / rxPx, 8 / ryPx);
        ctx.rotate(-angle);
        const pad = Math.ceil(Math.hypot(2 * rxPx, ryPx)) + 1;
        ctx.drawImage(sourceCanvas, mask.cx * frameWidth - pad, mask.cy * frameHeight - pad,
          2 * pad, 2 * pad, -pad, -pad, 2 * pad, 2 * pad);
      } finally {
        ctx.restore();
      }
      const { data } = ctx.getImageData(0, 0, w, h);
      const luminance = this.luminance ??= new Float32Array(w * h);
      let valid = 0;
      let lumaSum = 0;
      const flankSamples = [];
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const polygon = mask.eyelidPolygon;
      const count = data.length / 4;

      for (let idx = 0; idx < count; idx++) {
        const p = idx * 4;
        if (data[p + 3] < 200) {
          luminance[idx] = 0;
          continue;
        }
        valid++;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        lumaSum += luma;

        luminance[idx] = luma;
        const col = idx % w;
        const row = Math.floor(idx / w);
        const isScleraFlank = (col < 8 || col >= 24) && row >= 5 && row < 11;
        if (isScleraFlank) {
          // Reject skin at the corners using the same transform as the sample canvas.
          if (polygon?.length >= 3) {
            const dx = (col + 0.5 - w / 2) * rxPx / 8;
            const dy = (row + 0.5 - h / 2) * ryPx / 8;
            const x = mask.cx + (dx * cos - dy * sin) / frameWidth;
            const y = mask.cy + (dx * sin + dy * cos) / frameHeight;
            if (!EyeLightingSampler.insideLids(polygon, x, y)) continue;
          }
          const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
          const whiteness = luma - chroma * 0.24;
          flankSamples.push({ whiteness, r, g, b });
        }
      }

      if (!valid) return fallback;
      const ambientLight = Math.min(1.0, Math.max(0.15, Math.round((lumaSum / valid) * 100) / 100));
      flankSamples.sort((a, b) => b.whiteness - a.whiteness);
      const topFlanks = flankSamples.slice(0, Math.max(2, Math.ceil(flankSamples.length * 0.35)));
      const sampledRgb = topFlanks.length > 0
        ? [
            Math.round(topFlanks.reduce((s, c) => s + c.r, 0) / topFlanks.length),
            Math.round(topFlanks.reduce((s, c) => s + c.g, 0) / topFlanks.length),
            Math.round(topFlanks.reduce((s, c) => s + c.b, 0) / topFlanks.length),
          ]
        : [...EyeLightingSampler.DEFAULT_SCLERA];

      // Preserve light colour, including yellow/orange casts. With very
      // little visible eye white, reduce the influence of individual pixels.
      const brightest = Math.max(...sampledRgb);
      const confidence = Math.min(1, flankSamples.length / 12);
      const tint = Math.min(1, 0.56 * brightest / Math.max(1, brightest - Math.min(...sampledRgb)));
      const scleraRgb = sampledRgb.map(channel =>
        Math.round(brightest + (channel - brightest) * tint * confidence));
      const glint = Math.min(rxPx, ryPx) >= 5 && valid === count
        ? EyeLightingSampler.findGlint(luminance)
        : null;
      return { ambientLight, scleraRgb, glint };
    } catch {
      return fallback;
    }
  }

  static insideLids(points, x, y) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i], [bx, by] = points[j];
      if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
    }
    return inside;
  }

  // Prefer a compact bright peak surrounded by darker iris in all four directions.
  // A broad bright edge (sclera or skin) should not move the reflection.
  static findGlint(luma) {
    const w = EyeLightingSampler.SAMPLE_WIDTH;
    let best = 0.13;
    let peak = -1;
    for (let y = 3; y < 13; y++) {
      for (let x = 11; x < 21; x++) {
        if ((x - 15.5) ** 2 + (y - 7.5) ** 2 > 29) continue;
        const i = y * w + x;
        if (luma[i] < 0.46) continue;
        const contrast = luma[i] - Math.max(luma[i - 3], luma[i + 3], luma[i - 3*w], luma[i + 3*w]);
        if (contrast > best) {
          best = contrast;
          peak = i;
        }
      }
    }
    if (peak < 0) return null;
    let sx = 0, sy = 0, sum = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const weight = Math.max(0, luma[peak + dy * w + dx] - (luma[peak] - best));
        sx += dx * weight;
        sy += dy * weight;
        sum += weight;
      }
    }
    return {
      x: (peak % w + sx / sum - 15.5) / 8,
      y: (Math.floor(peak / w) + sy / sum - 7.5) / 8,
      strength: Math.min(1, best * 1.35),
    };
  }
}
