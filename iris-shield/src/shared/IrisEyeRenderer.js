/**
 * Renders realistic glossy black contact-lens iris overlays with soft limbal falloff and corneal highlights.
 */
export class IrisEyeRenderer {
  /**
   * Draws all normalized iris masks onto a 2D canvas context mapped inside contentRect.
   * Respects eyelid clip polygons and configures alpha opacity per eye.
   */
  static drawIrisMasks(ctx, masks, contentRect, maskOpacity = 1) {
    if (!ctx || !Array.isArray(masks) || !masks.length) return;
    ctx.save();
    ctx.globalAlpha = maskOpacity;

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
      IrisEyeRenderer.drawSingleContactIris(ctx, mapped.cx, mapped.cy, mapped.rx, mapped.ry, mapped.rotationRad);
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Paints one oriented elliptical black contact lens with radial pupil depth, soft rim fade, and specular catchlight.
   * Rotates to head tilt angle and scales axes so perspective-foreshortened irises match turned faces cleanly.
   */
  static drawSingleContactIris(ctx, cx, cy, rx, ry, rotationRad = 0) {
    const outerR = Math.max(rx, ry);
    if (outerR <= 0) return;

    ctx.save();
    ctx.translate(cx, cy);
    if (rotationRad) {
      ctx.rotate(rotationRad);
    }
    ctx.scale(rx / outerR, ry / outerR);

    const irisGradient = ctx.createRadialGradient(0, 0, outerR * 0.08, 0, 0, outerR);
    irisGradient.addColorStop(0, '#030305');
    irisGradient.addColorStop(0.42, '#07080b');
    irisGradient.addColorStop(0.80, '#0d0f14');
    irisGradient.addColorStop(0.94, 'rgba(13, 15, 20, 0.88)');
    irisGradient.addColorStop(1, 'rgba(16, 18, 24, 0.22)');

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
