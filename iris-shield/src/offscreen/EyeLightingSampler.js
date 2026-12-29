/**
 * Samples local perceptual brightness around detected eyes for realistic lighting and glare adaptation.
 */
export class EyeLightingSampler {
  static SAMPLE_SIZE = 8;
  static DEFAULT_LIGHT = 0.65;

  /**
   * Initializes a tiny reusable 8x8 scratch canvas for fast zero-stall luminance readbacks.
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
   * Returns a scalar in [0.15, 1.0] or DEFAULT_LIGHT when canvas pixels cannot be sampled.
   */
  sampleAroundMask(sourceCanvas, mask, frameWidth, frameHeight) {
    if (!this.context || !sourceCanvas || !mask || !frameWidth || !frameHeight) {
      return EyeLightingSampler.DEFAULT_LIGHT;
    }

    const halfW = Math.max(8, mask.rx * frameWidth * 3.0);
    const halfH = Math.max(8, mask.ry * frameHeight * 3.0);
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
      let sum = 0;
      const count = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        sum += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      }
      const avg = count > 0 ? sum / count : EyeLightingSampler.DEFAULT_LIGHT;
      return Math.min(1.0, Math.max(0.15, Math.round(avg * 100) / 100));
    } catch {
      return EyeLightingSampler.DEFAULT_LIGHT;
    }
  }
}
