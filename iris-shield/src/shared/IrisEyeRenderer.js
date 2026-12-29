/**
 * Renders realistic glossy black contact-lens iris overlays with soft limbal falloff and corneal highlights.
 */
export class IrisEyeRenderer {
  /**
   * Draws all normalized iris masks onto a 2D canvas context mapped inside contentRect.
   * Uses curved quadratic eyelid clipping, ambient lighting adaptation, and upper-eyelid shadow.
   */
  static drawIrisMasks(ctx, masks, contentRect, options = 1) {
    if (!ctx || !Array.isArray(masks) || !masks.length) return;
    const config = typeof options === 'number'
      ? { maskOpacity: options, borderFade: 0.35 }
      : { maskOpacity: options?.maskOpacity ?? 1, borderFade: options?.borderFade ?? 0.35 };

    ctx.save();
    ctx.globalAlpha = config.maskOpacity;

    for (const mask of masks) {
      const mapped = mask.toRenderRectPixels(contentRect);
      if (mapped.rx <= 0 || mapped.ry <= 0) continue;

      ctx.save();
      if (mapped.clipPolygon.length >= 3) {
        IrisEyeRenderer.traceSmoothClosedPolygon(ctx, mapped.clipPolygon);
        ctx.clip();
      }
      IrisEyeRenderer.drawSingleContactIris(
        ctx,
        mapped.cx,
        mapped.cy,
        mapped.rx,
        mapped.ry,
        mapped.rotationRad,
        config.borderFade,
        mapped.ambientLight,
      );
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Traces a smooth closed quadratic Bezier curve through polygon vertices so eyelid contours have no harsh corners.
   * Falls back to straight line segments when fewer than 4 vertices are supplied.
   */
  static traceSmoothClosedPolygon(ctx, points) {
    ctx.beginPath();
    if (points.length < 4) {
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.closePath();
      return;
    }

    const last = points[points.length - 1];
    const startMidX = (last[0] + points[0][0]) * 0.5;
    const startMidY = (last[1] + points[0][1]) * 0.5;
    ctx.moveTo(startMidX, startMidY);

    for (let i = 0; i < points.length; i++) {
      const curr = points[i];
      const next = points[(i + 1) % points.length];
      const midX = (curr[0] + next[0]) * 0.5;
      const midY = (curr[1] + next[1]) * 0.5;
      ctx.quadraticCurveTo(curr[0], curr[1], midX, midY);
    }
    ctx.closePath();
  }

  /**
   * Paints one oriented black contact lens with layered pupil depth, ambient-tuned shadow floor, lid shadow, and catchlight.
   * Smoothly adapts darkness and specular gloss to surrounding eye illumination and borderFade.
   */
  static drawSingleContactIris(ctx, cx, cy, rx, ry, rotationRad = 0, borderFade = 0.35, ambientLight = 0.65) {
    const outerR = Math.max(rx, ry);
    if (outerR <= 0) return;

    ctx.save();
    ctx.translate(cx, cy);
    if (rotationRad) {
      ctx.rotate(rotationRad);
    }
    ctx.scale(rx / outerR, ry / outerR);

    const light = Math.min(1, Math.max(0.15, Number(ambientLight) || 0.65));
    const darkLift = Math.round((1 - light) * 7);
    const pupilColor = `rgb(${2 + darkLift}, ${2 + darkLift}, ${4 + darkLift})`;
    const irisBodyColor = `rgb(${7 + darkLift}, ${8 + darkLift}, ${12 + darkLift})`;
    const rimColor = `rgb(${12 + darkLift}, ${14 + darkLift}, ${20 + darkLift})`;

    const fadeRatio = Math.min(0.85, Math.max(0, Number(borderFade) || 0));
    const irisGradient = ctx.createRadialGradient(0, 0, outerR * 0.08, 0, 0, outerR);
    irisGradient.addColorStop(0, pupilColor);
    if (fadeRatio <= 0.02) {
      irisGradient.addColorStop(0.36, pupilColor);
      irisGradient.addColorStop(0.62, irisBodyColor);
      irisGradient.addColorStop(0.92, rimColor);
      irisGradient.addColorStop(1, rimColor);
    } else {
      const solidEdge = Math.max(0.24, 1 - fadeRatio * 0.85);
      const midFade = (solidEdge + 1) * 0.5;
      irisGradient.addColorStop(Math.min(0.34, solidEdge * 0.45), pupilColor);
      irisGradient.addColorStop(Math.min(0.65, solidEdge * 0.78), irisBodyColor);
      irisGradient.addColorStop(solidEdge, rimColor);
      irisGradient.addColorStop(midFade, `rgba(${12 + darkLift}, ${14 + darkLift}, ${20 + darkLift}, 0.50)`);
      irisGradient.addColorStop(1, `rgba(${14 + darkLift}, ${16 + darkLift}, ${22 + darkLift}, 0)`);
    }

    ctx.fillStyle = irisGradient;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();

    if (outerR >= 3.0) {
      IrisEyeRenderer.drawUpperLidShadow(ctx, outerR, light);
    }
    if (outerR >= 3.5) {
      IrisEyeRenderer.drawCornealHighlights(ctx, outerR, light);
    }

    ctx.restore();
  }

  /**
   * Shades the top portion of the contact lens with a soft upper-eyelid ambient shadow gradient.
   * Mimics real upper eyelash occlusion so the top edge integrates naturally into the eye socket.
   */
  static drawUpperLidShadow(ctx, outerR, ambientLight) {
    const shadowAlpha = (0.32 + 0.18 * (1 - ambientLight)).toFixed(2);
    const lidShadow = ctx.createLinearGradient(0, -outerR, 0, -outerR * 0.08);
    lidShadow.addColorStop(0, `rgba(2, 2, 5, ${shadowAlpha})`);
    lidShadow.addColorStop(1, 'rgba(2, 2, 5, 0)');
    ctx.fillStyle = lidShadow;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Adds subtle wet corneal reflections over the dark contact lens scaled to scene ambient light.
   * Softens glint intensity in dimly lit rooms while keeping crisp highlights in bright lighting.
   */
  static drawCornealHighlights(ctx, outerR, ambientLight = 0.65) {
    const glintBoost = 0.55 + ambientLight * 0.55;
    const gx = -outerR * 0.30;
    const gy = -outerR * 0.28;
    const gr = Math.max(1.1, outerR * 0.20);

    const primaryGlint = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    primaryGlint.addColorStop(0, `rgba(255, 255, 255, ${(0.38 * glintBoost).toFixed(2)})`);
    primaryGlint.addColorStop(0.45, `rgba(232, 240, 255, ${(0.14 * glintBoost).toFixed(2)})`);
    primaryGlint.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = primaryGlint;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();

    const bx = outerR * 0.22;
    const by = outerR * 0.24;
    const br = Math.max(1.2, outerR * 0.32);
    const bounceGlow = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    bounceGlow.addColorStop(0, `rgba(205, 220, 245, ${(0.09 * glintBoost).toFixed(2)})`);
    bounceGlow.addColorStop(1, 'rgba(205, 220, 245, 0)');
    ctx.fillStyle = bounceGlow;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
}
