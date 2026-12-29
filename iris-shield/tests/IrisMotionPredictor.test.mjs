import test from 'node:test';
import assert from 'node:assert/strict';
import { IrisMaskGeometry } from '../src/shared/IrisMaskGeometry.js';
import { IrisMotionPredictor } from '../src/content/IrisMotionPredictor.js';

test('IrisMotionPredictor extrapolates iris position smoothly and resets on pause', () => {
  const predictor = new IrisMotionPredictor();
  predictor.updateSample([new IrisMaskGeometry({ cx: 0.40, cy: 0.50, rx: 0.02, ry: 0.02 })], 100);
  predictor.updateSample([new IrisMaskGeometry({ cx: 0.42, cy: 0.50, rx: 0.02, ry: 0.02 })], 200);

  const predicted = predictor.getPredictedMasks(300, true);
  assert.ok(predicted[0].cx > 0.42 && predicted[0].cx <= 0.44);

  predictor.resetMotion();
  const paused = predictor.getPredictedMasks(300, true);
  assert.equal(paused[0].cx, 0.42);
});
