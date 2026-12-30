import test from 'node:test';
import assert from 'node:assert/strict';
import { VideoMediaTarget } from '../src/content/VideoMediaTarget.js';
import { SyncedVideoBuffer } from '../src/content/SyncedVideoBuffer.js';
import { IrisMotionPredictor } from '../src/content/IrisMotionPredictor.js';
import { IrisMaskGeometry } from '../src/shared/IrisMaskGeometry.js';
import { WhiskerGeometry } from '../src/shared/WhiskerGeometry.js';

function eye(cx, side = 'left') {
  return new IrisMaskGeometry({ cx, cy: 0.4, rx: 0.025, ry: 0.035, side });
}

test('24, 30 and 60 fps keep their cadence despite late callbacks on a 60 Hz display', () => {
  for (const fps of [24, 30, 60]) {
    const target = Object.assign(Object.create(VideoMediaTarget.prototype), {
      element: { playbackRate: 1 }, lastMediaTime: -1, sourceFrameDurationMs: 33.33,
    });
    const buffer = new SyncedVideoBuffer();
    const seen = new Set();
    for (let i = 0; i < fps * 5; i++) {
      const expected = 1000 + Math.round(i * 60 / fps) * 1000 / 60;
      const capturedAt = target.updateSourceFrameCadence({
        mediaTime: i / fps, expectedDisplayTime: expected, presentedFrames: i + 1,
      }, expected + (i % 3) * 5);
      assert.ok(Math.abs(capturedAt - (1000 + i * 1000 / fps)) < 6);
      buffer.frames.push({ capturedAt, i });
    }
    for (let i = 0; i < 300; i++) seen.add(buffer.pickFrameForTime(1000 + i * 1000 / 60).i);
    assert.equal(seen.size, fps * 5);
    target.element.playbackRate = 2;
    assert.equal(target.updateSourceFrameCadence({ mediaTime: 5, expectedDisplayTime: 6010 }), 6010);
    assert.equal(target.updateSourceFrameCadence({ mediaTime: 65, expectedDisplayTime: 6100 }), 6100);
  }
});

test('unevenly spaced detections keep constant motion on time and damp small jitter', () => {
  const b = new SyncedVideoBuffer();
  const face = x => WhiskerGeometry.fromFaceResult({ box: [x, 200, 300, 300] }, 1000, 1000);
  for (const time of [100, 140, 220, 260, 340]) {
    const noise = time === 260 ? 1 : 0;
    const x = 200 + time / 4 + noise;
    b.attachAnalysisResult(time, [eye(x / 1000)], [], [face(x)]);
  }
  const exact = b.getMasksForTimestamp(140);
  assert.ok(Math.abs(exact.masks[0].cx - 0.235) < 1e-8);
  assert.ok(Math.abs(exact.whiskers[0].getCentroid()[0] - 0.385) < 1e-8);
  const jitter = b.getMasksForTimestamp(260);
  assert.ok(Math.abs(jitter.masks[0].cx - 0.265) < 0.0006);
  assert.ok(Math.abs(jitter.whiskers[0].getCentroid()[0] - 0.415) < 0.0006);
});

test('blinks stay closed and opposite eyes cannot swap on a quick pan', () => {
  const b = new SyncedVideoBuffer();
  b.attachAnalysisResult(100, [eye(0.35)]);
  b.attachAnalysisResult(150, [], [], [], true);
  b.attachAnalysisResult(200, [eye(0.36)]);
  assert.deepEqual(b.getMasksForTimestamp(150).masks, []);
  const moved = b.interpolateMasks([eye(0.4), eye(0.46, 'right')], [eye(0.45), eye(0.51, 'right')], 0.5);
  assert.equal(moved.length, 2);
  assert.ok(Math.abs(moved[0].cx - 0.425) < 1e-8);
  assert.equal(moved[1].side, 'right');
});

test('SmoothFrames gets one shared prediction for a short inference gap and expires stale results', () => {
  const b = new SyncedVideoBuffer();
  const predictor = new IrisMotionPredictor();
  for (const t of [100, 150]) {
    const masks = [eye(t / 10000 + 0.4)];
    const whiskers = [WhiskerGeometry.fromFaceResult({ box: [t, 100, 200, 200] }, 1000, 1000)];
    b.attachAnalysisResult(t, masks, [], whiskers);
    predictor.updateSample(masks, t);
    predictor.updateWhiskerSample(whiskers, t);
  }
  const target = Object.assign(Object.create(VideoMediaTarget.prototype), {
    videoBuffer: b, motionPredictor: predictor, callbacks: { getSettings: () => ({ motionCompensation: true }) },
    activeExternalOverlay: { isSmoothFrames: true, element: { dataset: { smoothframesDelay: 40 } } },
  });
  const result = target.externalSample(210);
  assert.equal(target.getRenderableMasks(210), result.masks);
  assert.equal(target.getRenderableWhiskers(210), result.whiskers);
  assert.ok(result.masks[0].cx > 0.415);
  assert.ok(result.whiskers[0].getCentroid()[0] > 0.25);
  assert.deepEqual(target.getRenderableMasks(500), []);
  assert.deepEqual(target.getRenderableWhiskers(500), []);
});

test('automatic video tracking reserves the GPU for playback and respects explicit overrides', async () => {
  const { MediaPipeLandmarkerEngine } = await import('../src/offscreen/MediaPipeLandmarkerEngine.js');
  const engine = new MediaPipeLandmarkerEngine('local/');
  const delegates = [];
  engine.createLandmarker = async (delegate, confidence, mode) => {
    delegates.push([delegate, mode]);
    if (mode === 'VIDEO' && delegate === 'CPU') throw new Error('CPU unavailable');
    return {};
  };
  await engine.initialize('auto', 0.25, 'VIDEO');
  await engine.initialize('auto', 0.25, 'IMAGE');
  await engine.initialize('webgl', 0.25, 'VIDEO');
  assert.deepEqual(delegates, [['CPU', 'VIDEO'], ['GPU', 'VIDEO'], ['GPU', 'IMAGE'], ['GPU', 'VIDEO']]);
});
