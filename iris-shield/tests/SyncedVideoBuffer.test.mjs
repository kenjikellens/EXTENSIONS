import test from 'node:test';
import assert from 'node:assert/strict';
import { IrisMaskGeometry } from '../src/shared/IrisMaskGeometry.js';
import { SyncedVideoBuffer } from '../src/content/SyncedVideoBuffer.js';

test('SyncedVideoBuffer interpolates iris masks cleanly across every intermediate frame', () => {
  const buffer = new SyncedVideoBuffer(null);

  buffer.attachAnalysisResult(100, [
    new IrisMaskGeometry({
      cx: 0.20,
      cy: 0.40,
      rx: 0.02,
      ry: 0.03,
      eyelidPolygon: [[0.18, 0.39], [0.20, 0.38], [0.22, 0.39]],
    }),
  ]);

  buffer.attachAnalysisResult(200, [
    new IrisMaskGeometry({
      cx: 0.30,
      cy: 0.50,
      rx: 0.02,
      ry: 0.03,
      eyelidPolygon: [[0.28, 0.49], [0.30, 0.48], [0.32, 0.49]],
    }),
  ]);

  const mid = buffer.getMasksForTimestamp(150);
  assert.equal(mid.masks.length, 1);
  assert.ok(Math.abs(mid.masks[0].cx - 0.25) < 1e-6);
  assert.ok(Math.abs(mid.masks[0].cy - 0.45) < 1e-6);

  const carried = buffer.getMasksForTimestamp(250);
  assert.equal(carried.masks.length, 1);
  assert.equal(carried.masks[0].cx, 0.30);

  const bridgedBuf = new SyncedVideoBuffer(null);
  bridgedBuf.attachAnalysisResult(100, [new IrisMaskGeometry({ cx: 0.2, cy: 0.4, rx: 0.02, ry: 0.02, ambientLight: 0.3 })]);
  bridgedBuf.attachAnalysisResult(160, []);
  bridgedBuf.attachAnalysisResult(220, [new IrisMaskGeometry({ cx: 0.4, cy: 0.4, rx: 0.02, ry: 0.02, ambientLight: 0.7 })]);
  const gapSample = bridgedBuf.getMasksForTimestamp(160);
  assert.equal(gapSample.masks.length, 1);
  assert.ok(Math.abs(gapSample.masks[0].cx - 0.3) < 1e-6);
  assert.ok(Math.abs(gapSample.masks[0].ambientLight - 0.5) < 1e-6);
});

test('the remaining eye stays in place when the first eye disappears', () => {
  const buffer = new SyncedVideoBuffer();
  const left = new IrisMaskGeometry({ cx: 0.42, cy: 0.4, rx: 0.01, ry: 0.02 });
  const right = new IrisMaskGeometry({ cx: 0.53, cy: 0.4, rx: 0.01, ry: 0.02 });
  const remaining = buffer.interpolateMasks([left, right], [right], 0.75);
  assert.deepEqual(remaining.map(mask => mask.cx), [right.cx]);
});
