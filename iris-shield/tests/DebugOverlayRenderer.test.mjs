import test from 'node:test';
import assert from 'node:assert/strict';
import { DebugOverlayRenderer } from '../src/shared/DebugOverlayRenderer.js';

/**
 * Records bounding-box strokes and landmark dot draw counts per color for diagnostic overlay verification.
 */
function createMockDebugContext() {
  const dotsByColor = new Map();
  let rectStrokes = 0;

  return {
    dotsByColor,
    /** Returns total stroked face bounding boxes. */
    getRectStrokes: () => rectStrokes,
    fillStyle: '#000',
    strokeStyle: '#000',
    font: '',
    lineWidth: 1,
    save() {},
    restore() {},
    /** Tracks bounding box stroke calls. */
    strokeRect() {
      rectStrokes += 1;
    },
    fillRect() {},
    fillText() {},
    /** Returns approximate text width for label layout. */
    measureText: (txt) => ({ width: txt.length * 7 }),
    beginPath() {},
    arc() {},
    /** Counts circular dot fills grouped by active hex fill color. */
    fill() {
      dotsByColor.set(this.fillStyle, (dotsByColor.get(this.fillStyle) ?? 0) + 1);
    },
  };
}

test('DebugOverlayRenderer renders BlazeFace, FaceMesh, eyes, and irises selectively per toggle', () => {
  const sampleFace = [{
    box: [0.2, 0.2, 0.5, 0.5],
    gender: 'female',
    genderScore: 0.85,
    masked: true,
    features: [[0.3, 0.3], [0.4, 0.4], [0.5, 0.5]],
    eyes: [[0.35, 0.35], [0.45, 0.35]],
    irises: [[0.4, 0.35]],
  }];
  const rect = { x: 0, y: 0, width: 400, height: 300 };

  const pupilsOnly = createMockDebugContext();
  DebugOverlayRenderer.drawDebugFaces(pupilsOnly, sampleFace, rect, {
    showBoxes: false,
    showFaceMesh: false,
    showEyes: false,
    showIrises: true,
  });
  assert.equal(pupilsOnly.getRectStrokes(), 0);
  assert.equal(pupilsOnly.dotsByColor.get('#f43f5e'), 1);
  assert.equal(pupilsOnly.dotsByColor.get('#fde047'), undefined);
  assert.equal(pupilsOnly.dotsByColor.get('#38bdf8'), undefined);

  const faceOnly = createMockDebugContext();
  DebugOverlayRenderer.drawDebugFaces(faceOnly, sampleFace, rect, {
    showBoxes: true,
    showFaceMesh: true,
    showEyes: false,
    showIrises: false,
  });
  assert.equal(faceOnly.getRectStrokes(), 1);
  assert.equal(faceOnly.dotsByColor.get('#fde047'), 3);
  assert.equal(faceOnly.dotsByColor.get('#f43f5e'), undefined);
});
