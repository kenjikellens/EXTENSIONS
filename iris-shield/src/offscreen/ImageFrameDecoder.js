/**
 * Decodes serialized image data URLs into bounded HTMLCanvasElement instances for inference.
 */
export class ImageFrameDecoder {
  static DEFAULT_MAX_DIMENSION = 960;

  /**
   * Initializes a reusable offscreen DOM canvas for decoding incoming image frames.
   * Avoids repeated DOM allocation across high-frequency video frame inferences.
   */
  constructor(maxDimension = ImageFrameDecoder.DEFAULT_MAX_DIMENSION) {
    this.defaultMaxDimension = maxDimension;
    this.canvas = document.createElement('canvas');
    this.context = this.canvas.getContext('2d', { willReadFrequently: false });
  }

  /**
   * Decodes a base64 or blob image URL into the internal canvas scaled within maxDimension.
   * Frees the intermediate ImageBitmap immediately after drawing to keep GPU memory bounded.
   */
  async decodeToCanvas(dataUrl, maxDimension = this.defaultMaxDimension) {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);

    try {
      const requested = Number(maxDimension);
      const bound = requested === 0 ? 2560 : Math.max(320, requested || this.defaultMaxDimension);
      const scale = Math.min(1, bound / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      if (this.canvas.width !== width) this.canvas.width = width;
      if (this.canvas.height !== height) this.canvas.height = height;
      this.context.clearRect(0, 0, width, height);
      this.context.drawImage(bitmap, 0, 0, width, height);
      return { canvas: this.canvas, width, height };
    } finally {
      bitmap.close();
    }
  }
}
