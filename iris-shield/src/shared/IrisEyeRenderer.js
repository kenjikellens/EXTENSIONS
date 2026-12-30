/**
 * Renders black, sclera-white, or black-heart contact-lens overlays with border fade and feathered eyelid clipping.
 */
export class IrisEyeRenderer {
  static scratchCanvas = null;
  static scratchContext = null;

  /**
   * Draws all normalized iris masks onto a 2D canvas context mapped inside contentRect.
   * Supports black, sclera, and black-heart eye-contact styles with feathered lash and corner transitions.
   */
  static drawIrisMasks(ctx, masks, contentRect, options = 1) {
    if (!ctx || !Array.isArray(masks) || !masks.length) return;
    const config = typeof options === 'number'
      ? { maskOpacity: options, borderFade: 0.35, irisStyle: 'black', irisHeartColor: '#ff4d8d' }
      : {
          maskOpacity: options?.maskOpacity ?? 1,
          borderFade: options?.borderFade ?? 0.35,
          irisStyle: options?.irisStyle ?? 'black',
          irisHeartColor: options?.irisHeartColor ?? '#ff4d8d',
        };

    const canCompositeFeather = typeof document !== 'undefined' && typeof ctx.drawImage === 'function';
    ctx.save();
    ctx.globalAlpha = config.maskOpacity;

    for (const mask of masks) {
      const mapped = mask.toRenderRectPixels(contentRect);
      if (mapped.rx <= 0 || mapped.ry <= 0) continue;

      if (canCompositeFeather && mapped.clipPolygon.length >= 3) {
        IrisEyeRenderer.drawFeatheredClippedIris(ctx, mapped, config);
      } else {
        IrisEyeRenderer.drawDirectClippedIris(ctx, mapped, config);
      }
    }

    ctx.restore();
  }

  /**
   * Draws one iris directly on the target canvas with standard clip path fallback.
   * Used outside browser DOM contexts or when an iris has no eyelid polygon.
   */
  static drawDirectClippedIris(ctx, mapped, config) {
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
      config.irisStyle,
      config.irisHeartColor,
      mapped.scleraRgb,
    );
    ctx.restore();
  }

  /**
   * Composites one iris onto a tiny HiDPI scratch canvas and masks it with a blurred eyelid polygon.
   * Prevents razor-sharp cut lines at eyelashes, half-closed slits, and inner/outer eye corners.
   */
  static drawFeatheredClippedIris(ctx, mapped, config) {
    const fadeRatio = Math.min(0.85, Math.max(0, Number(config.borderFade) || 0));
    const outerR = Math.max(mapped.rx, mapped.ry);
    const drawR = outerR * (1 + fadeRatio * 0.28);
    const featherPx = Math.max(0.9, outerR * (0.07 + fadeRatio * 0.14));
    const pad = Math.ceil(drawR * 1.15 + featherPx * 2 + 2);

    const boxX = Math.floor(mapped.cx - pad);
    const boxY = Math.floor(mapped.cy - pad);
    const boxW = Math.max(4, pad * 2);
    const boxH = Math.max(4, pad * 2);

    const transform = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
    const dpr = transform ? Math.min(2, Math.max(1, Math.hypot(transform.a, transform.b))) : 1;
    const backingW = Math.ceil(boxW * dpr);
    const backingH = Math.ceil(boxH * dpr);

    const scratch = IrisEyeRenderer.ensureScratchCanvas(backingW, backingH);
    if (!scratch) {
      IrisEyeRenderer.drawDirectClippedIris(ctx, mapped, config);
      return;
    }

    const { canvas: scratchCanvas, context: sCtx } = scratch;
    sCtx.save();
    sCtx.setTransform(1, 0, 0, 1, 0, 0);
    sCtx.clearRect(0, 0, backingW, backingH);
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    IrisEyeRenderer.drawSingleContactIris(
      sCtx,
      mapped.cx - boxX,
      mapped.cy - boxY,
      mapped.rx,
      mapped.ry,
      mapped.rotationRad,
      config.borderFade,
      mapped.ambientLight,
      config.irisStyle,
      config.irisHeartColor,
      mapped.scleraRgb,
    );

    const localClip = mapped.clipPolygon.map(([px, py]) => [px - boxX, py - boxY]);
    sCtx.save();
    sCtx.globalCompositeOperation = 'destination-in';
    if ('filter' in sCtx) {
      sCtx.filter = `blur(${featherPx.toFixed(2)}px)`;
    }
    sCtx.fillStyle = '#ffffff';
    IrisEyeRenderer.traceSmoothClosedPolygon(sCtx, localClip);
    sCtx.fill();
    sCtx.restore();
    sCtx.restore();

    ctx.drawImage(scratchCanvas, 0, 0, backingW, backingH, boxX, boxY, boxW, boxH);
  }

  /**
   * Lazily allocates or expands the shared per-eye scratch canvas to at least minW x minH pixels.
   * Reuses one scratch surface across frames to avoid 60 FPS DOM and texture allocations.
   */
  static ensureScratchCanvas(minW, minH) {
    if (typeof document === 'undefined') return null;
    if (!IrisEyeRenderer.scratchCanvas) {
      IrisEyeRenderer.scratchCanvas = document.createElement('canvas');
      IrisEyeRenderer.scratchContext = IrisEyeRenderer.scratchCanvas.getContext('2d');
    }
    const canvas = IrisEyeRenderer.scratchCanvas;
    const context = IrisEyeRenderer.scratchContext;
    if (!context) return null;

    if (canvas.width < minW) canvas.width = minW;
    if (canvas.height < minH) canvas.height = minH;
    return { canvas, context };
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
   * Paints one oriented contact lens in the configured style ('black', 'sclera', or 'black-heart').
   * Preserves full 1x iris diameter, applies outward border fade, upper-lid shadow, and wet corneal highlights.
   */
  static drawSingleContactIris(
    ctx,
    cx,
    cy,
    rx,
    ry,
    rotationRad = 0,
    borderFade = 0.35,
    ambientLight = 0.65,
    irisStyle = 'black',
    irisHeartColor = '#ff4d8d',
    scleraRgb = [228, 224, 220],
  ) {
    const outerR = Math.max(rx, ry);
    if (outerR <= 0) return;

    const fadeRatio = Math.min(0.85, Math.max(0, Number(borderFade) || 0));
    const drawR = fadeRatio <= 0.02 ? outerR : outerR * (1 + fadeRatio * 0.28);
    const light = Math.min(1, Math.max(0.15, Number(ambientLight) || 0.65));

    ctx.save();
    ctx.translate(cx, cy);
    if (rotationRad) {
      ctx.rotate(rotationRad);
    }
    ctx.scale(rx / outerR, ry / outerR);

    if (irisStyle === 'sclera') {
      IrisEyeRenderer.drawScleraLensBase(ctx, drawR, outerR, fadeRatio, scleraRgb);
    } else {
      IrisEyeRenderer.drawDarkLensBase(ctx, drawR, outerR, fadeRatio, light);
      if (irisStyle === 'black-heart' && outerR >= 3.2) {
        IrisEyeRenderer.drawHeartOverlay(ctx, outerR, irisHeartColor, light);
      }
    }

    if (outerR >= 3.0) {
      IrisEyeRenderer.drawUpperLidShadow(ctx, drawR, light, irisStyle === 'sclera' ? 0.20 : 0.34);
    }
    if (outerR >= 3.5) {
      IrisEyeRenderer.drawCornealHighlights(ctx, outerR, light);
    }

    ctx.restore();
  }

  /**
   * Paints the dark obsidian contact-lens gradient with subtle concentric pupil depth and outward border fade.
   * Shared by both standard black and black-heart contact-lens styles.
   */
  static drawDarkLensBase(ctx, drawR, outerR, fadeRatio, light) {
    const darkLift = Math.round((1 - light) * 7);
    const pupilColor = `rgb(${2 + darkLift}, ${2 + darkLift}, ${4 + darkLift})`;
    const irisBodyColor = `rgb(${7 + darkLift}, ${8 + darkLift}, ${12 + darkLift})`;
    const rimColor = `rgb(${12 + darkLift}, ${14 + darkLift}, ${20 + darkLift})`;

    const irisGradient = ctx.createRadialGradient(0, 0, drawR * 0.06, 0, 0, drawR);
    irisGradient.addColorStop(0, pupilColor);
    if (fadeRatio <= 0.02) {
      irisGradient.addColorStop(0.36, pupilColor);
      irisGradient.addColorStop(0.65, irisBodyColor);
      irisGradient.addColorStop(0.95, rimColor);
      irisGradient.addColorStop(1, rimColor);
    } else {
      const targetCoreEnd = Math.min(0.92, (outerR * 0.94) / drawR);
      const midFade = (targetCoreEnd + 1) * 0.5;
      irisGradient.addColorStop(targetCoreEnd * 0.36, pupilColor);
      irisGradient.addColorStop(targetCoreEnd * 0.72, irisBodyColor);
      irisGradient.addColorStop(targetCoreEnd, rimColor);
      irisGradient.addColorStop(midFade, `rgba(${12 + darkLift}, ${14 + darkLift}, ${20 + darkLift}, 0.45)`);
      irisGradient.addColorStop(1, `rgba(${14 + darkLift}, ${16 + darkLift}, ${22 + darkLift}, 0)`);
    }

    ctx.fillStyle = irisGradient;
    ctx.beginPath();
    ctx.arc(0, 0, drawR, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Paints a blank sclera-white lens tinted to match the eye's sampled surrounding sclera RGB color.
   * Blends smoothly outward into surrounding sclera pixels using borderFade.
   */
  static drawScleraLensBase(ctx, drawR, outerR, fadeRatio, scleraRgb) {
    const [r = 228, g = 224, b = 220] = Array.isArray(scleraRgb) ? scleraRgb : [228, 224, 220];
    const centerColor = `rgb(${Math.min(255, r + 4)}, ${Math.min(255, g + 4)}, ${Math.min(255, b + 4)})`;
    const bodyColor = `rgb(${r}, ${g}, ${b})`;

    const grad = ctx.createRadialGradient(0, 0, drawR * 0.1, 0, 0, drawR);
    grad.addColorStop(0, centerColor);
    if (fadeRatio <= 0.02) {
      grad.addColorStop(0.7, bodyColor);
      grad.addColorStop(1, bodyColor);
    } else {
      const solidEnd = Math.min(0.92, (outerR * 0.92) / drawR);
      grad.addColorStop(solidEnd, bodyColor);
      grad.addColorStop((solidEnd + 1) * 0.5, `rgba(${r}, ${g}, ${b}, 0.55)`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, drawR, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draws a soft-edged colored heart symbol centered inside a dark contact lens.
   * Scales proportionally to iris radius and tempers opacity subtly in dim rooms so it looks natural under gloss.
   */
  static drawHeartOverlay(ctx, outerR, hexColor, ambientLight) {
    const s = outerR * 0.52;
    const alpha = Math.min(0.95, 0.72 + ambientLight * 0.25);

    ctx.save();
    ctx.translate(0, s * 0.06);
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = /^#[0-9a-f]{6}$/i.test(hexColor) ? hexColor : '#ff4d8d';

    ctx.beginPath();
    ctx.moveTo(0, s * 0.78);
    ctx.bezierCurveTo(-s * 1.15, s * 0.05, -s * 0.95, -s * 0.88, 0, -s * 0.26);
    ctx.bezierCurveTo(s * 0.95, -s * 0.88, s * 1.15, s * 0.05, 0, s * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /**
   * Shades the top portion of the contact lens with a soft upper-eyelid ambient shadow gradient.
   * Mimics real upper eyelash occlusion so the top edge integrates naturally into the eye socket.
   */
  static drawUpperLidShadow(ctx, outerR, ambientLight, baseAlpha = 0.34) {
    const shadowAlpha = (baseAlpha + 0.16 * (1 - ambientLight)).toFixed(2);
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
