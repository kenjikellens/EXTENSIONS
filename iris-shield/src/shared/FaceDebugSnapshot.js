/**
 * Represents normalized bounding box, gender prediction, and full facial mesh dots for debug overlays.
 */
export class FaceDebugSnapshot {
  /**
   * Initializes a FaceDebugSnapshot value object with normalized 0..1 coordinates.
   * Stores bounding box, gender classification, mask status, full mesh dots, eye contours, and iris dots.
   */
  constructor({ box, gender = 'unknown', genderScore = 0, masked = false, irises = [], eyes = [], features = [] }) {
    this.box = box;
    this.gender = gender;
    this.genderScore = genderScore;
    this.masked = masked;
    this.irises = irises;
    this.eyes = eyes;
    this.features = features;
  }

  /**
   * Builds a normalized FaceDebugSnapshot from a Human FaceResult including all 468+ mesh landmarks.
   * Separates iris dots, eyelid contour dots, and the remaining facial mesh dots for clear calibration.
   */
  static fromFaceResult(face, frameWidth, frameHeight, masked) {
    const [bx = 0, by = 0, bw = 0, bh = 0] = face?.box ?? [];
    const annotations = face?.annotations ?? {};

    const meshPoints = FaceDebugSnapshot.normalizePointList(
      Array.isArray(face?.mesh) ? face.mesh.slice(0, 468) : [],
      frameWidth,
      frameHeight,
    );

    const fallbackFeatures = meshPoints.length > 0
      ? meshPoints
      : FaceDebugSnapshot.normalizeAnnotationKeys(
          annotations,
          ['leftEyebrowUpper', 'leftEyebrowLower', 'rightEyebrowUpper', 'rightEyebrowLower', 'lipsUpperOuter', 'lipsLowerOuter', 'noseTip', 'noseBottom', 'silhouette'],
          frameWidth,
          frameHeight,
        );

    return new FaceDebugSnapshot({
      box: [bx / frameWidth, by / frameHeight, bw / frameWidth, bh / frameHeight],
      gender: face?.gender ?? 'unknown',
      genderScore: Number(face?.genderScore ?? 0),
      masked: Boolean(masked),
      irises: FaceDebugSnapshot.normalizeAnnotationKeys(annotations, ['leftEyeIris', 'rightEyeIris'], frameWidth, frameHeight),
      eyes: FaceDebugSnapshot.normalizeAnnotationKeys(
        annotations,
        [
          'leftEyeUpper0', 'leftEyeLower0', 'leftEyeUpper1', 'leftEyeLower1',
          'leftEyeUpper2', 'leftEyeLower2', 'leftEyeLower3',
          'rightEyeUpper0', 'rightEyeLower0', 'rightEyeUpper1', 'rightEyeLower1',
          'rightEyeUpper2', 'rightEyeLower2', 'rightEyeLower3',
        ],
        frameWidth,
        frameHeight,
      ),
      features: fallbackFeatures,
    });
  }

  /**
   * Normalizes an array of [x, y, z?] points into rounded 0..1 [x, y] pairs.
   * Keeps JSON serialization compact while preserving sub-pixel landmark precision.
   */
  static normalizePointList(list, frameWidth, frameHeight, step = 1) {
    if (!frameWidth || !frameHeight || !Array.isArray(list)) return [];
    const points = [];
    for (let i = 0; i < list.length; i += step) {
      const pt = list[i];
      if (Array.isArray(pt) && pt.length >= 2) {
        points.push([
          Math.round((pt[0] / frameWidth) * 10000) / 10000,
          Math.round((pt[1] / frameHeight) * 10000) / 10000,
        ]);
      }
    }
    return points;
  }

  /**
   * Normalizes selected annotation landmark arrays into 0..1 [x, y] coordinate pairs.
   * Used for eye contours, iris landmarks, and fallback features when full mesh is absent.
   */
  static normalizeAnnotationKeys(annotations, keys, frameWidth, frameHeight, step = 1) {
    if (!frameWidth || !frameHeight) return [];
    const points = [];
    for (const key of keys) {
      const normalized = FaceDebugSnapshot.normalizePointList(annotations?.[key], frameWidth, frameHeight, step);
      points.push(...normalized);
    }
    return points;
  }

  /**
   * Serializes this snapshot into a plain JSON-safe object for extension IPC messaging.
   * Reads internal properties without side effects.
   */
  toPlainObject() {
    return {
      box: this.box,
      gender: this.gender,
      genderScore: this.genderScore,
      masked: this.masked,
      irises: this.irises,
      eyes: this.eyes,
      features: this.features,
    };
  }
}
