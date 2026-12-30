/**
 * Represents a normalized iris circle and optional eyelid clipping polygon in 0..1 image space.
 */
export class IrisMaskGeometry {
  static DEFAULT_GLINT = Object.freeze({ x: -0.29, y: -0.32, strength: 0.20 });

  static blendGlint(a, b, t) {
    const from = a ?? IrisMaskGeometry.DEFAULT_GLINT;
    const to = b ?? IrisMaskGeometry.DEFAULT_GLINT;
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      strength: from.strength + (to.strength - from.strength) * t,
    };
  }

  static MIN_RADIUS_RATIO = 0.002;
  static DEFAULT_IRIS_SCALE = 1.08;
  static MIN_EYE_OPENNESS = 0.11;
  static DEFAULT_EYELID_MARGIN = 0.0;

  /**
   * Creates an IrisMaskGeometry value object with normalized geometry, lighting, sclera tone, and eyelid polygon.
   * Stores resolution-independent coordinates so overlays remain aligned across DOM resizing.
   */
  constructor({ cx, cy, rx, ry, rotationRad = 0, ambientLight = 0.65, scleraRgb = [228, 224, 220], glint, side = null, eyePatch = null, eyelidPolygon = [] }) {
    this.side = side;
    this.eyePatch = eyePatch?.length === 45 ? eyePatch : null;
    this.cx = cx;
    this.cy = cy;
    this.rx = rx;
    this.ry = ry;
    this.rotationRad = Number.isFinite(rotationRad) ? rotationRad : 0;
    this.ambientLight = Number.isFinite(ambientLight) ? Math.min(1, Math.max(0.15, ambientLight)) : 0.65;
    this.scleraRgb = Array.isArray(scleraRgb) && scleraRgb.length === 3
      ? scleraRgb.map((v) => Math.min(255, Math.max(0, Math.round(Number(v) || 0))))
      : [228, 224, 220];
    this.glint = Number.isFinite(glint?.x) && Number.isFinite(glint?.y)
      && Math.hypot(glint.x, glint.y) <= 0.8 && Number.isFinite(glint.strength) && glint.strength >= 0 && glint.strength <= 1
      ? glint : IrisMaskGeometry.DEFAULT_GLINT;
    this.eyelidPolygon = eyelidPolygon;
  }

  /**
   * Extracts left and right IrisMaskGeometry instances from a Human FaceResult annotation set.
   * Keeps iris roundness independent of eyelid closedness while handling head tilt and yaw perspective.
   */
  static fromFaceResult(
    face,
    frameWidth,
    frameHeight,
    {
      irisScale = IrisMaskGeometry.DEFAULT_IRIS_SCALE,
      irisRoundness = 1.0,
      clipToEyelids = true,
      eyelidMargin = IrisMaskGeometry.DEFAULT_EYELID_MARGIN,
    } = {},
  ) {
    if (!face?.annotations || !frameWidth || !frameHeight) return [];
    const { annotations } = face;
    const rawSpecs = [
      {
        iris: annotations.leftEyeIris,
        upper: annotations.leftEyeUpper0,
        lower: annotations.leftEyeLower0,
        pose: IrisMaskGeometry.computeEyePose(annotations.leftEyeUpper0, annotations.leftEyeLower0),
      },
      {
        iris: annotations.rightEyeIris,
        upper: annotations.rightEyeUpper0,
        lower: annotations.rightEyeLower0,
        pose: IrisMaskGeometry.computeEyePose(annotations.rightEyeUpper0, annotations.rightEyeLower0),
      },
    ];

    const yawRad = Math.abs(face?.rotation?.angle?.yaw ?? 0);
    const leftW = rawSpecs[0].pose?.eyeW ?? 0;
    const rightW = rawSpecs[1].pose?.eyeW ?? 0;
    const blinkLeft = Number(face?.eyeBlink?.left ?? 0);
    const blinkRight = Number(face?.eyeBlink?.right ?? 0);

    return rawSpecs
      .map((spec, idx) => {
        const blinkScore = idx === 0 ? blinkLeft : blinkRight;
        if (blinkScore >= 0.62) return null;

        const otherW = idx === 0 ? rightW : leftW;
        const minFarWidthRatio = yawRad >= 0.85 ? 0.62 : 0.50;
        if (yawRad >= 0.68 && spec.pose && otherW > 0 && spec.pose.eyeW < otherW * minFarWidthRatio) {
          return null;
        }
        const widthRatioScale = otherW > 0 && spec.pose ? Math.min(1.0, spec.pose.eyeW / otherW) : 1.0;
        // Blend measured foreshortening continuously through the frontal pose.
        const yawScale = Math.max(0.46, Math.cos(yawRad * 0.85)
          * (0.72 + 0.28 * Math.max(0.5, widthRatioScale)));

        const mask = IrisMaskGeometry.fromEyeAnnotations(
          spec.iris,
          spec.upper,
          spec.lower,
          frameWidth,
          frameHeight,
          { irisScale, irisRoundness, clipToEyelids, eyelidMargin, yawScale, precomputedPose: spec.pose },
        );
        if (mask) {
          mask.side = idx === 0 ? 'left' : 'right';
          // Follow the directed head axis beyond 90 degrees. An ellipse alone
          // has no top, but corneal lighting and the heart design do.
          const a = face.mesh?.[33], b = face.mesh?.[263];
          if (a && b && Math.hypot(b[1] - a[1], b[0] - a[0]) > 4) {
            const roll = Math.atan2(b[1] - a[1], b[0] - a[0]);
            const local = IrisMaskGeometry.normalizeEllipseAngle(mask.rotationRad - roll);
            mask.rotationRad = roll + 0.68 * local;
          }
        }
        return mask;
      })
      .filter(Boolean);
  }

  /**
   * Builds one oriented IrisMaskGeometry where circle radius follows general iris roundness independent of eye closedness.
   * Uses the eyelid polygon solely to clip behind upper and lower eyelids according to eyelidMargin.
   */
  static fromEyeAnnotations(
    irisPoints,
    upperLidPoints,
    lowerLidPoints,
    frameWidth,
    frameHeight,
    {
      irisScale = IrisMaskGeometry.DEFAULT_IRIS_SCALE,
      irisRoundness = 1.0,
      clipToEyelids = true,
      eyelidMargin = IrisMaskGeometry.DEFAULT_EYELID_MARGIN,
      yawScale = 1.0,
      precomputedPose = null,
    } = {},
  ) {
    if (!Array.isArray(irisPoints) || irisPoints.length < 5) return null;
    const [center, left, top, right, bottom] = irisPoints;
    if (!center || !left || !top || !right || !bottom) return null;

    const pose = precomputedPose ?? IrisMaskGeometry.computeEyePose(upperLidPoints, lowerLidPoints);
    if (pose && pose.opennessRatio < IrisMaskGeometry.MIN_EYE_OPENNESS) {
      return null;
    }

    const rawRadiusX = Math.hypot(right[0] - left[0], right[1] - left[1]) * 0.5 * irisScale;
    const rawRadiusY = Math.hypot(bottom[0] - top[0], bottom[1] - top[1]) * 0.5 * irisScale;
    const baseCircleR = Math.max(rawRadiusX, rawRadiusY);
    const roundFactor = Math.min(1.0, Math.max(0.5, Number(irisRoundness) || 1.0));

    let radiusUPx = baseCircleR * (roundFactor + (1 - roundFactor) * 0.85);
    let radiusVPx = baseCircleR;
    let centerX = center[0];
    let centerY = center[1];
    let rotationRad = pose?.rotationRad ?? 0;

    if (pose) {
      const clampedCenter = IrisMaskGeometry.clampCenterInEyeSpace(center, pose);
      centerX = clampedCenter[0];
      centerY = clampedCenter[1];

      const maxSensibleR = pose.eyeW * 0.42 * irisScale;
      const minSensibleR = pose.eyeW * 0.14 * irisScale;
      const clampedCircleR = Math.min(maxSensibleR, Math.max(minSensibleR, baseCircleR));

      radiusVPx = clampedCircleR * roundFactor + Math.min(maxSensibleR, Math.max(minSensibleR, rawRadiusY)) * (1 - roundFactor);
      const naturalRoundU = clampedCircleR * yawScale;
      const ovalTargetU = Math.min(radiusVPx, Math.max(rawRadiusX, radiusVPx * yawScale));
      radiusUPx = naturalRoundU * roundFactor + ovalTargetU * (1 - roundFactor);
    }

    const eyelidPolygon = clipToEyelids
      ? IrisMaskGeometry.buildEyelidPolygon(
          upperLidPoints,
          lowerLidPoints,
          frameWidth,
          frameHeight,
          eyelidMargin,
          rotationRad,
        )
      : [];

    const rx = Math.max(IrisMaskGeometry.MIN_RADIUS_RATIO, radiusUPx / frameWidth);
    const ry = Math.max(IrisMaskGeometry.MIN_RADIUS_RATIO, radiusVPx / frameHeight);
    const cx = centerX / frameWidth;
    const cy = centerY / frameHeight;

    if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(rx) || !Number.isFinite(ry)) return null;

    return new IrisMaskGeometry({ cx, cy, rx, ry, rotationRad, eyelidPolygon });
  }

  /**
   * Projects eyelid contours onto the eye corner axis to extract roll angle, oriented size, and openness ratio.
   * Returns null when fewer than 3 valid upper and 3 valid lower eyelid points are provided.
   */
  static computeEyePose(upperLidPoints, lowerLidPoints) {
    if (!Array.isArray(upperLidPoints) || !Array.isArray(lowerLidPoints)) return null;
    const upper = upperLidPoints.filter((pt) => Array.isArray(pt) && pt.length >= 2);
    const lower = lowerLidPoints.filter((pt) => Array.isArray(pt) && pt.length >= 2);
    if (upper.length < 3 || lower.length < 3) return null;

    const cornerA = lower[0];
    const cornerB = lower[lower.length - 1];
    let axisX = cornerB[0] - cornerA[0];
    let axisY = cornerB[1] - cornerA[1];
    if (axisX < 0) {
      axisX = -axisX;
      axisY = -axisY;
    }

    const eyeW = Math.max(2, Math.hypot(axisX, axisY));
    const rotationRad = IrisMaskGeometry.normalizeEllipseAngle(Math.atan2(axisY, axisX));
    const cos = Math.cos(rotationRad);
    const sin = Math.sin(rotationRad);
    const midX = (cornerA[0] + cornerB[0]) * 0.5;
    const midY = (cornerA[1] + cornerB[1]) * 0.5;

    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const [px, py] of [...upper, ...lower]) {
      const dx = px - midX;
      const dy = py - midY;
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }

    const orientedW = Math.max(2, maxU - minU);
    const eyeH = Math.max(0.5, maxV - minV);
    return {
      rotationRad,
      cos,
      sin,
      midX,
      midY,
      eyeW: Math.max(eyeW, orientedW),
      eyeH,
      opennessRatio: eyeH / Math.max(eyeW, orientedW),
      minU,
      maxU,
      minV,
      maxV,
    };
  }

  /**
   * Clamps noisy iris center landmarks strictly inside the oriented eyelid bounds in rotated eye space.
   * Preserves exact alignment inside tilted eyes without drifting over inner/outer corners.
   */
  static clampCenterInEyeSpace(center, pose) {
    const dx = center[0] - pose.midX;
    const dy = center[1] - pose.midY;
    const rawU = dx * pose.cos + dy * pose.sin;
    const rawV = -dx * pose.sin + dy * pose.cos;

    const padU = pose.eyeW * 0.12;
    const u = Math.min(pose.maxU - padU, Math.max(pose.minU + padU, rawU));
    const v = Math.min(pose.maxV, Math.max(pose.minV, rawV));

    return [
      pose.midX + u * pose.cos - v * pose.sin,
      pose.midY + u * pose.sin + v * pose.cos,
    ];
  }

  /**
   * Normalizes an ellipse roll angle into [-PI/2, PI/2] where pi-periodic ellipses match identically.
   * Keeps corneal catchlights oriented cleanly relative to an upright viewer perspective.
   */
  static normalizeEllipseAngle(angleRad) {
    if (!Number.isFinite(angleRad)) return 0;
    const period = Math.PI;
    return (((angleRad + period * 0.5) % period) + period) % period - period * 0.5;
  }

  /**
   * Interpolates directed roll across the shortest arc without flipping the lens artwork.
   * Prevents spurious spin flips when head tilt approaches vertical orientations.
   */
  static lerpAngleRad(fromRad, toRad, t) {
    const delta = toRad - fromRad;
    return fromRad + Math.atan2(Math.sin(delta), Math.cos(delta)) * t;
  }

  /**
   * Combines upper and lower eyelid contours into a closed normalized polygon padded perpendicular to rotationRad.
   * Respects adaptive blink openings so wide-open eyes avoid flat tops while squinting eyes clip snugly.
   */
  static buildEyelidPolygon(upperLidPoints, lowerLidPoints, frameWidth, frameHeight, verticalPadRatio = 0, rotationRad = 0) {
    if (!Array.isArray(upperLidPoints) || !Array.isArray(lowerLidPoints)) return [];
    if (upperLidPoints.length < 3 || lowerLidPoints.length < 3) return [];
    const upper = upperLidPoints.filter((pt) => Array.isArray(pt) && pt.length >= 2);
    const lower = lowerLidPoints.filter((pt) => Array.isArray(pt) && pt.length >= 2);
    if (upper.length < 3 || lower.length < 3) return [];

    let paddedUpper = upper;
    let paddedLower = lower;
    if (verticalPadRatio !== 0) {
      const cos = Math.cos(rotationRad);
      const sin = Math.sin(rotationRad);
      const vUpper = upper.map(([x, y]) => -x * sin + y * cos);
      const vLower = lower.map(([x, y]) => -x * sin + y * cos);
      const allV = [...vUpper, ...vLower];
      const padPx = (Math.max(...allV) - Math.min(...allV)) * verticalPadRatio;
      const upperAvg = vUpper.reduce((sum, v) => sum + v, 0) / vUpper.length;
      const lowerAvg = vLower.reduce((sum, v) => sum + v, 0) / vLower.length;
      const upperSign = upperAvg <= lowerAvg ? -1 : 1;
      const normalX = -sin;
      const normalY = cos;
      paddedUpper = upper.map(([x, y]) => [x + normalX * padPx * upperSign, y + normalY * padPx * upperSign]);
      paddedLower = lower.map(([x, y]) => [x - normalX * padPx * upperSign, y - normalY * padPx * upperSign]);
    }

    return [...paddedUpper, ...[...paddedLower].reverse()]
      .map(([x, y]) => [x / frameWidth, y / frameHeight]);
  }

  /**
   * Rehydrates a serialized plain mask object back into an IrisMaskGeometry instance.
   * Validates coordinate fields received across extension IPC boundaries.
   */
  static fromPlainObject(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return new IrisMaskGeometry(raw);
  }

  /**
   * Converts normalized coordinates into concrete pixel coordinates inside a rendered media rectangle.
   * Uses the target media's content rect so object-fit scaling maps cleanly to the viewport canvas.
   */
  toRenderRectPixels(contentRect) {
    const { x, y, width, height } = contentRect;
    return {
      cx: x + this.cx * width,
      cy: y + this.cy * height,
      rx: Math.max(1.5, this.rx * width),
      ry: Math.max(1.5, this.ry * height),
      rotationRad: this.rotationRad,
      ambientLight: this.ambientLight,
      scleraRgb: this.scleraRgb,
      glint: this.glint,
      clipPolygon: this.eyelidPolygon.map(([nx, ny]) => [x + nx * width, y + ny * height]),
    };
  }

  /**
   * Serializes this geometry into a plain object for JSON-safe runtime messaging.
   * Reads internal properties without mutating state.
   */
  toPlainObject() {
    return {
      side: this.side,
      eyePatch: this.eyePatch,
      cx: this.cx,
      cy: this.cy,
      rx: this.rx,
      ry: this.ry,
      rotationRad: this.rotationRad,
      ambientLight: this.ambientLight,
      scleraRgb: this.scleraRgb,
      glint: this.glint,
      eyelidPolygon: this.eyelidPolygon,
    };
  }
}
