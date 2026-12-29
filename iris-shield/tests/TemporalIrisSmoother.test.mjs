import test from 'node:test';
import assert from 'node:assert/strict';
import { IrisMaskGeometry } from '../src/shared/IrisMaskGeometry.js';
import { TemporalIrisSmoother } from '../src/content/TemporalIrisSmoother.js';

test('TemporalIrisSmoother blends coordinates smoothly and holds briefly across missed frames', () => {
  const smoother = new TemporalIrisSmoother();
  const frame1 = [new IrisMaskGeometry({ cx: 0.40, cy: 0.50, rx: 0.02, ry: 0.02 })];
  const frame2 = [new IrisMaskGeometry({ cx: 0.42, cy: 0.50, rx: 0.02, ry: 0.02 })];

  smoother.update(frame1, 100);
  const smoothed = smoother.update(frame2, 140);
  assert.ok(smoothed[0].cx > 0.40 && smoothed[0].cx < 0.42);

  const held = smoother.update([], 200);
  assert.equal(held.length, 1);

  const expired = smoother.update([], 500);
  assert.equal(expired.length, 0);
});
