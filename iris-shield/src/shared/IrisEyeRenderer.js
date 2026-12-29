/**
 * Renders realistic glossy black contact-lens iris overlays with soft limbal falloff and corneal highlights.
 */
export class IrisEyeRenderer {
  /**
   * Draws all normalized iris masks onto a 2D canvas context mapped inside contentRect.
   * Respects eyelid clip polygons, global opacity, and border transparency fade options.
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
        ctx.beginPath();
        ctx.moveTo(mapped.clipPolygon[0][0], mapped.clipPolygon[0][1]);
        for (let i = 1; i < mapped.clipPolygon.length; i++) {
          ctx.lineTo(mapped.clipPolygon[i][0], mapped.clipPolygon[i][1]);
        }
        ctx.closePath();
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
      );
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Paints one oriented elliptical black contact lens with radial pupil depth, border transparency fade, and catchlight.
   * Smoothly feathers the outer edge into sclera transparency when borderFade > 0.
   */
  static drawSingleContactIris(ctx, cx, cy, rx, ry, rotationRad = 0, borderFade = 0.35) {
    const outerR = Math.max(rx, ry);
    if (outerR <= 0) return;

    ctx.save();
    ctx.translate(cx, cy);
    if (rotationRad) {
      ctx.rotate(rotationRad);
    }
    ctx.scale(rx / outerR, ry / outerR);

    const fadeRatio = Math.min(0.85, Math.max(0, Number(borderFade) || 0));
    const irisGradient = ctx.createRadialGradient(0, 0, outerR * 0.08, 0, 0, outerR);
    irisGradient.addColorStop(0, '#030305');
    if (fadeRatio <= 0.02) {
      irisGradient.addColorStop(0.45, '#07080b');
      irisGradient.addColorStop(0.85, '#0d0f14');
      irisGradient.addColorStop(1, '#101218');
    } else {
      const solidEdge = Math.max(0.18, 1 - fadeRatio * 0.85);
      const midFade = (solidEdge + 1) * 0.5;
      irisGradient.addColorStop(Math.min(0.42, solidEdge * 0.55), '#07080b');
      irisGradient.addColorStop(solidEdge, '#0c0e13');
      irisGradient.addColorStop(midFade, 'rgba(12, 14, 20, 0.52)');
      irisGradient.addColorStop(1, 'rgba(14, 16, 22, 0)');
    }

    ctx.fillStyle = irisGradient;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();

    if (outerR >= 3.5) {
      IrisEyeRenderer.drawCornealHighlights(ctx, outerR);
    }

    ctx.restore();
  }

  /**
   * Adds subtle wet corneal reflections over the dark contact lens so the eye keeps natural surface gloss.
   * Uses an upper-left primary glint plus a faint lower-right bounce proportional to iris radius.
   */
  static drawCornealHighlights(ctx, outerR) {
    const gx = -outerR * 0.30;
    const gy = -outerR * 0.28;
    const gr = Math.max(1.1, outerR * 0.20);

    const primaryGlint = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    primaryGlint.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    primaryGlint.addColorStop(0.45, 'rgba(232, 240, 255, 0.16)');
    primaryGlint.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = primaryGlint;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();

    const bx = outerR * 0.22;
    const by = outerR * 0.24;
    const br = Math.max(1.2, outerR * 0.32);
    const bounceGlow = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    bounceGlow.addColorStop(0, 'rgba(205, 220, 245, 0.10)');
    bounceGlow.addColorStop(1, 'rgba(205, 220, 245, 0)');
    ctx.fillStyle = bounceGlow;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
}
