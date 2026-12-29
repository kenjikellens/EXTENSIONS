import test from 'node:test';
import assert from 'node:assert/strict';
import { IrisEyeRenderer } from '../src/shared/IrisEyeRenderer.js';
import { IrisMaskGeometry } from '../src/shared/IrisMaskGeometry.js';

/**
 * Records radial gradient stops and fill styles emitted during eye rendering tests.
 */
function createMockCanvasContext() {
  const gradients = [];
  const fills = [];
  const rotations = [];
  let clips = 0;
  let quadCurves = 0;

  return {
    gradients,
    fills,
    rotations,
    /** Returns the number of eyelid clips triggered. */
    getClipCount: () => clips,
    /** Returns the number of curved eyelid Bezier segments drawn. */
    getQuadCurveCount: () => quadCurves,
    globalAlpha: 1,
    fillStyle: null,
    save() {},
    restore() {},
    translate() {},
    /** Records canvas rotation angles. */
    rotate(angle) {
      rotations.push(angle);
    },
    scale() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    /** Counts quadratic Bezier curves used for smooth eyelid contours. */
    quadraticCurveTo() {
      quadCurves += 1;
    },
    closePath() {},
    /** Records clip invocations. */
    clip() {
      clips += 1;
    },
    arc() {},
    /** Records a linear upper-eyelid shadow gradient. */
    createLinearGradient() {
      const stops = [];
      const gradient = {
        /** Stores linear color stop definitions. */
        addColorStop(offset, color) {
          stops.push({ offset, color });
        },
      };
      gradients.push(stops);
      return gradient;
    },
    /** Records a radial gradient and tracks added color stops. */
    createRadialGradient() {
      const stops = [];
      const gradient = {
        /** Stores color stop definitions. */
        addColorStop(offset, color) {
          stops.push({ offset, color });
        },
      };
      gradients.push(stops);
      return gradient;
    },
    /** Records the active fill style when drawing layers. */
    fill() {
      fills.push(this.fillStyle);
    },
  };
}

test('IrisEyeRenderer draws soft black contact-lens gradient and corneal highlights instead of flat #000000', () => {
  const ctx = createMockCanvasContext();
  const mask = new IrisMaskGeometry({
    cx: 0.5,
    cy: 0.5,
    rx: 0.05,
    ry: 0.06,
    eyelidPolygon: [[0.43, 0.48], [0.50, 0.44], [0.57, 0.48], [0.50, 0.56]],
  });

  IrisEyeRenderer.drawIrisMasks(ctx, [mask], { x: 0, y: 0, width: 400, height: 300 }, 1);

  assert.equal(ctx.getClipCount(), 1);
  assert.equal(ctx.getQuadCurveCount(), 4);
  assert.equal(ctx.fills.length, 4);
  assert.equal(ctx.gradients.length, 4);
  assert.ok(!ctx.gradients[0].some((s) => s.color === '#000000'));
  assert.ok(ctx.gradients[0].some((s) => s.color.endsWith(', 0)')));
  assert.ok(ctx.gradients[2].some((s) => s.color.includes('255, 255, 255')));

  const tiltedCtx = createMockCanvasContext();
  const tiltedMask = new IrisMaskGeometry({
    cx: 0.5,
    cy: 0.5,
    rx: 0.04,
    ry: 0.06,
    rotationRad: 0.55,
  });
  IrisEyeRenderer.drawIrisMasks(tiltedCtx, [tiltedMask], { x: 0, y: 0, width: 400, height: 300 }, 1);
  assert.deepEqual(tiltedCtx.rotations, [0.55]);
});
