import test from 'node:test';
import assert from 'node:assert/strict';
import { VideoMediaTarget } from '../src/content/VideoMediaTarget.js';
import { SyncedVideoBuffer } from '../src/content/SyncedVideoBuffer.js';
import { EyeVisibility } from '../src/content/EyeVisibility.js';

test('a latency spike never stops or reverses the buffered playhead', () => {
  const target = Object.create(VideoMediaTarget.prototype);
  target.displayDelay = 0;
  let previous = 0;
  for (let now = 16; now <= 7000; now += 16) {
    const playhead = now - target.advanceDelay(now, now < 1000 ? 100 : 1000);
    assert.ok(playhead > previous);
    previous = playhead;
  }
  assert.ok(Math.abs(target.displayDelay - 1000) < 3);
});

test('expired frames uncover live playback and gaps do not inherit distant masks', () => {
  const buffer = new SyncedVideoBuffer();
  buffer.frames = [{ capturedAt: 100 }];
  buffer.canvas = { style: {} };
  buffer.isVisibleOnScreen = true;
  assert.equal(buffer.pickFrameForTime(99), null);
  assert.equal(buffer.renderDelayedFrame(650, 300), false);
  assert.equal(buffer.canvas.style.display, 'none');
  buffer.attachAnalysisResult(100, [{}]);
  buffer.attachAnalysisResult(900, [{}]);
  assert.deepEqual(buffer.getMasksForTimestamp(500).masks, []);
  assert.deepEqual(buffer.getMasksForTimestamp(1100).masks, []);
});

test('stalled copies can be replaced and late bitmaps are closed after a seek', async (t) => {
  const buffer = new SyncedVideoBuffer({ videoWidth: 640, videoHeight: 480 });
  const pending = [];
  const original = globalThis.createImageBitmap;
  t.after(() => {
    if (original) globalThis.createImageBitmap = original;
    else delete globalThis.createImageBitmap;
  });
  globalThis.createImageBitmap = () => new Promise(resolve => pending.push(resolve));
  const first = buffer.pushCurrentFrame(10);
  const retry = buffer.pushCurrentFrame(550);
  buffer.flush();
  const fresh = buffer.pushCurrentFrame(600);
  let closed = 0;
  for (const resolve of pending.reverse()) resolve({ close: () => closed++ });
  await Promise.all([first, retry, fresh]);
  assert.equal(closed, 2);
  assert.deepEqual(buffer.frames.map(f => f.capturedAt), [600]);
});

test('occlusion is checked independently for each eye and clears immediately', () => {
  const pixels = new Uint8ClampedArray(18 * 5 * 4).fill(255);
  const pupil = x => pixels.fill(30, (36 + x) * 4, (36 + x) * 4 + 3);
  pupil(13);
  assert.equal(EyeVisibility.hasEyeContrast(pixels, 18, 0), false);
  assert.equal(EyeVisibility.hasEyeContrast(pixels, 18, 9), true);
  pupil(4);
  assert.equal(EyeVisibility.hasEyeContrast(pixels, 18, 0), true);

  const skinHandPixels = new Uint8ClampedArray(9 * 5 * 4).fill(255);
  for (let p = 0; p < 45; p++) skinHandPixels.fill(180, p * 4, p * 4 + 3);
  skinHandPixels.fill(195, 22 * 4, 22 * 4 + 3);
  assert.equal(EyeVisibility.hasEyeContrast(skinHandPixels, 9, 0), false);
});

test('blocked audio and a skipped render do not disable video delay', t => {
  let tick;
  globalThis.requestAnimationFrame = fn => { tick = fn; return 1; };
  globalThis.document = {};
  t.after(() => {
    delete globalThis.requestAnimationFrame;
    delete globalThis.document;
  });
  const target = Object.create(VideoMediaTarget.prototype);
  const settings = { videoBufferSync: true, videoBufferDelayMs: 300 };
  let delay;
  Object.assign(target, {
    isLoopRunning: true, displayDelay: 0, avgInferenceMs: 80, masks: [],
    callbacks: { getSettings: () => settings, onMasksUpdated() {} },
    element: { matches: () => false },
    audioDelay: { isReadyForVideoDelay: () => false, syncDelay: () => false, bypass() {} },
    videoBuffer: {
      renderDelayedFrame(now, ms) { delay = ms; return now !== 1800; },
      hideCanvas() {},
    },
  });
  target.scheduleDisplayTick();
  for (let now = 20; now <= 2000; now += 20) tick(now);
  assert.equal(delay, 300);
  assert.equal(target.isBufferRenderingActive, true);
});

test('startup uses one fixed audio delay and ignores inference jitter', async () => {
  const { SyncedAudioDelay } = await import('../src/content/SyncedAudioDelay.js');
  const target = Object.create(VideoMediaTarget.prototype);
  target.lastDisplayAt = 0;
  target.displayDelay = 0;
  const audio = new SyncedAudioDelay({});
  const connected = [];
  audio.isAttached = true;
  audio.audioContext = {
    currentTime: 0,
    createDelay: () => ({ delayTime: {}, connect() {}, disconnect() {} }),
  };
  audio.output = { gain: { cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} } };
  audio.sourceNode = { disconnect() {}, connect(node) { connected.push(node.delayTime.value); } };
  for (let now = 16; now <= 2000; now += 16) {
    target.avgInferenceMs = now % 500;
    const delay = target.getEffectiveDelayMs({ videoBufferDelayMs: 300 });
    assert.equal(target.advanceDelay(now, delay), 300);
    audio.applyDelay(delay);
  }
  assert.deepEqual(connected, [0.3]);
  audio.bypass();
  assert.deepEqual(connected, [0.3, 0]);
});

test('a dark pupil shifts the iris within the original eyelid, a shadow edge does not', () => {
  const mask = { cx: 0.5, cy: 0.5, rx: 0.03, ry: 0.06, rotationRad: 0, eyelidPolygon: [[0.45,0.5]] };
  const pixels = new Uint8ClampedArray(9 * 5 * 4).fill(255);
  for (let p = 0; p < 45; p++) {
    if (p % 9 >= 3 && p % 9 <= 7) pixels.fill(30, p * 4, p * 4 + 3);
  }
  const aligned = EyeVisibility.alignPupil(mask, pixels, 9, 0, 300, 150);
  assert.ok(aligned.cx > mask.cx && aligned.cx < mask.cx + mask.rx * 0.5);
  assert.equal(aligned.eyelidPolygon, mask.eyelidPolygon);
  for (let p = 8; p < 45; p += 9) pixels.fill(30, p * 4, p * 4 + 3);
  assert.equal(EyeVisibility.alignPupil(mask, pixels, 9, 0, 300, 150), mask);
});

test('EyeVisibility filter drops occluded masks while preserving unshifted landmark centers', () => {
  const vis = new EyeVisibility();
  vis.sampleEyePatches = () => {
    const pixels = new Uint8ClampedArray(18 * 5 * 4).fill(255);
    for (let y = 1; y <= 3; y++) {
      for (let x = 3; x <= 5; x++) pixels.fill(25, (y * 18 + x) * 4, (y * 18 + x) * 4 + 3);
    }
    return { pixels, stride: 18 };
  };
  const keptMask = { cx: 0.3, cy: 0.5, rx: 0.03, ry: 0.05, rotationRad: 0 };
  const occludedMask = { cx: 0.7, cy: 0.5, rx: 0.03, ry: 0.05, rotationRad: 0 };
  const result = vis.filter({}, [keptMask, occludedMask], 400, 200);
  assert.deepEqual(result, [keptMask]);
});
