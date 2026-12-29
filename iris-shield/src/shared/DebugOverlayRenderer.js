/**
 * Renders selective AI and detection diagnostic overlays (bounding boxes, 468 mesh, eye lids, and iris dots).
 */
export class DebugOverlayRenderer {
  static GENDER_LABELS = { female: 'vrouw', male: 'man', unknown: 'onbekend' };

  /**
   * Draws enabled diagnostic layers for each detected face inside contentRect.
   * Allows toggling BlazeFace/gender boxes, FaceMesh dots, eyelid contours, and iris points independently.
   */
  static drawDebugFaces(
    ctx,
    debugFaces,
    contentRect,
    {
      showBoxes = true,
      showFaceMesh = true,
      showEyes = true,
      showIrises = true,
      minLabelY = 0,
      fontSize = 11,
      dotScale = 1,
    } = {},
  ) {
    if (!ctx || !Array.isArray(debugFaces) || !debugFaces.length) return;
    if (!showBoxes && !showFaceMesh && !showEyes && !showIrises) return;

    ctx.save();
    ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
    ctx.lineWidth = 2;

    for (const face of debugFaces) {
      if (showFaceMesh) {
        DebugOverlayRenderer.drawDotLayer(ctx, face.features, contentRect, '#fde047', 1.3 * dotScale);
      }
      if (showEyes) {
        DebugOverlayRenderer.drawDotLayer(ctx, face.eyes, contentRect, '#38bdf8', 2.0 * dotScale);
      }
      if (showIrises) {
        DebugOverlayRenderer.drawDotLayer(ctx, face.irises, contentRect, '#f43f5e', 2.6 * dotScale);
      }
      if (showBoxes) {
        DebugOverlayRenderer.drawFaceBox(ctx, face, contentRect, minLabelY, fontSize);
      }
    }

    ctx.restore();
  }

  /**
   * Draws the face detection bounding box and gender classification confidence badge.
   * Uses green when the face qualifies for masking and amber when below threshold or male.
   */
  static drawFaceBox(ctx, face, contentRect, minLabelY, fontSize) {
    const [nx = 0, ny = 0, nw = 0, nh = 0] = face.box ?? [];
    const x = contentRect.x + nx * contentRect.width;
    const y = contentRect.y + ny * contentRect.height;
    const w = nw * contentRect.width;
    const h = nh * contentRect.height;
    const color = face.masked ? '#10b981' : '#f59e0b';
    const genderText = DebugOverlayRenderer.GENDER_LABELS[face.gender] ?? face.gender;
    const label = `${genderText} ${Math.round((face.genderScore ?? 0) * 100)}%`;

    ctx.strokeStyle = color;
    ctx.strokeRect(x, y, w, h);

    const badgeH = fontSize + 6;
    const labelY = Math.max(minLabelY, y - badgeH - 1);
    const textWidth = ctx.measureText(label).width;
    ctx.fillStyle = color;
    ctx.fillRect(x, labelY, textWidth + 8, badgeH);
    ctx.fillStyle = '#0f172a';
    ctx.fillText(label, x + 4, labelY + fontSize + 1);
  }

  /**
   * Plots normalized [nx, ny] neural-network landmark points onto the target canvas context.
   * Pure drawing helper shared across live overlay and buffered video frames.
   */
  static drawDotLayer(ctx, points, contentRect, color, radius) {
    if (!Array.isArray(points) || !points.length) return;
    ctx.fillStyle = color;
    for (const [nx, ny] of points) {
      const px = contentRect.x + nx * contentRect.width;
      const py = contentRect.y + ny * contentRect.height;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
