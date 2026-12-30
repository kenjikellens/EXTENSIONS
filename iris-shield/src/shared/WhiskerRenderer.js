/**
 * Paints delicate, skin-blended cheek whiskers with hair-trimmed Bezier gradients, color, and opacity.
 */
export class WhiskerRenderer {
  /**
   * Draws all WhiskerGeometry objects mapped inside contentRect using configured hex color and opacity.
   * Skips rendering cleanly when ctx, geometries, or opacity are empty.
   */
  static drawWhiskers(ctx, whiskerGeometries, contentRect, { whiskerColor = '#1c1917', whiskerOpacity = 0.85 } = {}) {
    if (!ctx || !Array.isArray(whiskerGeometries) || !whiskerGeometries.length) return;
    const opacity = Math.min(1, Math.max(0, Number(whiskerOpacity) || 0));
    if (opacity <= 0.01) return;

    const rgb = WhiskerRenderer.parseHexRgb(whiskerColor);
    ctx.save();
    ctx.globalAlpha *= opacity;

    for (const geometry of whiskerGeometries) {
      const cheeks = geometry.toRenderStrokesPixels(contentRect);
      const litRgb = WhiskerRenderer.computeLitRgb(rgb, geometry.ambientLight);
      for (const cheek of cheeks) {
        for (const stroke of cheek.strokes) {
          WhiskerRenderer.drawTaperedWhiskerStroke(ctx, stroke, litRgb);
        }
      }
    }

    ctx.restore();
  }

  /**
   * Draws one sleek dual-pass eyeliner brushstroke clipped smoothly at hair boundaries via De Casteljau split.
   * Pairs a soft skin-blended halo with a fine tapered pigment core so lines sit naturally in the skin.
   */
  static drawTaperedWhiskerStroke(ctx, stroke, litRgb) {
    const reach = Number.isFinite(stroke.visibleReach) ? Math.min(1, Math.max(0, stroke.visibleReach)) : 1;
    if (reach < 0.12) return;

    const [sx, sy] = stroke.start;
    const [cx, cy, ex, ey] = WhiskerRenderer.trimQuadraticCurve(stroke.start, stroke.control, stroke.end, reach);
    const dx = ex - sx;
    const dy = ey - sy;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;

    const nx = -dy / len;
    const ny = dx / len;
    const [r, g, b] = litRgb;

    // Soft outer skin-blend halo followed by a finer pigment core stroke
    WhiskerRenderer.fillTaperedRibbon(ctx, {
      sx, sy, cx, cy, ex, ey, nx, ny,
      halfRoot: stroke.widthPx * 0.30,
      halfBody: stroke.widthPx * 0.85,
      halfTip: Math.max(0.18, stroke.widthPx * 0.10),
      stops: [
        [0, `rgba(${r}, ${g}, ${b}, 0.06)`],
        [0.18, `rgba(${r}, ${g}, ${b}, 0.24)`],
        [0.65, `rgba(${r}, ${g}, ${b}, 0.18)`],
        [1, `rgba(${r}, ${g}, ${b}, 0)`],
      ],
      blurPx: stroke.widthPx * 0.9,
      r, g, b,
    });

    WhiskerRenderer.fillTaperedRibbon(ctx, {
      sx, sy, cx, cy, ex, ey, nx, ny,
      halfRoot: stroke.widthPx * 0.14,
      halfBody: stroke.widthPx * 0.44,
      halfTip: Math.max(0.10, stroke.widthPx * 0.05),
      stops: [
        [0, `rgba(${r}, ${g}, ${b}, 0.18)`],
        [0.14, `rgba(${r}, ${g}, ${b}, 0.90)`],
        [0.62, `rgba(${r}, ${g}, ${b}, 0.78)`],
        [1, `rgba(${r}, ${g}, ${b}, 0)`],
      ],
      blurPx: 0,
      r, g, b,
    });
  }

  /**
   * Fills a single tapered Bezier ribbon along (sx, sy)->(cx, cy)->(ex, ey) with linear gradient transparency.
   * Shared helper avoiding duplicated path and gradient setup between skin halo and core pigment passes.
   */
  static fillTaperedRibbon(ctx, { sx, sy, cx, cy, ex, ey, nx, ny, halfRoot, halfBody, halfTip, stops, blurPx, r, g, b }) {
    const grad = ctx.createLinearGradient(sx, sy, ex, ey);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }

    ctx.save();
    if (blurPx > 0 && 'shadowBlur' in ctx) {
      ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.22)`;
      ctx.shadowBlur = Math.max(0.8, blurPx);
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx + nx * halfRoot, sy + ny * halfRoot);
    ctx.quadraticCurveTo(
      cx + nx * halfBody,
      cy + ny * halfBody,
      ex + nx * halfTip,
      ey + ny * halfTip,
    );
    ctx.lineTo(ex - nx * halfTip, ey - ny * halfTip);
    ctx.quadraticCurveTo(
      cx - nx * halfBody,
      cy - ny * halfBody,
      sx - nx * halfRoot,
      sy - ny * halfRoot,
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /**
   * Splits a quadratic Bezier [start, control, end] at parameter t in (0, 1] using De Casteljau's algorithm.
   * Returns trimmed [newControlX, newControlY, newEndX, newEndY] while preserving original curvature.
   */
  static trimQuadraticCurve(start, control, end, reach) {
    if (reach >= 0.999) {
      return [control[0], control[1], end[0], end[1]];
    }
    const q0x = start[0] + (control[0] - start[0]) * reach;
    const q0y = start[1] + (control[1] - start[1]) * reach;
    const q1x = control[0] + (end[0] - control[0]) * reach;
    const q1y = control[1] + (end[1] - control[1]) * reach;
    const ex = q0x + (q1x - q0x) * reach;
    const ey = q0y + (q1y - q0y) * reach;
    return [q0x, q0y, ex, ey];
  }

  /**
   * Adapts whisker RGB intensity gently to ambient scene illumination.
   * Keeps painted tones balanced between bright studio scenes and dimly lit rooms.
   */
  static computeLitRgb([r, g, b], ambientLight = 0.65) {
    const scale = 0.82 + Math.min(1, Math.max(0.15, Number(ambientLight) || 0.65)) * 0.22;
    const clampByte = (val) => Math.min(255, Math.max(0, Math.round(val)));
    return [clampByte(r * scale), clampByte(g * scale), clampByte(b * scale)];
  }

  /**
   * Parses a 6-digit hex color string into an [r, g, b] integer tuple with charcoal fallback.
   * Ignores invalid color strings safely.
   */
  static parseHexRgb(hexColor) {
    const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hexColor ?? ''));
    if (!match) return [28, 25, 23];
    return [
      Number.parseInt(match[1], 16),
      Number.parseInt(match[2], 16),
      Number.parseInt(match[3], 16),
    ];
  }
}
