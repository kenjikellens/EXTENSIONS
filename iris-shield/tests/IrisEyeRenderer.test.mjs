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
  let bezierCurves = 0;

  return {
    gradients,
    fills,
    rotations,
    /** Returns the number of eyelid clips triggered. */
    getClipCount: () => clips,
    /** Returns the number of curved eyelid Bezier segments drawn. */
    getQuadCurveCount: () => quadCurves,
    /** Returns the number of cubic Bezier segments drawn for custom lens icons. */
    getBezierCurveCount: () => bezierCurves,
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
    /** Counts cubic Bezier curves used by custom lens heart shapes. */
    bezierCurveTo() {
      bezierCurves += 1;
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

  const drawCalls = [];
  const scratchCtx = {
    ...createMockCanvasContext(),
    globalCompositeOperation: 'source-over',
    filter: 'none',
    setTransform() {},
    clearRect() {},
  };
  const origDoc = globalThis.document;
  globalThis.document = {
    /** Provides a mock offscreen canvas supporting feathered destination-in compositing checks. */
    createElement: () => ({
      width: 0,
      height: 0,
      /** Returns the instrumented mock scratch context. */
      getContext: () => scratchCtx,
    }),
  };
  IrisEyeRenderer.scratchCanvas = null;
  IrisEyeRenderer.scratchContext = null;

  try {
    const destCtx = {
      ...createMockCanvasContext(),
      getTransform: () => ({ a: 2, b: 0 }),
      /** Records composited scratch canvas draws onto the destination canvas. */
      drawImage(_img, _sx, _sy, sw, sh, _dx, _dy, dw, dh) {
        drawCalls.push({ sw, sh, dw, dh });
      },
    };
    IrisEyeRenderer.drawIrisMasks(destCtx, [mask], { x: 0, y: 0, width: 400, height: 300 }, { maskOpacity: 1, borderFade: 0.4 });
    assert.equal(drawCalls.length, 1);
    assert.equal(drawCalls[0].sw, drawCalls[0].dw * 2);
    assert.ok(scratchCtx.filter.startsWith('blur('));

    const scleraMask = new IrisMaskGeometry({
      cx: 0.5,
      cy: 0.5,
      rx: 0.05,
      ry: 0.05,
      scleraRgb: [215, 205, 195],
    });
    const scleraCtx = createMockCanvasContext();
    IrisEyeRenderer.drawIrisMasks(
      scleraCtx,
      [scleraMask],
      { x: 0, y: 0, width: 400, height: 300 },
      { irisStyle: 'sclera' },
    );
    assert.ok(scleraCtx.gradients.flat().some((stop) => stop.color.includes('247, 238, 228')));

    const heartCtx = createMockCanvasContext();
    IrisEyeRenderer.drawIrisMasks(
      heartCtx,
      [scleraMask],
      { x: 0, y: 0, width: 400, height: 300 },
      { irisStyle: 'black-heart', irisHeartColor: '#ff3366' },
    );
    assert.equal(heartCtx.getBezierCurveCount(), 2);
    assert.ok(heartCtx.fills.includes('rgb(255, 62, 106)'));
  } finally {
    IrisEyeRenderer.scratchCanvas = null;
    IrisEyeRenderer.scratchContext = null;
    globalThis.document = origDoc;
  }
});

test('lid shadow follows the tilted eye opening at the iris center', () => {
  const shape = { cx: 50, cy: 50, ry: 10, rotationRad: Math.PI / 2,
    clipPolygon: [[54, 30], [54, 70], [42, 70], [42, 30]] };
  assert.ok(Math.abs(IrisEyeRenderer.upperLidHeight(shape) + 0.4) < 1e-6);
  assert.equal(IrisEyeRenderer.upperLidHeight({ ...shape, clipPolygon: [] }), -1);
});

test('eye sampling detects a small reflection and rejects a bright flank', async () => {
  const { EyeLightingSampler } = await import('../src/offscreen/EyeLightingSampler.js');
  const w = EyeLightingSampler.SAMPLE_WIDTH;
  const pixels = new Float32Array(w * EyeLightingSampler.SAMPLE_HEIGHT).fill(0.12);
  for (let i = 0; i < pixels.length; i++) if (i % w < 13) pixels[i] = 0.85;
  assert.equal(EyeLightingSampler.findGlint(pixels), null);
  pixels[6 * w + 18] = 0.95;
  const glint = EyeLightingSampler.findGlint(pixels);
  assert.ok(glint.x > 0.25 && glint.y < 0 && glint.strength > 0.8);
});

test('reflection survives messaging and moves gradually between buffered samples', async () => {
  const { SyncedVideoBuffer } = await import('../src/content/SyncedVideoBuffer.js');
  const { TemporalIrisSmoother } = await import('../src/content/TemporalIrisSmoother.js');
  const mask = x => new IrisMaskGeometry({ cx: 0.5, cy: 0.5, rx: 0.04, ry: 0.04,
    glint: { x, y: -0.21, strength: 0.6 } });
  const a = IrisMaskGeometry.fromPlainObject(JSON.parse(JSON.stringify(mask(-0.4).toPlainObject())));
  const b = mask(0.4);
  const buffer = new SyncedVideoBuffer();
  buffer.attachAnalysisResult(100, [a]);
  buffer.attachAnalysisResult(200, [b]);
  const mid = buffer.getMasksForTimestamp(150).masks[0];
  assert.deepEqual(mid.toRenderRectPixels({ x: 0, y: 0, width: 400, height: 300 }).glint,
    { x: 0, y: -0.21, strength: 0.6 });
  const smoother = new TemporalIrisSmoother();
  smoother.update([a], 100);
  const x = smoother.update([b], 150)[0].glint.x;
  assert.ok(x > -0.4 && x < 0);
});

test('white lens only fades outside the iris, even in dim light', () => {
  const ctx = createMockCanvasContext();
  IrisEyeRenderer.drawScleraLensBase(ctx, 48, 40, 0.8, [90, 85, 80]);
  const stops = ctx.gradients[0];
  assert.equal(stops.at(-2).offset, 40 / 48);
  assert.ok(stops.slice(0, -1).every(stop => stop.color.startsWith('rgb(')));
  assert.equal(stops.at(-1).color, 'rgba(177, 172, 166, 0)');
});

test('white lenses follow the illumination of exposed eye white, excluding skin beyond the lids', async () => {
  const { EyeLightingSampler } = await import('../src/offscreen/EyeLightingSampler.js');
  const sampler = new EyeLightingSampler();
  const data = new Uint8ClampedArray(32 * 16 * 4);
  sampler.context = {
    clearRect() {}, save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, drawImage() {},
    getImageData: () => ({ data }),
  };
  const mask = { cx: 0.5, cy: 0.5, rx: 0.25, ry: 0.25,
    eyelidPolygon: [[0.1, 0.3], [0.9, 0.3], [0.9, 0.7], [0.1, 0.7]] };
  for (const rgb of [[240, 182, 110], [160, 194, 235], [220, 220, 220]]) {
    for (let i = 0; i < 512; i++) {
      const col = i % 32;
      data.set([...(col < 3 || col > 28 ? [255, 255, 255] : rgb), 255], i * 4);
    }
    const sample = sampler.sampleEyeAppearance({}, mask, 160, 160);
    assert.deepEqual(sample.scleraRgb, rgb);
    const ctx = createMockCanvasContext();
    IrisEyeRenderer.drawScleraLensBase(ctx, 48, 40, 0.8, sample.scleraRgb, sample.ambientLight);
    const [red, , blue] = ctx.gradients[0][1].color.match(/[0-9]+/g).map(Number);
    assert.equal(Math.sign(red - blue), Math.sign(rgb[0] - rgb[2]));
    assert.ok(Math.abs(red - blue) >= Math.abs(rgb[0] - rgb[2]) * 0.7);
  }
});

test('dark lenses and custom heart pigments respond to brightness and local colour', () => {
  function sample(light, rgb, style = 'black-heart') {
    const ctx = createMockCanvasContext();
    IrisEyeRenderer.drawSingleContactIris(ctx, 40, 40, 30, 30, 0, 0.35, light, style, '#ba4070', rgb);
    const channels = value => value.match(/[0-9]+/g).map(Number);
    return { pupil: channels(ctx.gradients[0][0].color), heart: style === 'black-heart' && channels(ctx.fills[1]) };
  }
  const dim = sample(0.2, [70, 70, 70]);
  const bright = sample(0.95, [255, 255, 255]);
  const warm = sample(0.95, [255, 198, 120]);
  const cool = sample(0.95, [140, 200, 255]);
  assert.deepEqual(bright.pupil, sample(0.95, [255, 255, 255], 'black').pupil);
  assert.ok(dim.pupil[0] < 6 && bright.pupil[0] >= 25 && bright.pupil[0] <= 40);
  assert.ok(bright.heart[1] > dim.heart[1]);
  assert.ok(warm.pupil[0] > warm.pupil[2] && warm.heart[2] < bright.heart[2]);
  assert.ok(cool.pupil[2] > cool.pupil[0] && cool.heart[0] < bright.heart[0]);
});
