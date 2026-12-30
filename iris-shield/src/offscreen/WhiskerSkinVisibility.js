import { WhiskerGeometry } from '../shared/WhiskerGeometry.js';

/**
 * Samples cheek pixels against exposed facial skin tones to hide or shorten whiskers covered by hair or hands.
 */
export class WhiskerSkinVisibility {
  static SAMPLES_PER_STROKE = 9;
  static MAX_SKIN_LUMA_DROP = 70;
  static MAX_SKIN_LUMA_RISE = 78;
  static MAX_SKIN_CHROMA_DIFF = 38;

  /**
   * Initializes reusable offscreen canvas state for batched facial skin and stroke sampling.
   * Avoids allocating temporary DOM canvases on every frame.
   */
  constructor() {
    this.canvas = null;
    this.ctx = null;
  }

  /**
   * Evaluates each face's whisker strokes against actual pixel data and trims strokes occluded by hair.
   * Returns updated WhiskerGeometry instances whose visibleReach stops smoothly before hair boundaries.
   */
  filterOccluded(source, faceWhiskerPairs, width, height) {
    if (!source || !Array.isArray(faceWhiskerPairs) || !faceWhiskerPairs.length || !width || !height) {
      return faceWhiskerPairs.map((pair) => pair.geometry).filter(Boolean);
    }

    const ctx = this.ensureContext();
    if (!ctx) return faceWhiskerPairs.map((pair) => pair.geometry).filter(Boolean);

    const results = [];
    for (const { face, geometry } of faceWhiskerPairs) {
      if (!geometry) continue;
      const trimmed = this.evaluateFaceWhiskers(ctx, source, face, geometry, width, height);
      if (trimmed) results.push(trimmed);
    }
    return results;
  }

  /**
   * Lazily allocates a tiny 2D sampling canvas with willReadFrequently enabled.
   * Returns null in headless Node environments lacking document.createElement.
   */
  ensureContext() {
    if (this.ctx) return this.ctx;
    if (typeof document === 'undefined') return null;
    this.canvas = document.createElement('canvas');
    this.canvas.height = 1;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    return this.ctx;
  }

  /**
   * Samples nasal-bridge and inner-cheek reference skin plus points along every whisker stroke in one readback.
   * Computes skin continuity per stroke and clips or drops segments masked by hair strands.
   */
  evaluateFaceWhiskers(ctx, source, face, geometry, width, height) {
    const refPoints = WhiskerSkinVisibility.getSkinReferencePoints(face, width, height);
    const strokeSampleList = [];
    for (const cheek of geometry.cheeks) {
      for (const stroke of cheek.strokes) {
        strokeSampleList.push(WhiskerSkinVisibility.sampleStrokePoints(stroke, width, height));
      }
    }

    const totalPoints = refPoints.length + strokeSampleList.length * WhiskerSkinVisibility.SAMPLES_PER_STROKE;
    if (!totalPoints || refPoints.length < 2) return geometry;

    try {
      if (ctx.canvas.width !== totalPoints) ctx.canvas.width = totalPoints;
      ctx.clearRect(0, 0, totalPoints, 1);

      let col = 0;
      for (const [px, py] of refPoints) {
        this.drawSamplePixel(ctx, source, col++, px, py, width, height);
      }
      for (const pts of strokeSampleList) {
        for (const [px, py] of pts) {
          this.drawSamplePixel(ctx, source, col++, px, py, width, height);
        }
      }

      const data = ctx.getImageData(0, 0, totalPoints, 1).data;
      const refSkin = WhiskerSkinVisibility.computeMedianSkinProfile(data, 0, refPoints.length);
      if (!refSkin) return geometry;

      let cursor = refPoints.length;
      const updatedCheeks = [];
      for (const cheek of geometry.cheeks) {
        const updatedStrokes = [];
        let lightSum = 0;
        let samples = 0;
        for (const stroke of cheek.strokes) {
          const offset = cursor;
          cursor += WhiskerSkinVisibility.SAMPLES_PER_STROKE;
          const visibleReach = WhiskerSkinVisibility.computeVisibleReach(
            data,
            offset,
            WhiskerSkinVisibility.SAMPLES_PER_STROKE,
            refSkin,
          );
          // Preserve row indices through occlusions so the middle strand never morphs into the top one.
          updatedStrokes.push({ ...stroke, visibleReach: visibleReach >= 0.30 ? visibleReach : 0 });
          if (visibleReach < 0.30) continue;
          for (let i = 0; i <= visibleReach * (WhiskerSkinVisibility.SAMPLES_PER_STROKE - 1); i++) {
            const p = (offset + i) * 4;
            if (data[p + 3] < 200) continue;
            lightSum += 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
            samples++;
          }
        }
        const light = samples ? lightSum / (255 * samples) : geometry.ambientLight;
        updatedCheeks.push({ ...cheek, light, strokes: updatedStrokes });
      }

      if (!updatedCheeks.length) return null;
      return new WhiskerGeometry({ cheeks: updatedCheeks, ambientLight: geometry.ambientLight });
    } catch {
      return geometry;
    }
  }

  /**
   * Copies a 3x3 pixel patch downsampled to 1x1 so single-pixel pores or noise do not trigger false hair hits.
   * Clamps coordinates strictly inside source bounds.
   */
  drawSamplePixel(ctx, source, col, px, py, width, height) {
    const sx = Math.max(0, Math.min(width - 3, Math.round(px - 1)));
    const sy = Math.max(0, Math.min(height - 3, Math.round(py - 1)));
    ctx.drawImage(source, sx, sy, 3, 3, col, 0, 1, 1);
  }

  /**
   * Collects exposed central facial skin coordinates (nose bridge, mid-cheek apples) for baseline skin tone.
   * Uses median aggregation later so isolated hair wisps or specular glare cannot skew the reference.
   */
  static getSkinReferencePoints(face, width, height) {
    const mesh = Array.isArray(face?.mesh) ? face.mesh : null;
    if (mesh && mesh.length >= 430) {
      const indices = [6, 197, 5, 4, 101, 330, 50, 280];
      return indices
        .map((idx) => mesh[idx])
        .filter(Boolean)
        .map(([x, y]) => [x, y]);
    }
    const box = face?.box;
    if (!Array.isArray(box) || box.length < 4) return [];
    const [bx, by, bw, bh] = box;
    return [
      [bx + bw * 0.50, by + bh * 0.48],
      [bx + bw * 0.42, by + bh * 0.55],
      [bx + bw * 0.58, by + bh * 0.55],
      [bx + bw * 0.50, by + bh * 0.38],
    ].map(([x, y]) => [Math.max(0, Math.min(width - 1, x)), Math.max(0, Math.min(height - 1, y))]);
  }

  /**
   * Samples SAMPLES_PER_STROKE evenly spaced points along a quadratic Bezier whisker stroke in pixels.
   * Starts at inner cheek (t = 0) and walks toward the outer jawline (t = 1).
   */
  static sampleStrokePoints(stroke, width, height) {
    const points = [];
    const count = WhiskerSkinVisibility.SAMPLES_PER_STROKE;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const u = 1 - t;
      const nx = u * u * stroke.start[0] + 2 * u * t * stroke.control[0] + t * t * stroke.end[0];
      const ny = u * u * stroke.start[1] + 2 * u * t * stroke.control[1] + t * t * stroke.end[1];
      points.push([nx * width, ny * height]);
    }
    return points;
  }

  /**
   * Computes a robust median YCbCr skin color profile from reference facial pixels.
   * Ignores transparent pixels and returns null when valid samples are insufficient.
   */
  static computeMedianSkinProfile(data, startCol, count) {
    const samples = [];
    for (let i = 0; i < count; i++) {
      const p = (startCol + i) * 4;
      if (data[p + 3] < 200) continue;
      samples.push(WhiskerSkinVisibility.rgbToYCbCr(data[p], data[p + 1], data[p + 2]));
    }
    if (!samples.length) return null;

    const mid = Math.floor(samples.length / 2);
    const sortBy = (idx) => [...samples].sort((a, b) => a[idx] - b[idx])[mid][idx];
    return [sortBy(0), sortBy(1), sortBy(2)];
  }

  /**
   * Walks sample pixels along one whisker from inner cheek outward and returns normalized visibleReach in [0, 1].
   * Stops cleanly right before consecutive non-skin pixels (hair locks, hands, or mic) cover the cheek.
   */
  static computeVisibleReach(data, startCol, count, skinYCbCr) {
    const isSkinAt = (idx) => {
      const p = (startCol + idx) * 4;
      if (data[p + 3] < 200) return true;
      const [y, cb, cr] = WhiskerSkinVisibility.rgbToYCbCr(data[p], data[p + 1], data[p + 2]);
      const lumaDiff = y - skinYCbCr[0];
      if (lumaDiff < -WhiskerSkinVisibility.MAX_SKIN_LUMA_DROP || lumaDiff > WhiskerSkinVisibility.MAX_SKIN_LUMA_RISE) {
        return false;
      }
      const chromaDist = Math.hypot(cb - skinYCbCr[1], cr - skinYCbCr[2]);
      return chromaDist <= WhiskerSkinVisibility.MAX_SKIN_CHROMA_DIFF;
    };

    if (!isSkinAt(0) && !isSkinAt(1)) {
      return 0;
    }

    let lastVisibleIndex = count - 1;
    let consecutiveBlocked = 0;
    for (let i = 1; i < count; i++) {
      if (isSkinAt(i)) {
        consecutiveBlocked = 0;
        continue;
      }
      consecutiveBlocked += 1;
      // Cut sharply if dark/strong obstruction covers 1 step past mid-cheek or 2 consecutive steps anywhere.
      if (consecutiveBlocked >= 2 || (i >= 3 && WhiskerSkinVisibility.isStrongHairStep(data, startCol + i, skinYCbCr))) {
        lastVisibleIndex = Math.max(0, i - consecutiveBlocked);
        break;
      }
    }

    if (lastVisibleIndex <= 1) return 0;
    return Math.min(1, (lastVisibleIndex + 0.35) / (count - 1));
  }

  /**
   * Detects sharp luminance or chroma discontinuities characteristic of dark or dyed hair strands over skin.
   * Differentiates genuine hair occlusion from soft jawline contour shading.
   */
  static isStrongHairStep(data, col, skinYCbCr) {
    const p = col * 4;
    const [y, cb, cr] = WhiskerSkinVisibility.rgbToYCbCr(data[p], data[p + 1], data[p + 2]);
    const lumaDrop = skinYCbCr[0] - y;
    const chromaDist = Math.hypot(cb - skinYCbCr[1], cr - skinYCbCr[2]);
    return lumaDrop >= 76 || chromaDist >= 42;
  }

  /**
   * Converts RGB bytes into perceptual ITU-R BT.601 [Y, Cb, Cr] channels for illumination-tolerant skin matching.
   * Separates brightness shadows (Y) from skin hue/chrominance (Cb, Cr).
   */
  static rgbToYCbCr(r, g, b) {
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    return [y, cb, cr];
  }
}
