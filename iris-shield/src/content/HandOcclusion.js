import { WhiskerGeometry } from '../shared/WhiskerGeometry.js';

// Use palm polygons and individual finger segments instead of a bounding box:
// a visible eye between two fingers should remain visible.
export class HandOcclusion {
  static interpolate(before, after, t) {
    if (!before.length || !after.length) return t < 0.5 ? before : after;
    const unused = new Set(after);
    const result = [];
    for (const hand of before) {
      let match;
      let distance = 0.30;
      for (const other of unused) {
        const d = Math.hypot(hand[9][0] - other[9][0], hand[9][1] - other[9][1]);
        if (d < distance) {
          distance = d;
          match = other;
        }
      }
      if (match) {
        unused.delete(match);
        result.push(hand.map(([x, y], i) => [
          x + (match[i][0] - x) * t, y + (match[i][1] - y) * t,
        ]));
      } else if (t < 0.5) result.push(hand);
    }
    if (t >= 0.5) result.push(...unused);
    return result;
  }

  constructor(hands, width, height) {
    this.width = width;
    this.height = height;
    this.hands = hands.map(hand => {
      const points = hand.map(([x, y]) => [x * width, y * height]);
      const distance = (a, b) => Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
      const span = Math.max(distance(5, 17), distance(0, 9) * 0.72);
      const palm = [0, 1, 5, 9, 13, 17].map(i => points[i]);
      const segments = [];
      const add = ([x, y], [u, v], r) => {
        const dx = u - x, dy = v - y;
        segments.push({ x, y, dx, dy, len2: dx * dx + dy * dy || 1, radius: r * span });
      };
      palm.forEach((point, i) => add(point, palm[(i + 1) % palm.length], 0.13));
      for (const start of [1, 5, 9, 13, 17]) {
        const r = start === 1 ? 0.17 : start === 17 ? 0.115 : 0.14;
        for (let j = 0; j < 3; j++) add(points[start + j], points[start + j + 1], r * (1 - 0.09 * j));
      }
      return { palm, segments };
    });
  }

  covers(nx, ny, margin = 0) {
    const x = nx * this.width, y = ny * this.height;
    for (const { palm, segments } of this.hands) {
      let inside = false;
      for (let i = 0, j = palm.length - 1; i < palm.length; j = i++) {
        const [ax, ay] = palm[i], [bx, by] = palm[j];
        if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
      }
      if (inside) return true;
      for (const s of segments) {
        const u = x - s.x, v = y - s.y;
        const t = Math.max(0, Math.min(1, (u * s.dx + v * s.dy) / s.len2));
        if ((u - s.dx * t) ** 2 + (v - s.dy * t) ** 2 <= (s.radius + margin) ** 2) return true;
      }
    }
    return false;
  }

  filterEyes(masks) {
    return masks.filter(m => !this.covers(m.cx, m.cy, 0.8 * Math.min(m.rx * this.width, m.ry * this.height)));
  }

  trim(stroke) {
    const limit = stroke.visibleReach ?? 1;
    const [a, b, c] = [stroke.start, stroke.control, stroke.end];
    const pad = stroke.widthNorm * Math.max(this.width, this.height);
    for (let i = 0; i <= 16; i++) {
      const t = limit * i / 16;
      const u = 1 - t;
      const x = u*u*a[0] + 2*u*t*b[0] + t*t*c[0];
      const y = u*u*a[1] + 2*u*t*b[1] + t*t*c[1];
      if (this.covers(x, y, pad)) return { ...stroke, visibleReach: Math.max(0, t - limit / 16) };
    }
    return stroke;
  }

  filterWhiskers(whiskers) {
    return whiskers.map(face => new WhiskerGeometry({
      ambientLight: face.ambientLight,
      cheeks: face.cheeks.map(cheek => ({
        ...cheek, strokes: cheek.strokes.map(stroke => this.trim(stroke)),
      })),
    }));
  }
}
