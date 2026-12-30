import { IrisMaskGeometry } from './IrisMaskGeometry.js';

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
      mapped.glint,
      IrisEyeRenderer.upperLidHeight(mapped),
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
    const featherPx = config.irisStyle === 'sclera'
      ? Math.min(1.25, outerR * (0.018 + fadeRatio * 0.035))
      : Math.max(0.7, outerR * (0.06 + fadeRatio * 0.075));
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
      mapped.glint,
      IrisEyeRenderer.upperLidHeight(mapped),
    );

    const localClip = mapped.clipPolygon.map(([px, py]) => [px - boxX, py - boxY]);
    sCtx.save();
    sCtx.globalCompositeOperation = 'destination-in';
    if ('filter' in sCtx) {
      sCtx.filter = `blur(${(featherPx * dpr).toFixed(2)}px)`;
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
    glint = IrisMaskGeometry.DEFAULT_GLINT,
    lidHeight = -1,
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
      IrisEyeRenderer.drawScleraLensBase(ctx, drawR, outerR, fadeRatio, scleraRgb, light);
    } else {
      const lighting = IrisEyeRenderer.darkLensLighting(light, scleraRgb);
      IrisEyeRenderer.drawDarkLensBase(ctx, drawR, outerR, fadeRatio, light, lighting);
      if (outerR > 9 && typeof document !== 'undefined' && typeof ctx.drawImage === 'function') {
        IrisEyeRenderer.drawFibers(ctx, outerR, light);
      }
      if (irisStyle === 'black-heart' && outerR >= 3.2) {
        IrisEyeRenderer.drawHeartOverlay(ctx, outerR, irisHeartColor, light, lighting);
      }
    }

    if (outerR >= 3.0) {
      IrisEyeRenderer.drawUpperLidShadow(ctx, drawR, light, irisStyle === 'sclera' ? 0.085 : 0.40, lidHeight);
    }
    if (outerR >= 3.5) {
      IrisEyeRenderer.drawCornealHighlights(ctx, outerR, light, glint);
    }

    ctx.restore();
  }

  // The pupil itself darkens the local average. Include the exposed eye
  // white and ease into the charcoal range only under stronger illumination.
  static darkLensLighting(light, rgb = [228, 224, 220]) {
    const peak = Math.max(...rgb, 1);
    const exposure = light * 0.6 + peak / 255 * 0.4;
    const t = Math.max(0, Math.min(1, (exposure - 0.54) / 0.4));
    const bright = t * t * (3 - 2 * t);
    const tint = rgb.map(channel => 1 - 0.48 * (peak - channel) / peak);
    return { bright, tint };
  }

  static drawDarkLensBase(ctx, drawR, outerR, fadeRatio, light, { bright, tint }) {
    const tone = level => tint.map(gain => Math.round(level * gain)).join(', ');
    const lift = light * 8 + bright * 23;
    const pupilColor = `rgb(${tone(1 + lift)})`;
    const body = 11 + light * 28 + bright * 15;
    const rim = tone(4 + lift);
    const ring = outerR / drawR;
    const pupil = 0.49 - 0.17 * light;
    const irisGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, drawR);
    irisGradient.addColorStop(0, pupilColor);
    irisGradient.addColorStop(pupil * ring, pupilColor);
    irisGradient.addColorStop((pupil + 0.09) * ring, `rgb(${tone(body - 2)})`);
    irisGradient.addColorStop(0.74 * ring, `rgb(${tone(body + 1)})`);
    irisGradient.addColorStop(ring, `rgb(${rim})`);
    if (fadeRatio > 0.02) {
      irisGradient.addColorStop(1, `rgba(${rim}, 0)`);
    }

    ctx.fillStyle = irisGradient;
    ctx.beginPath();
    ctx.arc(0, 0, drawR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Keep the fine radial detail fixed to the iris. Build it once, never randomize per frame.
  static drawFibers(ctx, radius, light) {
    if (!this.fibers) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 192;
      const pen = canvas.getContext('2d');
      if (!pen) return;
      pen.translate(96, 96);
      for (let i = 0; i < 204; i++) {
        pen.rotate(Math.PI * 2 / 204);
        pen.strokeStyle = i % 3 ? 'rgba(0,0,0,0.44)' : 'rgba(180,168,146,0.14)';
        pen.lineWidth = 0.9 + 0.55 * Math.cos(i * 7.3);
        pen.beginPath();
        pen.moveTo(46 + 7 * Math.sin(i * 3.8), 0);
        pen.quadraticCurveTo(62, 4 * Math.sin(i * 2.4), 80 + 6 * Math.cos(i * 4.1), 0);
        pen.stroke();
      }
      this.fibers = canvas;
    }
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (radius - 9) / 10) * (0.40 + light * 0.55);
    ctx.drawImage(this.fibers, -radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }

  // Intersect the actual eyelid contour with the iris vertical axis after undoing roll.
  static upperLidHeight({ cx, cy, ry, rotationRad, clipPolygon }) {
    if (clipPolygon.length < 3) return -1;
    const c = Math.cos(rotationRad);
    const s = Math.sin(rotationRad);
    let top = Infinity;
    let u, v;
    for (let i = 0; i <= clipPolygon.length; i++) {
      const [x, y] = clipPolygon[i % clipPolygon.length];
      const nextU = (x - cx) * c + (y - cy) * s;
      const nextV = (y - cy) * c - (x - cx) * s;
      if (i && (u < 0) !== (nextU < 0)) {
        top = Math.min(top, v + (nextV - v) * u / (u - nextU));
      }
      u = nextU;
      v = nextV;
    }
    return Number.isFinite(top) ? Math.min(0.8, Math.max(-1, top / ry)) : -1;
  }

  /**
   * Paints a blank sclera-white lens tinted to match the eye's sampled surrounding sclera RGB color.
   * Blends smoothly outward into surrounding sclera pixels using borderFade.
   */
  static drawScleraLensBase(ctx, drawR, outerR, fadeRatio, scleraRgb, light = 0.65) {
    const [r = 228, g = 224, b = 220] = Array.isArray(scleraRgb) ? scleraRgb : [228, 224, 220];
    // Lift exposure independently of the light's colour. Keep a little
    // neutral fill so small colour errors in dark video are not amplified.
    const peak = Math.max(r, g, b);
    const exposure = Math.min(1, light / 0.55);
    const level = Math.min(252, 92 + peak * 0.48 + 52 * exposure);
    const tint = Math.min(1.12, level * 0.82 / Math.max(peak, 1));
    const white = [r, g, b].map(channel => Math.round(level - (peak - channel) * tint));
    const center = white.map(channel => Math.min(255, channel + 5)).join(', ');
    const rim = white.map(channel => channel - 10).join(', ');
    // Keep the entire measured iris opaque. Only fade outside its radius.
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, drawR);
    grad.addColorStop(0, `rgb(${center})`);
    grad.addColorStop(0.65 * outerR / drawR, `rgb(${white.join(', ')})`);
    grad.addColorStop(outerR / drawR, `rgb(${rim})`);
    if (fadeRatio > 0.02) grad.addColorStop(1, `rgba(${rim}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, drawR, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draws a soft-edged colored heart symbol centered inside a dark contact lens.
   * Scales proportionally to iris radius and tempers opacity subtly in dim rooms so it looks natural under gloss.
   */
  static drawHeartOverlay(ctx, outerR, hexColor, ambientLight, { bright, tint }) {
    const s = outerR * 0.52;
    const alpha = Math.min(0.95, 0.72 + ambientLight * 0.25);

    ctx.save();
    ctx.translate(0, s * 0.06);
    ctx.globalAlpha *= alpha;
    const color = /^#[0-9a-f]{6}$/i.test(hexColor) ? hexColor : '#ff4d8d';
    const channels = tint.map((gain, i) => {
      const value = parseInt(color.slice(1 + 2 * i, 3 + 2 * i), 16);
      // A restrained reflection keeps even dark custom pigments responsive.
      return Math.round((value + (255 - value) * bright * 0.13) * gain);
    });
    ctx.fillStyle = `rgb(${channels.join(', ')})`;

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
  static drawUpperLidShadow(ctx, outerR, ambientLight, baseAlpha = 0.34, lidHeight = -1) {
    const shadowAlpha = (baseAlpha + 0.16 * (1 - ambientLight)).toFixed(2);
    const lidShadow = ctx.createLinearGradient(0, outerR * lidHeight, 0, outerR * (lidHeight + 0.64));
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
  static drawCornealHighlights(ctx, outerR, ambientLight, glint) {
    const intensity = (0.29 + glint.strength * 0.68) * (0.68 + ambientLight * 0.36);
    const gx = outerR * glint.x;
    const gy = outerR * glint.y;
    const gr = Math.max(1.25, outerR * 0.23);
    const primary = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    primary.addColorStop(0, `rgba(255, 255, 255, ${intensity})`);
    primary.addColorStop(0.24, `rgba(250, 252, 255, ${intensity * 0.87})`);
    primary.addColorStop(0.46, `rgba(224, 235, 248, ${intensity * 0.26})`);
    primary.addColorStop(1, 'rgba(224, 235, 248, 0)');
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();

    // Diffuse reflected light on the lower cornea, opposite the main highlight.
    const bx = -gx * 0.55;
    const by = outerR * 0.54;
    const br = outerR * 0.40;
    const glow = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    glow.addColorStop(0, `rgba(205, 220, 245, ${0.035 + intensity * 0.11})`);
    glow.addColorStop(1, 'rgba(205, 220, 245, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
}
