import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ExtensionSettings } from '../src/shared/ExtensionSettings.js';
import { WhiskerGeometry } from '../src/shared/WhiskerGeometry.js';
import { IrisMaskGeometry } from '../src/shared/IrisMaskGeometry.js';

test('placement survives storage and invalidates cached photo analysis', async () => {
  const defaults = new ExtensionSettings();
  const custom = new ExtensionSettings({ whiskerAngle: 75, whiskerOffsetX: -45, whiskerOffsetY: 23.8 });
  let saved;
  await custom.saveToStorage({ set: (obj) => { saved = obj; } });
  const result = await ExtensionSettings.loadFromStorage({ get: () => saved });
  assert.equal(result.whiskerAngle, 45);
  assert.equal(result.whiskerOffsetX, -30);
  assert.equal(result.whiskerOffsetY, 24);
  for (const key of ['whiskerAngle', 'whiskerOffsetX', 'whiskerOffsetY']) {
    assert.equal(defaults[key], 0);
    assert.notEqual(new ExtensionSettings({ [key]: 1 }).getAnalysisFingerprint(), defaults.getAnalysisFingerprint());
  }
});

test('mirrored whisker placement and tip angles are measured in pixels on widescreen video', () => {
  const face = { box: [400, 40, 480, 600] };
  const rect = { x: 0, y: 0, width: 1280, height: 720 };
  const draw = (options) => WhiskerGeometry.fromFaceResult(face, rect.width, rect.height, options)
    .toRenderStrokesPixels(rect).map((cheek) => cheek.strokes[1]);
  const before = draw();
  const after = draw({ whiskerOffsetX: 10, whiskerOffsetY: 15, whiskerAngle: 23 });
  const angle = ({ start, end }) => Math.atan2(start[1] - end[1], Math.abs(end[0] - start[0]));
  for (const [i, sign] of [[0, -1], [1, 1]]) {
    assert.ok((after[i].start[0] - before[i].start[0]) * sign > 0);
    assert.ok(after[i].start[1] < before[i].start[1]);
    assert.ok(Math.abs((angle(after[i]) - angle(before[i])) * 180 / Math.PI - 23) < 1e-8);
  }
  assert.ok(Math.abs(after[0].start[0] + after[1].start[0] - rect.width) < 1e-8);
});

test('both local portraits have usable eyes and cheeks, with offsets following head roll', async () => {
  const portraits = JSON.parse(await readFile(new URL('../src/options/preview-faces.json', import.meta.url)));
  assert.equal(portraits.length, 2);
  for (const data of portraits) {
    const face = { ...data, mesh: Object.assign(Array(478), data.mesh) };
    assert.equal(IrisMaskGeometry.fromFaceResult(face, 887, 887).length, 2);
    const rolled = { ...face, mesh: face.mesh.map(([x, y]) => [887 - y, x]) };
    const options = { whiskerOffsetX: 8, whiskerOffsetY: 15, whiskerAngle: -12 };
    const normal = WhiskerGeometry.fromFaceResult(face, 887, 887, options);
    const rotated = WhiskerGeometry.fromFaceResult(rolled, 887, 887, options);
    assert.ok(normal.cheeks.length);
    normal.cheeks.forEach((cheek, index) => {
      const other = rotated.cheeks[index];
      assert.ok(Math.abs(other.centerX - (1 - cheek.centerY)) < 1e-8);
      assert.ok(Math.abs(other.centerY - cheek.centerX) < 1e-8);
    });
  }
});
