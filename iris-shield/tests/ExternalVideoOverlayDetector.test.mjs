import test from 'node:test';
import assert from 'node:assert/strict';
import { ExternalVideoOverlayDetector } from '../src/content/ExternalVideoOverlayDetector.js';

function createMockCanvas({ attrs = {}, display = 'block', rect = { left: 0, top: 0, right: 640, bottom: 360, width: 640, height: 360 } } = {}) {
  return {
    tagName: 'CANVAS',
    style: { display },
    dataset: {},
    hasAttribute: (name) => Object.hasOwn(attrs, name),
    getBoundingClientRect: () => rect,
  };
}

test('ExternalVideoOverlayDetector finds active SmoothFrames canvas and ignores hidden or own canvases', () => {
  const ownCanvas = createMockCanvas({ attrs: { 'data-iris-shield-video': '' }, display: 'block' });
  const hiddenSf = createMockCanvas({ attrs: { 'data-smoothframes': '' }, display: 'none' });
  const activeSf = createMockCanvas({ attrs: { 'data-smoothframes': '' }, display: 'block' });

  const parentNode = { children: [ownCanvas, hiddenSf, activeSf] };
  const video = {
    parentNode,
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 640, bottom: 360, width: 640, height: 360 }),
  };

  const detected = ExternalVideoOverlayDetector.detect(video);
  assert.ok(detected);
  assert.equal(detected.element, activeSf);
  assert.equal(detected.isSmoothFrames, true);

  activeSf.style.display = 'none';
  assert.equal(ExternalVideoOverlayDetector.detect(video), null);

  assert.equal(ExternalVideoOverlayDetector.isTransparentBackground('rgba(0, 0, 0, 0)'), true);
  assert.equal(ExternalVideoOverlayDetector.isTransparentBackground('transparent'), true);
  assert.equal(ExternalVideoOverlayDetector.isTransparentBackground('rgb(0, 0, 0)'), false);
});

test('ExternalVideoOverlayDetector estimates SmoothFrames lookahead delay across framerates', () => {
  const sfOverlay = { isSmoothFrames: true, element: { dataset: {} } };
  assert.ok(Math.abs(ExternalVideoOverlayDetector.estimateDelayMs(sfOverlay, 33.33) - 61.6605) < 0.01);
  assert.ok(Math.abs(ExternalVideoOverlayDetector.estimateDelayMs(sfOverlay, 41.67) - 77.0895) < 0.01);
  assert.equal(ExternalVideoOverlayDetector.estimateDelayMs(sfOverlay, 10), 25);
  assert.equal(ExternalVideoOverlayDetector.estimateDelayMs(sfOverlay, 100), 130);

  const genericOverlay = { isSmoothFrames: false, element: { dataset: {} } };
  assert.equal(ExternalVideoOverlayDetector.estimateDelayMs(genericOverlay, 33.33), 0);
});
