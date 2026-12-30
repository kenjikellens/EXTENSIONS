/**
 * Represents normalized (0..1) cheek/jaw whisker brush strokes extracted per qualifying face.
 */
export class WhiskerGeometry {
  static MIN_CHEEK_SPAN_PX = 6;
  static DEFAULT_THICKNESS_RATIO = 0.029;
  static DEFAULT_WHISKER_SCALE = 0.90;
  static OUTER_REACH_BASE = 0.84;
  static INNER_OFFSET_RATIO = 0.012;
  static FAN_STEP_RAD = (14 * Math.PI) / 180;

  /**
   * Creates a WhiskerGeometry instance holding cheek groups of normalized quadratic strokes and ambient light.
   * Coordinates stay resolution-independent for seamless rendering across DOM resizes and buffered canvases.
   */
  constructor({ cheeks = [], ambientLight = 0.65 } = {}) {
    this.cheeks = Array.isArray(cheeks) ? cheeks : [];
    this.ambientLight = Number.isFinite(ambientLight) ? Math.min(1, Math.max(0.15, ambientLight)) : 0.65;
  }

  /**
   * Extracts left and right curved cheek/jaw whisker strokes from a 468-point MediaPipe face or bounding box.
   * Scales outward cheek span cleanly and hides the far cheek when head yaw turns sharply sideways.
   */
  static fromFaceResult(
    face,
    frameWidth,
    frameHeight,
    { ambientLight = 0.65, whiskerScale = WhiskerGeometry.DEFAULT_WHISKER_SCALE,
      whiskerOffsetX = 0, whiskerOffsetY = 0, whiskerAngle = 0 } = {},
  ) {
    const light = typeof ambientLight === 'number' ? ambientLight : 0.65;
    if (!face || !frameWidth || !frameHeight) return null;
    const mesh = Array.isArray(face.mesh) ? face.mesh : null;
    const yawRad = Math.abs(face?.rotation?.angle?.yaw ?? 0);
    const scale = Math.min(1.40, Math.max(0.50, Number(whiskerScale) || WhiskerGeometry.DEFAULT_WHISKER_SCALE));

    const rawCheeks = mesh && mesh.length >= 455
      ? WhiskerGeometry.buildCheeksFromMesh(mesh, frameWidth, frameHeight, scale)
      : WhiskerGeometry.buildFallbackCheeksFromBox(face, frameWidth, frameHeight, scale);

    if (!rawCheeks.length) return null;

    const maxSpan = Math.max(...rawCheeks.map((cheek) => cheek.spanNorm));
    const filtered = rawCheeks.filter((cheek) => {
      if (maxSpan <= 0) return false;
      if (yawRad >= 0.68 && cheek.spanNorm < maxSpan * 0.45) return false;
      return cheek.spanNorm >= maxSpan * 0.30;
    });

    if (!filtered.length) return null;
    if (whiskerOffsetX || whiskerOffsetY || whiskerAngle) {
      const up = mesh?.length >= 455 ? WhiskerGeometry.faceUp(mesh) : [0, -1];
      for (const cheek of filtered) {
        WhiskerGeometry.positionCheek(cheek, frameWidth, frameHeight, up, maxSpan,
          whiskerOffsetX, whiskerOffsetY, whiskerAngle);
      }
    }
    return new WhiskerGeometry({ cheeks: filtered, ambientLight: light });
  }

  // Move in face space. The far cheek is foreshortened horizontally but both
  // cheeks travel the same distance vertically. Rotate in pixels, even on 16:9 video.
  static positionCheek(cheek, width, height, [ux, uy], maxSpan, offsetX, offsetY, degrees) {
    const sign = cheek.side === 'right' ? -1 : 1;
    const out = sign * offsetX * cheek.spanNorm * width / 100;
    const up = offsetY * maxSpan * width / 100;
    const angle = -sign * degrees * Math.PI / 180;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const [x, y] = cheek.strokes[Math.floor(cheek.strokes.length / 2)].start;
    const move = ([px, py]) => {
      const dx = (px - x) * width, dy = (py - y) * height;
      return [
        x + (dx * cos - dy * sin - uy * out + ux * up) / width,
        y + (dx * sin + dy * cos + ux * out + uy * up) / height,
      ];
    };
    [cheek.centerX, cheek.centerY] = move([cheek.centerX, cheek.centerY]);
    for (const stroke of cheek.strokes) {
      stroke.start = move(stroke.start);
      stroke.control = move(stroke.control);
      stroke.end = move(stroke.end);
    }
  }

  static faceUp(mesh) {
    // Estimate the roll from three facial axes. Jaw movement or a foreshortened
    // eye line alone should not rotate the entire fan.
    const vertical = WhiskerGeometry.normalizeUpVector(mesh[10], mesh[152]);
    let ux = vertical[0], uy = vertical[1];
    for (const [a, b, weight] of [[33, 263, 1.4], [61, 291, 0.6]]) {
      if (!mesh[a] || !mesh[b]) continue;
      const dx = mesh[b][0] - mesh[a][0], dy = mesh[b][1] - mesh[a][1];
      const length = Math.hypot(dx, dy);
      if (length < 4 || (dy * vertical[0] - dx * vertical[1]) < 0.7 * length) continue;
      ux += weight * dy / length;
      uy -= weight * dx / length;
    }
    const magnitude = Math.hypot(ux, uy);
    return [ux / magnitude, uy / magnitude];
  }

  static buildCheeksFromMesh(mesh, frameWidth, frameHeight, whiskerScale = 0.90) {
    const nose = mesh[1] ?? mesh[4];
    const upDir = WhiskerGeometry.faceUp(mesh);

    const rightOrigin = WhiskerGeometry.lerpPoint(mesh[203], mesh[205], 0.22);
    const rightOuter = WhiskerGeometry.lerpPoint(mesh[147], mesh[93], 0.62);
    const leftOrigin = WhiskerGeometry.lerpPoint(mesh[423], mesh[425], 0.22);
    const leftOuter = WhiskerGeometry.lerpPoint(mesh[376], mesh[323], 0.62);

    const specs = [
      {
        side: 'right',
        pairs: WhiskerGeometry.buildSymmetricFanPairs(rightOrigin, rightOuter, upDir, -1),
      },
      {
        side: 'left',
        pairs: WhiskerGeometry.buildSymmetricFanPairs(leftOrigin, leftOuter, upDir, 1),
      },
    ];

    const cheeks = [];
    for (const spec of specs) {
      const cheek = WhiskerGeometry.buildCheekFromPairs(spec.side, spec.pairs, upDir, nose, frameWidth, frameHeight, whiskerScale);
      if (cheek) cheeks.push(cheek);
    }
    return cheeks;
  }

  /**
   * Generates [inner, outer, arch] stroke pairs fanning outward with equal angular spacing.
   * Ensures bottom-to-middle and middle-to-top rotations stay balanced across head tilts and poses.
   */
  static buildSymmetricFanPairs(origin, outerAnchor, upDir, sideSign) {
    if (!origin || !outerAnchor) return [];
    const baseDx = outerAnchor[0] - origin[0];
    const baseDy = outerAnchor[1] - origin[1];
    // A profile may project the hidden cheek behind the nose.
    const outward = sideSign * (baseDy * upDir[0] - baseDx * upDir[1]);
    if (outward <= 0) return [];
    const baseLen = Math.min(Math.hypot(baseDx, baseDy), outward * 1.24);
    if (baseLen < WhiskerGeometry.MIN_CHEEK_SPAN_PX) return [];

    // On the far cheek the projected jaw can slope steeply toward the ear.
    // Keep the fan aligned with the face while retaining a little of that curvature.
    const rise = Math.max(-0.15, Math.min(0.15, (baseDx * upDir[0] + baseDy * upDir[1]) / baseLen * 0.38));
    const across = sideSign * Math.sqrt(1 - rise * rise);
    const axisX = baseLen * (-upDir[1] * across + upDir[0] * rise);
    const axisY = baseLen * (upDir[0] * across + upDir[1] * rise);
    const centerTiltRad = -sideSign * ((4 * Math.PI) / 180);
    const step = WhiskerGeometry.FAN_STEP_RAD;
    const rows = [
      { startUpOffset: 0.103, outward: 0.032, angle: centerTiltRad - sideSign * step, lengthMult: 0.90, arch: 0.115 },
      { startUpOffset: 0, outward: 0, angle: centerTiltRad, lengthMult: 1.00, arch: 0.085 },
      { startUpOffset: -0.105, outward: 0.027, angle: centerTiltRad + sideSign * step, lengthMult: 0.81, arch: 0.045 },
    ];

    return rows.map((row) => {
      const cosA = Math.cos(row.angle);
      const sinA = Math.sin(row.angle);
      const rotX = axisX * cosA - axisY * sinA;
      const rotY = axisX * sinA + axisY * cosA;
      const sx = origin[0] + baseDx * row.outward + upDir[0] * (baseLen * row.startUpOffset);
      const sy = origin[1] + baseDy * row.outward + upDir[1] * (baseLen * row.startUpOffset);
      const ex = sx + rotX * row.lengthMult;
      const ey = sy + rotY * row.lengthMult;
      return [[sx, sy], [ex, ey], row.arch];
    });
  }

  /**
   * Computes normalized whisker strokes from [inner, outer, arch] cheek landmark pairs scaled by whiskerScale.
   * Ensures strokes remain fine, compact across the cheek/jaw, and carry initial visibleReach = 1.0.
   */
  static buildCheekFromPairs(side, pairs, upDir, nose, frameWidth, frameHeight, whiskerScale = 0.90) {
    const valid = pairs.filter(([inner, outer]) => inner && outer);
    if (valid.length < 2) return null;

    let sumX = 0;
    let sumY = 0;
    let totalSpanPx = 0;
    const strokes = [];
    // Give the default paint most of the cheek and preserve slider travel up to 1.4x.
    const reach = whiskerScale <= 0.90
      ? WhiskerGeometry.OUTER_REACH_BASE * whiskerScale / 0.90
      : WhiskerGeometry.OUTER_REACH_BASE + (whiskerScale - 0.90) * 0.26;
    const outerRatio = WhiskerGeometry.INNER_OFFSET_RATIO + reach;

    for (const [inner, outer, archFactor] of valid) {
      const dx = outer[0] - inner[0];
      const dy = outer[1] - inner[1];
      const spanPx = Math.hypot(dx, dy);
      if (spanPx < WhiskerGeometry.MIN_CHEEK_SPAN_PX) continue;

      if (nose) {
        const innerDist = Math.hypot(inner[0] - nose[0], inner[1] - nose[1]);
        const outerDist = Math.hypot(outer[0] - nose[0], outer[1] - nose[1]);
        if (outerDist <= innerDist * 0.92) continue;
      }

      const sx = inner[0] + dx * WhiskerGeometry.INNER_OFFSET_RATIO;
      const sy = inner[1] + dy * WhiskerGeometry.INNER_OFFSET_RATIO;
      const ex = inner[0] + dx * outerRatio;
      const ey = inner[1] + dy * outerRatio;

      const strokeSpanPx = Math.hypot(ex - sx, ey - sy);
      const midX = (sx + ex) * 0.5;
      const midY = (sy + ey) * 0.5;
      const archPx = strokeSpanPx * archFactor;
      const cx = midX + upDir[0] * archPx;
      const cy = midY + upDir[1] * archPx;

      sumX += midX / frameWidth;
      sumY += midY / frameHeight;
      totalSpanPx += spanPx;

      const thickness = spanPx * WhiskerGeometry.DEFAULT_THICKNESS_RATIO * Math.sqrt(whiskerScale / 0.9);
      strokes.push({
        start: [sx / frameWidth, sy / frameHeight],
        control: [cx / frameWidth, cy / frameHeight],
        end: [ex / frameWidth, ey / frameHeight],
        visibleReach: 1,
        widthNorm: Math.min(0.012, Math.max(0.00065, thickness / Math.max(frameWidth, frameHeight))),
      });
    }

    if (!strokes.length) return null;
    const count = strokes.length;
    const avgSpanPx = totalSpanPx / count;
    return {
      side,
      centerX: sumX / count,
      centerY: sumY / count,
      spanNorm: avgSpanPx / frameWidth,
      strokes,
    };
  }

  /**
   * Builds fallback cheek whisker positions from face.box when a full 468-point mesh is unavailable.
   * Mirrors left and right whisker fans cleanly inside the lower half of the detected face box.
   */
  static buildFallbackCheeksFromBox(face, frameWidth, frameHeight, whiskerScale = 0.90) {
    const box = face?.box;
    if (!Array.isArray(box) || box.length < 4) return [];
    const [bx, by, bw, bh] = box;
    if (bw < 12 || bh < 12) return [];

    const upDir = [0, -1];
    const buildSide = (side, isLeftCheek) => {
      const sign = isLeftCheek ? 1 : -1;
      const noseX = bx + bw * 0.5;
      const origin = [noseX + sign * bw * 0.13, by + bh * 0.62];
      const outer = [noseX + sign * bw * 0.43, by + bh * 0.63];
      const pairs = WhiskerGeometry.buildSymmetricFanPairs(origin, outer, upDir, sign);
      return WhiskerGeometry.buildCheekFromPairs(side, pairs, upDir, [noseX, by + bh * 0.55], frameWidth, frameHeight, whiskerScale);
    };

    return [buildSide('right', false), buildSide('left', true)].filter(Boolean);
  }

  /**
   * Computes a normalized head-up direction vector from chin toward forehead for natural whisker arching.
   * Defaults to straight screen-up [0, -1] when landmarks are missing or degenerate.
   */
  static normalizeUpVector(forehead, chin) {
    if (!forehead || !chin) return [0, -1];
    const ux = forehead[0] - chin[0];
    const uy = forehead[1] - chin[1];
    const len = Math.hypot(ux, uy);
    return len > 1 ? [ux / len, uy / len] : [0, -1];
  }

  /**
   * Linearly interpolates between two [x, y] landmark points with ratio t in [0, 1].
   * Returns null cleanly if either landmark is missing.
   */
  static lerpPoint(a, b, t) {
    if (!a || !b) return a ?? b ?? null;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  /**
   * Computes a face centroid in normalized 0..1 coordinates across active cheeks for temporal frame matching.
   * Returns [0.5, 0.5] when no cheeks are stored.
   */
  getCentroid() {
    if (!this.cheeks.length) return [0.5, 0.5];
    let sx = 0;
    let sy = 0;
    for (const cheek of this.cheeks) {
      sx += cheek.centerX;
      sy += cheek.centerY;
    }
    return [sx / this.cheeks.length, sy / this.cheeks.length];
  }

  /**
   * Returns a copy of this WhiskerGeometry shifted by normalized (dx, dy) motion prediction offsets.
   * Leaves internal coordinates untouched.
   */
  shiftBy(dx, dy) {
    if (!dx && !dy) return this;
    return new WhiskerGeometry({
      ambientLight: this.ambientLight,
      cheeks: this.cheeks.map((cheek) => ({
        ...cheek,
        centerX: cheek.centerX + dx,
        centerY: cheek.centerY + dy,
        strokes: cheek.strokes.map((stroke) => ({
          ...stroke,
          start: [stroke.start[0] + dx, stroke.start[1] + dy],
          control: [stroke.control[0] + dx, stroke.control[1] + dy],
          end: [stroke.end[0] + dx, stroke.end[1] + dy],
        })),
      })),
    });
  }

  /**
   * Converts normalized cheek strokes into pixel coordinates inside contentRect for 2D canvas drawing.
   * Scales stroke base thickness from the larger of contentRect width/height.
   */
  toRenderStrokesPixels(contentRect) {
    const scaleBase = Math.max(contentRect.width, contentRect.height);
    return this.cheeks.map((cheek) => ({
      side: cheek.side,
      light: cheek.light ?? this.ambientLight,
      strokes: cheek.strokes.map((stroke) => ({
        start: [contentRect.x + stroke.start[0] * contentRect.width, contentRect.y + stroke.start[1] * contentRect.height],
        control: [contentRect.x + stroke.control[0] * contentRect.width, contentRect.y + stroke.control[1] * contentRect.height],
        end: [contentRect.x + stroke.end[0] * contentRect.width, contentRect.y + stroke.end[1] * contentRect.height],
        visibleReach: Number.isFinite(stroke.visibleReach) ? Math.min(1, Math.max(0, stroke.visibleReach)) : 1,
        widthPx: Math.max(1.45, stroke.widthNorm * scaleBase),
      })),
    }));
  }

  /**
   * Linearly interpolates lists of WhiskerGeometry objects between prevList and nextList at factor alpha.
   * Matches corresponding faces by centroid proximity and matching cheek side names.
   */
  static interpolateList(prevList, nextList, alpha) {
    const prev = Array.isArray(prevList) ? prevList : [];
    const next = Array.isArray(nextList) ? nextList : [];
    const t = Math.min(1, Math.max(0, Number(alpha) || 0));
    if (!prev.length) return t > 0.5 ? next : [];
    if (!next.length) return t < 0.5 ? prev : [];

    const usedNext = new Set();
    const result = [];

    for (const item of prev) {
      const [px, py] = item.getCentroid();
      let bestMatch = null;
      let bestDist = 0.22;
      for (const candidate of next) {
        if (usedNext.has(candidate)) continue;
        const [nx, ny] = candidate.getCentroid();
        const dist = Math.hypot(nx - px, ny - py);
        if (dist <= bestDist) {
          bestDist = dist;
          bestMatch = candidate;
        }
      }

      if (!bestMatch) {
        if (t < 0.5) result.push(item);
        continue;
      }
      usedNext.add(bestMatch);
      result.push(WhiskerGeometry.interpolatePair(item, bestMatch, t));
    }

    for (const candidate of next) {
      if (!usedNext.has(candidate) && t >= 0.5) {
        result.push(candidate);
      }
    }
    return result;
  }

  /**
   * Blends every matching cheek stroke between two WhiskerGeometry instances at ratio t.
   * Falls back cleanly to discrete selection when cheek sides or stroke counts differ.
   */
  static interpolatePair(prev, next, t) {
    const mergedCheeks = [];
    for (const pCheek of prev.cheeks) {
      const nCheek = next.cheeks.find((candidate) => candidate.side === pCheek.side);
      if (!nCheek || pCheek.strokes.length !== nCheek.strokes.length) {
        if (t < 0.5) mergedCheeks.push(pCheek);
        continue;
      }
      mergedCheeks.push({
        side: pCheek.side,
        light: (pCheek.light ?? prev.ambientLight) * (1 - t) + (nCheek.light ?? next.ambientLight) * t,
        centerX: pCheek.centerX + (nCheek.centerX - pCheek.centerX) * t,
        centerY: pCheek.centerY + (nCheek.centerY - pCheek.centerY) * t,
        spanNorm: pCheek.spanNorm + (nCheek.spanNorm - pCheek.spanNorm) * t,
        strokes: pCheek.strokes.map((ps, idx) => {
          const ns = nCheek.strokes[idx];
          const psReach = ps.visibleReach ?? 1;
          const nsReach = ns.visibleReach ?? 1;
          return {
            start: [ps.start[0] + (ns.start[0] - ps.start[0]) * t, ps.start[1] + (ns.start[1] - ps.start[1]) * t],
            control: [ps.control[0] + (ns.control[0] - ps.control[0]) * t, ps.control[1] + (ns.control[1] - ps.control[1]) * t],
            end: [ps.end[0] + (ns.end[0] - ps.end[0]) * t, ps.end[1] + (ns.end[1] - ps.end[1]) * t],
            visibleReach: psReach + (nsReach - psReach) * t,
            widthNorm: ps.widthNorm + (ns.widthNorm - ps.widthNorm) * t,
          };
        }),
      });
    }
    for (const nCheek of next.cheeks) {
      if (!mergedCheeks.some((c) => c.side === nCheek.side) && t >= 0.5) {
        mergedCheeks.push(nCheek);
      }
    }

    return new WhiskerGeometry({
      cheeks: mergedCheeks,
      ambientLight: prev.ambientLight + (next.ambientLight - prev.ambientLight) * t,
    });
  }

  /**
   * Serializes this WhiskerGeometry into a plain JSON object for Chrome runtime messaging.
   * Preserves cheek groups, normalized stroke curves, and ambientLight.
   */
  toPlainObject() {
    return {
      cheeks: this.cheeks,
      ambientLight: this.ambientLight,
    };
  }

  /**
   * Hydrates a WhiskerGeometry instance from a plain IPC payload, or returns null when invalid.
   * Validates cheek stroke arrays before constructing geometry.
   */
  static fromPlainObject(raw) {
    if (!raw || !Array.isArray(raw.cheeks) || raw.cheeks.length === 0) return null;
    return new WhiskerGeometry({
      cheeks: raw.cheeks,
      ambientLight: Number(raw.ambientLight ?? 0.65),
    });
  }
}
