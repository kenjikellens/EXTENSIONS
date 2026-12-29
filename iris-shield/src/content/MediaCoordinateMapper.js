/**
 * Maps normalized 0..1 iris coordinates onto viewport pixels while respecting CSS object-fit and object-position.
 */
export class MediaCoordinateMapper {
  /**
   * Computes the rendered media content rectangle inside an element's bounding box.
   * Accounts for object-fit (fill, contain, cover, none, scale-down) and percentage object-position.
   */
  computeContentRect(elementRect, naturalWidth, naturalHeight, objectFit = 'fill', objectPosition = '50% 50%') {
    const { left, top, width, height } = elementRect;
    if (!width || !height || !naturalWidth || !naturalHeight || objectFit === 'fill') {
      return { x: left, y: top, width, height };
    }

    const fitResolvers = {
      contain: () => {
        const scale = Math.min(width / naturalWidth, height / naturalHeight);
        return { contentWidth: naturalWidth * scale, contentHeight: naturalHeight * scale };
      },
      cover: () => {
        const scale = Math.max(width / naturalWidth, height / naturalHeight);
        return { contentWidth: naturalWidth * scale, contentHeight: naturalHeight * scale };
      },
      none: () => ({ contentWidth: naturalWidth, contentHeight: naturalHeight }),
      'scale-down': () => {
        const scale = Math.min(1, width / naturalWidth, height / naturalHeight);
        return { contentWidth: naturalWidth * scale, contentHeight: naturalHeight * scale };
      },
    };

    const resolveSize = fitResolvers[objectFit] ?? fitResolvers.fill;
    if (!fitResolvers[objectFit]) return { x: left, y: top, width, height };

    const { contentWidth, contentHeight } = resolveSize();
    const [posX, posY] = this.parseObjectPosition(objectPosition, width - contentWidth, height - contentHeight);

    return {
      x: left + posX,
      y: top + posY,
      width: contentWidth,
      height: contentHeight,
    };
  }

  /**
   * Parses computed CSS object-position values (percentages, keywords, or px) into pixel offsets.
   * Falls back to centered alignment when unknown CSS units are encountered.
   */
  parseObjectPosition(objectPosition, slackX = 0, slackY = 0) {
    const keywordMap = { left: 0, top: 0, center: 0.5, right: 1, bottom: 1 };
    const tokens = String(objectPosition ?? '50% 50%').trim().split(/\s+/);
    const parseToken = (token, slack) => {
      if (!token) return slack * 0.5;
      if (token in keywordMap) return slack * keywordMap[token];
      if (token.endsWith('%')) {
        const val = Number.parseFloat(token);
        return Number.isFinite(val) ? slack * (val / 100) : slack * 0.5;
      }
      if (token.endsWith('px')) {
        const px = Number.parseFloat(token);
        return Number.isFinite(px) ? px : slack * 0.5;
      }
      return slack * 0.5;
    };
    return [parseToken(tokens[0], slackX), parseToken(tokens[1] ?? tokens[0], slackY)];
  }

  /**
   * Maps an IrisMaskGeometry instance to viewport pixel coordinates for a DOM media element.
   * Reads element bounding rect and computed object-fit styles without modifying the DOM.
   */
  mapGeometryToViewport(geometry, elementRect, naturalWidth, naturalHeight, computedStyle) {
    const contentRect = this.computeContentRect(
      elementRect,
      naturalWidth,
      naturalHeight,
      computedStyle?.objectFit ?? 'fill',
      computedStyle?.objectPosition ?? '50% 50%',
    );
    return geometry.toRenderRectPixels(contentRect);
  }
}
