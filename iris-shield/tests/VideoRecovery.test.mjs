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
  assert.equal(buffer.renderDelayedFrame(1050, 300), false);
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

test('toggling audio delay reuses cached MediaElementSource without closing AudioContext', async (t) => {
  const { SyncedAudioDelay } = await import('../src/content/SyncedAudioDelay.js');
  let createSourceCalls = 0;
  let closedCalls = 0;
  let lastGainValue = -1;
  const mockVideo = { src: 'https://example.com/video.mp4' };
  const mockLocation = globalThis.window;
  globalThis.window = { location: { href: 'https://example.com/watch', origin: 'https://example.com' } };
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  globalThis.AudioContext = class {
    constructor() {
      this.state = 'running';
      this.currentTime = 0;
      this.destination = {};
    }
    addEventListener() {}
    async resume() {}
    createGain() {
      return {
        connect() {},
        disconnect() {},
        gain: {
          cancelScheduledValues() {},
          setValueAtTime(v) { lastGainValue = v; },
          linearRampToValueAtTime() {},
        },
      };
    }
    createMediaElementSource() {
      createSourceCalls += 1;
      return { connect() {}, disconnect() {} };
    }
    createDelay() {
      return { delayTime: { value: 0 }, connect() {}, disconnect() {} };
    }
    close() {
      closedCalls += 1;
      this.state = 'closed';
    }
  };
  t.after(() => {
    delete globalThis.AudioContext;
    delete globalThis.document;
    if (mockLocation) globalThis.window = mockLocation;
    else delete globalThis.window;
  });

  const first = new SyncedAudioDelay(mockVideo);
  assert.equal(await first.syncDelay(300), true);
  first.dispose();
  assert.equal(closedCalls, 0);
  assert.equal(lastGainValue, 1);

  const second = new SyncedAudioDelay(mockVideo);
  assert.equal(await second.syncDelay(300), true);
  assert.equal(createSourceCalls, 1);
  assert.equal(closedCalls, 0);
});

test('flushFramesOnly retains analyzedHistory so SmoothFrames overlay lookup stays synced', async () => {
  const { IrisMaskGeometry } = await import('../src/shared/IrisMaskGeometry.js');
  const closedHandles = [];
  const buffer = new SyncedVideoBuffer();
  buffer.frames = [{ capturedAt: 100, handle: { close: () => closedHandles.push(100) } }];
  buffer.canvas = { style: { display: 'block' } };
  buffer.isVisibleOnScreen = true;
  buffer.attachAnalysisResult(100, [new IrisMaskGeometry({ cx: 0.4, cy: 0.5, rx: 0.02, ry: 0.03 })]);

  buffer.flushFramesOnly();
  assert.deepEqual(closedHandles, [100]);
  assert.equal(buffer.frames.length, 0);
  assert.equal(buffer.canvas.style.display, 'none');
  assert.equal(buffer.getMasksForTimestamp(140).masks.length, 1);
});

test('AnalysisPriorityQueue runs queued video frames before image batches and coalesces per mediaId', async () => {
  const { AnalysisPriorityQueue } = await import('../src/offscreen/AnalysisPriorityQueue.js');
  const processed = [];
  let releaseFirst;
  const queue = new AnalysisPriorityQueue(async ({ dataUrl, mediaId }) => {
    processed.push(`${mediaId || 'img'}:${dataUrl}`);
    if (processed.length === 1) {
      await new Promise((resolve) => { releaseFirst = resolve; });
    }
    return { masks: [], femaleFaceCount: 0, debugFaces: [] };
  });

  const responses = [];
  queue.enqueue({ dataUrl: 'thumb-1' }, (res) => responses.push({ name: 'thumb-1', ...res }));
  queue.enqueue({ dataUrl: 'thumb-2' }, (res) => responses.push({ name: 'thumb-2', ...res }));
  queue.enqueue({ dataUrl: 'vid-old', mediaId: 'v1' }, (res) => responses.push({ name: 'vid-old', ...res }));
  queue.enqueue({ dataUrl: 'vid-new', mediaId: 'v1' }, (res) => responses.push({ name: 'vid-new', ...res }));

  await new Promise((r) => setTimeout(r, 10));
  releaseFirst();
  await new Promise((r) => setTimeout(r, 30));

  assert.deepEqual(processed, ['img:thumb-1', 'v1:vid-new', 'img:thumb-2']);
  const supersededEntry = responses.find((r) => r.name === 'vid-old');
  assert.equal(supersededEntry?.superseded, true);
});

test('repeat refreshes reuse a frame until analysis changes and release consumed frames', () => {
  const b = new SyncedVideoBuffer();
  let draws = 0, closed = 0;
  b.canvas = { style: {} };
  b.context = { drawImage() { draws++; } };
  b.drawMasksOnFrame = () => {};
  b.frames = [100, 140].map(capturedAt => ({
    capturedAt, width: 640, height: 360, handle: { close() { closed++; } },
  }));
  for (const now of [400, 408, 416]) assert.equal(b.renderDelayedFrame(now, 300), true);
  assert.equal(draws, 1);
  b.attachAnalysisResult(100, []);
  b.renderDelayedFrame(425, 300);
  assert.equal(draws, 2);
  b.renderDelayedFrame(440, 300);
  assert.equal(closed, 1);
  assert.equal(b.renderDelayedFrame(630, 300), false);
  assert.equal(b.isVisibleOnScreen, false);
});

test('waiting and error uncover video, playing restarts and a new source clears protection', t => {
  globalThis.document = { createElement: () => ({ getContext: () => ({}) }), removeEventListener() {} };
  t.after(() => { delete globalThis.document; });
  const video = new EventTarget();
  const target = new VideoMediaTarget(video, { onMasksUpdated() {}, getSettings: () => ({}) });
  target.scheduleNextTick = target.scheduleDisplayTick = () => {};
  target.start();
  target.setVisible(true);
  for (const type of ['waiting', 'error']) {
    target.videoBuffer.canvas = { style: {}, remove() {} };
    target.videoBuffer.isVisibleOnScreen = true;
    video.dispatchEvent(new Event(type));
    assert.equal(target.videoBuffer.isVisibleOnScreen, false);
    assert.equal(target.isLoopRunning, false);
    video.dispatchEvent(new Event('playing'));
    assert.equal(target.isLoopRunning, true);
  }
  target.markProtectedStream();
  video.dispatchEvent(new Event('playing'));
  assert.equal(target.isLoopRunning, false);
  video.dispatchEvent(new Event('loadstart'));
  video.dispatchEvent(new Event('playing'));
  assert.equal(target.isLoopRunning, true);
  target.dispose();
});

test('a missing analysis response releases the next video sample', async t => {
  const original = VideoMediaTarget.ANALYSIS_TIMEOUT_MS;
  t.after(() => { VideoMediaTarget.ANALYSIS_TIMEOUT_MS = original; });
  VideoMediaTarget.ANALYSIS_TIMEOUT_MS = 10;
  let calls = 0;
  const target = Object.assign(Object.create(VideoMediaTarget.prototype), {
    isVisible: true, element: { readyState: 4 }, lastInferenceAt: -Infinity,
    hasAnalyzableSize: () => true, captureElementAsDataUrl: () => 'sample',
    callbacks: {
      getSettings: () => ({}),
      analyzeFrame: () => ++calls === 1 ? new Promise(() => {}) : { superseded: true },
    },
  });
  await target.sampleCurrentFrameIfDue();
  await target.sampleCurrentFrameIfDue(performance.now() + 1000);
  assert.equal(calls, 2);
  assert.equal(target.isAnalyzing, false);
});
