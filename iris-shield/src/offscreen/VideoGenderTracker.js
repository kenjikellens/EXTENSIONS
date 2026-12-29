/**
 * Caches and stabilizes gender classifications per tracked video element using rolling weighted averages.
 */
export class VideoGenderTracker {
  static DEFAULT_TTL_MS = 1200;
  static MAX_MATCH_DISTANCE = 0.22;
  static GENDER_EMA_ALPHA = 0.45;
  static PROFILE_TURN_ALPHA = 0.22;
  static PROFILE_YAW_THRESHOLD = 0.45;

  /**
   * Initializes per-video face gender caches keyed by unique mediaId.
   * Prevents gender-model caching collisions across different tabs or media elements.
   */
  constructor(ttlMs = VideoGenderTracker.DEFAULT_TTL_MS) {
    this.ttlMs = ttlMs;
    this.cachesByMedia = new Map();
  }

  /**
   * Determines whether a video frame needs fresh faceres gender inference or can reuse recent predictions.
   * Returns true if no fresh cache exists or if cache TTL has expired.
   */
  needsGenderRefresh(mediaId, now = Date.now()) {
    if (!mediaId) return true;
    const entry = this.cachesByMedia.get(mediaId);
    if (!entry) return true;
    return now - entry.updatedAt > this.ttlMs;
  }

  /**
   * Updates rolling signed gender bias (+female, -male) weighted by head pose alignment.
   * Holds established frontal female classifications longer when heads turn sideways toward profile angles.
   */
  recordFreshFaces(mediaId, faces, frameWidth, frameHeight, now = Date.now()) {
    if (!mediaId || !frameWidth || !frameHeight) return faces ?? [];
    if (this.cachesByMedia.size > 40) {
      const oldestKey = this.cachesByMedia.keys().next().value;
      this.cachesByMedia.delete(oldestKey);
    }

    const previousFaces = this.cachesByMedia.get(mediaId)?.faces ?? [];
    const snapshots = [];

    const stabilized = (faces ?? []).map((face) => {
      const center = VideoGenderTracker.getNormalizedCenter(face.box, frameWidth, frameHeight);
      const rawBias = VideoGenderTracker.toSignedBias(face.gender, face.genderScore);
      const prev = this.findNearestCachedFace(center, previousFaces);
      const yawRad = Math.abs(face?.rotation?.angle?.yaw ?? 0);
      const emaAlpha = yawRad >= VideoGenderTracker.PROFILE_YAW_THRESHOLD
        ? VideoGenderTracker.PROFILE_TURN_ALPHA
        : VideoGenderTracker.GENDER_EMA_ALPHA;

      const bias = prev && rawBias === 0
        ? prev.signedBias * 0.94
        : prev
          ? prev.signedBias + (rawBias - prev.signedBias) * emaAlpha
          : rawBias;

      const gender = bias > 0.02 ? 'female' : bias < -0.02 ? 'male' : 'unknown';
      const genderScore = Math.min(0.99, Math.abs(bias));

      snapshots.push({ center, gender, genderScore, signedBias: bias });
      return { ...face, gender, genderScore };
    });

    this.cachesByMedia.set(mediaId, { updatedAt: now, faces: snapshots });
    return stabilized;
  }

  /**
   * Applies cached rolling gender classifications to faces detected without faceres by nearest center.
   * Returns { faces, hasUnmatchedFace } so callers can trigger an immediate refresh if a new face appeared.
   */
  applyCachedGenders(mediaId, faces, frameWidth, frameHeight) {
    const entry = this.cachesByMedia.get(mediaId);
    if (!entry || !Array.isArray(faces)) {
      return { faces: faces ?? [], hasUnmatchedFace: Boolean(faces?.length) };
    }

    let hasUnmatchedFace = false;
    const enriched = faces.map((face) => {
      if (face.gender && face.gender !== 'unknown') return face;
      const center = VideoGenderTracker.getNormalizedCenter(face.box, frameWidth, frameHeight);
      const match = this.findNearestCachedFace(center, entry.faces);
      if (!match) {
        hasUnmatchedFace = true;
        return face;
      }
      return {
        ...face,
        gender: match.gender,
        genderScore: match.genderScore,
      };
    });

    return { faces: enriched, hasUnmatchedFace };
  }

  /**
   * Converts discrete gender + confidence score into a signed bias in [-1, 1].
   * Positive values indicate female; negative values indicate male.
   */
  static toSignedBias(gender, score) {
    const mag = Number(score ?? 0);
    if (!Number.isFinite(mag)) return 0;
    if (gender === 'female') return mag;
    if (gender === 'male') return -mag;
    return 0;
  }

  /**
   * Finds the closest cached face center within MAX_MATCH_DISTANCE in normalized 0..1 coordinates.
   * Pure spatial matching helper for recordFreshFaces and applyCachedGenders.
   */
  findNearestCachedFace(center, cachedFaces) {
    let best = null;
    let bestDist = VideoGenderTracker.MAX_MATCH_DISTANCE;
    for (const candidate of cachedFaces) {
      const dist = Math.hypot(center[0] - candidate.center[0], center[1] - candidate.center[1]);
      if (dist <= bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
    return best;
  }

  /**
   * Computes the normalized [cx, cy] center of a [x, y, width, height] pixel bounding box.
   * Pure geometry helper with no side effects.
   */
  static getNormalizedCenter(box, frameWidth, frameHeight) {
    const [x = 0, y = 0, w = 0, h = 0] = box ?? [];
    return [(x + w * 0.5) / frameWidth, (y + h * 0.5) / frameHeight];
  }
}
