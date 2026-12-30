/**
 * Samples local perceptual brightness around detected eyes for realistic lighting and glare adaptation.
 */
export class EyeLightingSampler {
  static SAMPLE_SIZE = 8;
  static DEFAULT_LIGHT = 0.65;
  static DEFAULT_SCLERA = [228, 224, 220];

  /**
   * Initializes a tiny reusable 8x8 scratch canvas for fast zero-stall luminance and sclera readbacks.
   * Defers canvas allocation cleanly when running outside a browser DOM environment.
   */
  constructor() {
    this.canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (this.canvas) {
      this.canvas.width = EyeLightingSampler.SAMPLE_SIZE;
      this.canvas.height = EyeLightingSampler.SAMPLE_SIZE;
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

    const rxPx = Math.max(4, mask.rx * frameWidth);
    const ryPx = Math.max(3, mask.ry * frameHeight);
    let halfW = rxPx * 1.7;
    if (Array.isArray(mask.eyelidPolygon) && mask.eyelidPolygon.length >= 4) {
      let minX = 1;
      let maxX = 0;
      for (const [px] of mask.eyelidPolygon) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
      }
      const lidHalfW = ((maxX - minX) * frameWidth) * 0.45;
      halfW = Math.min(rxPx * 1.9, Math.max(rxPx * 1.25, lidHalfW));
    }
    const halfH = Math.max(3, ryPx * 0.85);
    const cxPx = mask.cx * frameWidth;
    const cyPx = mask.cy * frameHeight;
    const sx = Math.max(0, Math.floor(cxPx - halfW));
    const sy = Math.max(0, Math.floor(cyPx - halfH));
    const sw = Math.max(2, Math.min(frameWidth - sx, Math.ceil(halfW * 2)));
    const sh = Math.max(2, Math.min(frameHeight - sy, Math.ceil(halfH * 2)));

    try {
      const size = EyeLightingSampler.SAMPLE_SIZE;
      this.context.clearRect(0, 0, size, size);
      this.context.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, size, size);
      const { data } = this.context.getImageData(0, 0, size, size);

      let lumaSum = 0;
      const flankSamples = [];
      const count = data.length / 4;

      for (let idx = 0; idx < count; idx++) {
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        lumaSum += luma;

        const col = idx % size;
        const row = Math.floor(idx / size);
        const isScleraFlank = (col === 1 || col === 2 || col === size - 3 || col === size - 2)
          && row >= 2 && row <= size - 3;
        if (isScleraFlank) {
          const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
          const whiteness = luma - chroma * 0.85;
          flankSamples.push({ whiteness, r, g, b });
        }
      }

      const ambientLight = Math.min(1.0, Math.max(0.15, Math.round((lumaSum / Math.max(1, count)) * 100) / 100));
      flankSamples.sort((a, b) => b.whiteness - a.whiteness);
      const topFlanks = flankSamples.slice(0, Math.max(2, Math.ceil(flankSamples.length * 0.35)));
      const scleraRgb = topFlanks.length > 0
        ? [
            Math.round(topFlanks.reduce((s, c) => s + c.r, 0) / topFlanks.length),
            Math.round(topFlanks.reduce((s, c) => s + c.g, 0) / topFlanks.length),
            Math.round(topFlanks.reduce((s, c) => s + c.b, 0) / topFlanks.length),
          ]
        : [...EyeLightingSampler.DEFAULT_SCLERA];

      return { ambientLight, scleraRgb };
    } catch {
      return fallback;
    }
  }
}
