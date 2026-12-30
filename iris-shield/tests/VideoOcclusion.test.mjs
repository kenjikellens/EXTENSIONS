import test from 'node:test';
import assert from 'node:assert/strict';
import { EyeVisibility } from '../src/content/EyeVisibility.js';
import { IrisMotionPredictor } from '../src/content/IrisMotionPredictor.js';
import { HandOcclusion } from '../src/content/HandOcclusion.js';
import { SyncedVideoBuffer } from '../src/content/SyncedVideoBuffer.js';
import { OverlayCanvasHost } from '../src/content/OverlayCanvasHost.js';
import { IrisMaskGeometry } from '../src/shared/IrisMaskGeometry.js';
import { WhiskerGeometry } from '../src/shared/WhiskerGeometry.js';
import { MediaPipeFaceConverter } from '../src/offscreen/MediaPipeFaceConverter.js';

function finger(x) {
  const hand = [[x, 0.87]];
  for (const dx of [-0.08, 0, 0.05, 0.10, 0.15]) {
    const tip = dx === 0 ? 0.3 : 0.66;
    for (let j = 0; j < 4; j++) hand.push([x + dx, 0.72 + (tip - 0.72) * j / 3]);
  }
  return hand;
}

test('finger crosses one eye between hand samples, then releases it on clear and seek', () => {
  const buffer = new SyncedVideoBuffer({ videoWidth: 1920, videoHeight: 1080 });
  const eye = cx => ({ cx, cy: 0.4, rx: 0.016, ry: 0.027 });
  const eyes = [eye(0.35), eye(0.55)];
  buffer.attachHands({ capturedAt: 100, hands: [finger(0.29)] });
  buffer.attachHands({ capturedAt: 180, hands: [finger(0.41)] });
  assert.deepEqual(buffer.handsAt(140).filterEyes(eyes), [eyes[1]]);
  assert.ok(buffer.handsAt(140).covers(0.43, 0.75));
  assert.equal(buffer.handsAt(400), null);
  buffer.attachHands({ capturedAt: 230, hands: [] });
  assert.equal(buffer.handsAt(230), null);
  buffer.flush();
  assert.equal(buffer.handsAt(140), null);
});

test('hand trims the affected whisker at a finger without extending an earlier hair cutoff', () => {
  const hand = new HandOcclusion([finger(0.4)], 1000, 1000);
  const stroke = { start: [0.2,0.5], control: [0.4,0.48], end: [0.6,0.5], widthNorm: 0.002, visibleReach: 1 };
  const shorter = hand.trim(stroke);
  assert.ok(shorter.visibleReach > 0.3 && shorter.visibleReach < 0.5);
  assert.equal(stroke.visibleReach, 1);
  assert.equal(hand.trim({ ...stroke, visibleReach: 0.18 }).visibleReach, 0.18);
});

test('displayed eye patch corrects a stale translation and rejects a flat foreground', () => {
  const vis = new EyeVisibility();
  const reference = Array.from({ length: 45 }, (_, i) =>
    (i % 9 - 4) ** 2 + (Math.floor(i / 9) - 2) ** 2 < 5 ? 26 : 172);
  const mask = new IrisMaskGeometry({ cx: 0.5, cy: 0.5, rx: 0.028, ry: 0.056,
    eyePatch: reference, eyelidPolygon: [[0.45,0.49]] });
  const pixels = new Uint8ClampedArray(15 * 11 * 4).fill(255);
  vis.sampleEyePatches = () => ({ pixels, stride: 15 });
  for (let i = 0; i < reference.length; i++) {
    const pos = (5 + i % 9 + (2 + Math.floor(i / 9)) * 15) * 4;
    pixels.fill(reference[i], pos, pos + 3);
  }
  const [corrected] = vis.filter({}, [mask], 1000, 500);
  assert.ok(Math.abs(corrected.cx - 0.52) < 0.003);
  assert.ok(Math.abs(corrected.cy - 0.48) < 0.005);
  assert.ok(Math.abs(corrected.eyelidPolygon[0][0] - 0.47) < 0.003);
  pixels.fill(255);
  assert.deepEqual(vis.filter({}, [mask], 1000, 500), []);
  assert.equal(mask.cx, 0.5);
});

test('screen roll agrees with the eye axis and directed lenses cross 90 degrees without flipping', () => {
  const pose = MediaPipeFaceConverter.extractEulerAngles([0.866, -0.5, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  assert.ok(Math.abs(pose.roll - Math.PI / 6) < 0.001);
  assert.ok(Math.abs(IrisMaskGeometry.lerpAngleRad(1.55, 1.65, 0.5) - 1.6) < 1e-6);
  assert.ok(Math.abs(IrisMaskGeometry.lerpAngleRad(3.1, -3.1, 0.5) - Math.PI) < 1e-6);
});

test('eye rotation on a widescreen video preserves pixel radius and stops on reset', () => {
  const predictor = new IrisMotionPredictor({videoWidth: 1920, videoHeight: 1080});
  for (const t of [50,100]) {
    predictor.updateSample([new IrisMaskGeometry({cx: 0.5, cy: 0.5, rx: 0.02, ry: 0.03,
      rotationRad: (t-50)/500, eyelidPolygon: [[0.55,0.5]]})], t);
  }
  const [eye] = predictor.getPredictedMasks(150);
  const [[x,y]] = eye.eyelidPolygon;
  assert.ok(eye.rotationRad > 0.1 && y > 0.5);
  assert.ok(Math.abs(Math.hypot((x-0.5)*1920, (y-0.5)*1080) - 96) < 1e-6);
  predictor.resetMotion();
  assert.equal(predictor.getPredictedMasks(151)[0].rotationRad, 0.1);
});

test('paint covers most of the cheek by default and follows opposing cheek rotations', () => {
  const face = WhiskerGeometry.fromFaceResult({box:[200,200,600,600]}, 1000, 1000);
  const stroke = face.cheeks[1].strokes[1];
  assert.ok(Math.hypot(stroke.end[0]-stroke.start[0], stroke.end[1]-stroke.start[1]) > 0.145);
  assert.ok(stroke.widthNorm > 0.005);
  const shifted = WhiskerGeometry.fromPlainObject(structuredClone(face.toPlainObject()));
  for (const cheek of shifted.cheeks) {
    for (const s of cheek.strokes) s.end[1] += 0.015;
  }
  const predictor = new IrisMotionPredictor();
  predictor.updateWhiskerSample([face], 100);
  predictor.updateWhiskerSample([shifted], 150);
  const [future] = predictor.getPredictedWhiskers(185);
  for (let i=0;i<2;i++) assert.ok(future.cheeks[i].strokes[1].end[1] > shifted.cheeks[i].strokes[1].end[1]);
});

test('paint on the current refresh only once, without an extra animation frame', () => {
  const host = new OverlayCanvasHost();
  const paints = [];
  host.canvas = {};
  host.render = t => paints.push(t);
  host.paintVideoFrame(100);
  host.paintVideoFrame(100);
  host.paintVideoFrame(116);
  assert.deepEqual(paints, [100,116]);
});

test('a late hand result prevents bridging a fully obscured face', () => {
  const b = new SyncedVideoBuffer();
  const mask = new IrisMaskGeometry({ cx: 0.4, cy: 0.4, rx: 0.02, ry: 0.02 });
  b.attachAnalysisResult(100, [mask]);
  b.attachAnalysisResult(150, []);
  b.attachAnalysisResult(200, [mask]);
  assert.equal(b.getMasksForTimestamp(150).masks.length, 1);
  b.attachHands({capturedAt: 150, hands: [finger(0.4)]});
  assert.equal(b.getMasksForTimestamp(150).masks.length, 0);
});

test('hand inference skips busy frames, observes a disappearing face and waits only on pause', async () => {
  const { HandSampler } = await import('../src/offscreen/HandSampler.js');
  const sampler = new HandSampler();
  const starts = [];
  let release;
  sampler.run = async (_, id, capturedAt, lastFaceAt) => {
    starts.push(capturedAt);
    if (capturedAt === 100) await new Promise(resolve => { release = resolve; });
    sampler.latest.set(id, {capturedAt, lastFaceAt, hands: []});
  };
  assert.equal(await sampler.sample({}, 'v', 100, false, true), null);
  await sampler.sample({}, 'v', 160, false, true);
  release();
  await sampler.busy;
  await sampler.sample({}, 'v', 200, false, false);
  await sampler.busy;
  await sampler.sample({}, 'v', 380, false, false);
  const paused = await sampler.sample({}, 'v', 400, true, true);
  assert.equal(paused.capturedAt, 400);
  assert.deepEqual(starts, [100, 200, 400]);
});
