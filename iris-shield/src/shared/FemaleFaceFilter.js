import { ExtensionSettings } from './ExtensionSettings.js';

/**
 * Filters detected faces according to the configured gender confidence and masking mode.
 */
export class FemaleFaceFilter {
  static PROFILE_GRACE = 0.08;
  static PROFILE_YAW_THRESHOLD = 0.45;
  static PROFILE_ROLL_THRESHOLD = 0.40;

  /**
   * Creates a filter enforcing the configured minimum female confidence score and maskMode.
   * Supports 'female' (default) or 'all' when the user wants every detected face masked.
   */
  constructor(minConfidence = ExtensionSettings.DEFAULT_MIN_FEMALE_CONFIDENCE, maskMode = 'female') {
    this.minConfidence = minConfidence;
    this.maskMode = maskMode === 'all' ? 'all' : 'female';
  }

  /**
   * Evaluates whether a single Human FaceResult qualifies for iris masking under the current policy.
   * Applies slight score tolerance for female faces turned steeply sideways or tilted where classifier confidence dips.
   */
  isTargetFace(face) {
    if (!face || typeof face !== 'object') return false;
    if (this.maskMode === 'all') return true;
    if (face.gender !== 'female') return false;
    const score = Number(face.genderScore ?? 0);
    if (!Number.isFinite(score)) return false;

    const angle = face.rotation?.angle;
    const isTurnedProfile = Boolean(angle)
      && (Math.abs(angle.yaw ?? 0) >= FemaleFaceFilter.PROFILE_YAW_THRESHOLD
        || Math.abs(angle.roll ?? 0) >= FemaleFaceFilter.PROFILE_ROLL_THRESHOLD);
    const effectiveThreshold = isTurnedProfile
      ? Math.max(0.15, this.minConfidence - FemaleFaceFilter.PROFILE_GRACE)
      : this.minConfidence;

    return score >= effectiveThreshold;
  }

  /**
   * Returns only the faces from a detection list that pass isTargetFace.
   * Preserves original face objects without mutating the input array.
   */
  filterFaces(faces) {
    if (!Array.isArray(faces)) return [];
    return faces.filter((face) => this.isTargetFace(face));
  }
}
