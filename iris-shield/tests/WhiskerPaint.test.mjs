import test from 'node:test';
import assert from 'node:assert/strict';
import { ExtensionSettings } from '../src/shared/ExtensionSettings.js';
import { WhiskerGeometry } from '../src/shared/WhiskerGeometry.js';
import { WhiskerRenderer } from '../src/shared/WhiskerRenderer.js';
import { SyncedVideoBuffer } from '../src/content/SyncedVideoBuffer.js';

function createSample468Mesh({ yaw = 0 } = {}) {
  const mesh = Array.from({ length: 478 }, () => [500, 500, 0]);
  mesh[1] = [500, 520, 0];
  mesh[10] = [500, 320, 0];
  mesh[152] = [500, 680, 0];

  const rightScale = yaw > 0.6 ? 0.25 : 1.0;
  // Subject right cheek (viewer left)
  mesh[101] = [445, 510, 0];
  mesh[36] = [455, 515, 0];
  mesh[203] = [465, 535, 0];
  mesh[206] = [468, 550, 0];
  mesh[117] = [445 - 95 * rightScale, 495, 0];
  mesh[123] = [445 - 105 * rightScale, 502, 0];
  mesh[205] = [448, 540, 0];
  mesh[147] = [448 - 100 * rightScale, 542, 0];
  mesh[93] = [448 - 115 * rightScale, 548, 0];
  mesh[207] = [452, 570, 0];
  mesh[216] = [458, 575, 0];
  mesh[212] = [452 - 90 * rightScale, 585, 0];
  mesh[58] = [452 - 110 * rightScale, 600, 0];
  mesh[187] = [452 - 92 * rightScale, 582, 0];
  mesh[132] = [452 - 110 * rightScale, 592, 0];

  // Subject left cheek (viewer right)
  mesh[330] = [555, 510, 0];
  mesh[266] = [545, 515, 0];
  mesh[423] = [535, 535, 0];
  mesh[426] = [532, 550, 0];
  mesh[346] = [650, 495, 0];
  mesh[352] = [660, 502, 0];
  mesh[425] = [552, 540, 0];
  mesh[376] = [652, 542, 0];
  mesh[323] = [667, 548, 0];
  mesh[427] = [548, 570, 0];
  mesh[436] = [542, 575, 0];
  mesh[432] = [642, 585, 0];
  mesh[288] = [662, 600, 0];
  mesh[411] = [644, 582, 0];
  mesh[361] = [662, 592, 0];

  return mesh;
}

test('ExtensionSettings validates whiskerEnabled, whiskerColor, and whiskerOpacity bounds', () => {
  const defaults = new ExtensionSettings();
  assert.equal(defaults.whiskerEnabled, false);
  assert.equal(defaults.whiskerColor, '#1c1917');
  assert.equal(defaults.whiskerOpacity, 0.85);

  const custom = new ExtensionSettings({
    whiskerEnabled: true,
    whiskerColor: '#FF4D8D',
    whiskerOpacity: 0.05,
  });
  assert.equal(custom.whiskerEnabled, true);
  assert.equal(custom.whiskerColor, '#ff4d8d');
  assert.equal(custom.whiskerOpacity, 0.15);

  const invalid = new ExtensionSettings({ whiskerColor: 'red', whiskerOpacity: 4 });
  assert.equal(invalid.whiskerColor, '#1c1917');
  assert.equal(invalid.whiskerOpacity, 1);
  assert.notEqual(defaults.getAnalysisFingerprint(), custom.getAnalysisFingerprint());
});

test('WhiskerGeometry extracts left and right cheek/jaw arcs and hides far cheek on profile yaw', () => {
  const frontal = WhiskerGeometry.fromFaceResult(
    { mesh: createSample468Mesh({ yaw: 0 }), rotation: { angle: { yaw: 0 } } },
    1000,
    1000,
  );
  assert.ok(frontal);
  assert.equal(frontal.cheeks.length, 2);
  assert.equal(frontal.cheeks[0].strokes.length, 3);
  assert.equal(frontal.cheeks[1].strokes.length, 3);

  // Verify symmetric equal angular spacing across top-mid and mid-bottom whiskers on both cheeks
  const angleDelta = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (const cheek of frontal.cheeks) {
    const angles = cheek.strokes.map((s) => Math.atan2(s.end[1] - s.start[1], s.end[0] - s.start[0]));
    const d1 = angleDelta(angles[1], angles[0]);
    const d2 = angleDelta(angles[2], angles[1]);
    assert.ok(Math.abs(d1 - d2) < 0.02);
  }

  const profile = WhiskerGeometry.fromFaceResult(
    { mesh: createSample468Mesh({ yaw: 0.85 }), rotation: { angle: { yaw: 0.85 } } },
    1000,
    1000,
  );
  assert.ok(profile);
  assert.equal(profile.cheeks.length, 1);
  assert.equal(profile.cheeks[0].side, 'left');

  const boxFallback = WhiskerGeometry.fromFaceResult(
    { box: [300, 300, 220, 260], rotation: { angle: { yaw: 0 } } },
    1000,
    1000,
  );
  assert.ok(boxFallback);
  assert.equal(boxFallback.cheeks.length, 2);
});

test('WhiskerGeometry interpolates smoothly across frames in SyncedVideoBuffer', () => {
  const w1 = WhiskerGeometry.fromFaceResult({ box: [200, 200, 200, 200] }, 1000, 1000);
  const w2 = WhiskerGeometry.fromFaceResult({ box: [400, 200, 200, 200] }, 1000, 1000);

  const buffer = new SyncedVideoBuffer(null);
  buffer.attachAnalysisResult(100, [], [], [w1]);
  buffer.attachAnalysisResult(200, [], [], [w2]);

  const mid = buffer.getMasksForTimestamp(150);
  assert.equal(mid.whiskers.length, 1);
  const [cx] = mid.whiskers[0].getCentroid();
  assert.ok(Math.abs(cx - 0.40) < 0.01);
});

test('WhiskerRenderer paints tapered Bezier cheek whiskers with configured color and opacity', () => {
  const w = WhiskerGeometry.fromFaceResult({ box: [300, 300, 240, 240] }, 1000, 1000, { ambientLight: 0.8 });
  const curves = [];
  const fills = [];
  const alphas = [];
  const stops = [];
  const mockCtx = {
    globalAlpha: 1,
    fillStyle: '',
    save() {},
    restore() {},
    beginPath() {},
    moveTo() {},
    quadraticCurveTo(...args) { curves.push(args); },
    lineTo() {},
    arc() {},
    closePath() {},
    createLinearGradient() {
      return { addColorStop(offset, color) { stops.push([offset, color]); } };
    },
    fill() {
      fills.push(this.fillStyle);
      alphas.push(this.globalAlpha);
    },
  };

  WhiskerRenderer.drawWhiskers(
    mockCtx,
    [w],
    { x: 0, y: 0, width: 1000, height: 1000 },
    { whiskerColor: '#ff4d8d', whiskerOpacity: 0.6 },
  );

  assert.equal(curves.length, 24); // 6 whisker strokes * 2 blend passes * 2 quadratic Bezier edges each
  assert.equal(fills.length, 12);  // 6 strokes * 2 passes (soft skin halo + crisp pigment core)
  assert.ok(stops.some(([offset]) => offset === 0));
  assert.ok(stops.some(([offset]) => offset === 1));
  assert.ok(alphas.every((a) => Math.abs(a - 0.6) < 1e-6));
});

test('WhiskerSkinVisibility trims whiskers where dark hair covers outer cheek pixels', async () => {
  const { WhiskerSkinVisibility } = await import('../src/offscreen/WhiskerSkinVisibility.js');
  const skin = [215, 168, 146];
  const hair = [34, 26, 24];
  const count = 9;
  const data = new Uint8ClampedArray(count * 4);
  for (let i = 0; i < count; i++) {
    const rgb = i >= 5 ? hair : skin;
    data[i * 4] = rgb[0];
    data[i * 4 + 1] = rgb[1];
    data[i * 4 + 2] = rgb[2];
    data[i * 4 + 3] = 255;
  }

  const profile = WhiskerSkinVisibility.rgbToYCbCr(...skin);
  const reach = WhiskerSkinVisibility.computeVisibleReach(data, 0, count, profile);
  assert.ok(reach > 0.35 && reach < 0.7);

  // Full occlusion across inner cheek drops the whisker completely
  const allHair = new Uint8ClampedArray(count * 4);
  for (let i = 0; i < count; i++) {
    allHair[i * 4] = hair[0];
    allHair[i * 4 + 1] = hair[1];
    allHair[i * 4 + 2] = hair[2];
    allHair[i * 4 + 3] = 255;
  }
  assert.equal(WhiskerSkinVisibility.computeVisibleReach(allHair, 0, count, profile), 0);
});

test('ExtensionSettings validates whiskerScale bounds and WhiskerRenderer trims curved Bezier at visibleReach', () => {
  const narrow = new ExtensionSettings({ whiskerScale: 0.20 });
  const wide = new ExtensionSettings({ whiskerScale: 2.50 });
  assert.equal(narrow.whiskerScale, 0.50);
  assert.equal(wide.whiskerScale, 1.40);

  const [cx, cy, ex, ey] = WhiskerRenderer.trimQuadraticCurve([0, 0], [50, -20], [100, 0], 0.5);
  assert.equal(cx, 25);
  assert.equal(cy, -10);
  assert.equal(ex, 50);
  assert.equal(ey, -10);
});

test('a covered strand stays in its own row and cheek brightness is local', async () => {
  const { WhiskerSkinVisibility } = await import('../src/offscreen/WhiskerSkinVisibility.js');
  const face = { box: [100, 100, 400, 400] };
  const geometry = WhiskerGeometry.fromFaceResult(face, 640, 640);
  const count = WhiskerSkinVisibility.SAMPLES_PER_STROKE;
  const ctx = {
    canvas: {}, drawImage() {}, clearRect() {},
    getImageData() {
      const data = new Uint8ClampedArray(this.canvas.width * 4);
      for (let i = 0; i < this.canvas.width; i++) {
        const lum = i < 4 ? 160 : i < 4 + count ? 20 : i < 4 + 3 * count ? 125 : 195;
        data.set([lum, lum, lum, 255], i * 4);
      }
      return { data };
    },
  };
  const result = new WhiskerSkinVisibility().evaluateFaceWhiskers(ctx, {}, face, geometry, 640, 640);
  assert.deepEqual(result.cheeks[0].strokes.map(s => s.visibleReach), [0, 1, 1]);
  const mid = WhiskerGeometry.interpolatePair(geometry, result, 0.5);
  assert.deepEqual(mid.cheeks[0].strokes.map(s => s.visibleReach), [0.5, 1, 1]);
  assert.ok(mid.cheeks[0].light < mid.cheeks[1].light);
});

test('steep far cheek stays aligned with the face instead of pointing up to the ear', () => {
  const rows = WhiskerGeometry.buildSymmetricFanPairs([10, 100], [26, 75], [0, -1], 1);
  const [a, b] = rows[1];
  assert.ok(b[0] > a[0]);
  assert.ok(Math.abs(b[1] - a[1]) < (b[0] - a[0]) * 0.25);
});
