import test from 'node:test';
import assert from 'node:assert/strict';
import { IrisMaskGeometry } from '../src/shared/IrisMaskGeometry.js';

test('IrisMaskGeometry normalizes iris landmarks, respects clipToEyelids, and scales radius', () => {
  const face = {
    annotations: {
      leftEyeIris: [[100, 100], [90, 100], [100, 90], [110, 100], [100, 110]],
      leftEyeUpper0: [[85, 95], [100, 88], [115, 95]],
      leftEyeLower0: [[85, 105], [100, 112], [115, 105]],
      rightEyeIris: [[200, 100], [190, 100], [200, 90], [210, 100], [200, 110]],
      rightEyeUpper0: [[185, 95], [200, 88], [215, 95]],
      rightEyeLower0: [[185, 105], [200, 112], [215, 105]],
    },
  };

  const clipped = IrisMaskGeometry.fromFaceResult(face, 400, 200, { irisScale: 1.5, clipToEyelids: true });
  assert.equal(clipped.length, 2);
  assert.equal(clipped[0].eyelidPolygon.length, 6);

  const unclipped = IrisMaskGeometry.fromFaceResult(face, 400, 200, { irisScale: 1.5, clipToEyelids: false });
  assert.equal(unclipped[0].eyelidPolygon.length, 0);

  const pixels = clipped[0].toRenderRectPixels({ x: 50, y: 20, width: 400, height: 200 });
  assert.equal(pixels.cx, 150);
  assert.equal(pixels.cy, 120);
  assert.ok(pixels.rx >= 8 && pixels.rx <= 16);

  const outlierFace = {
    annotations: {
      leftEyeIris: [[150, 150], [140, 150], [150, 140], [160, 150], [150, 160]],
      leftEyeUpper0: [[85, 95], [100, 88], [115, 95]],
      leftEyeLower0: [[85, 105], [100, 112], [115, 105]],
    },
  };
  const clamped = IrisMaskGeometry.fromFaceResult(outlierFace, 400, 200, { irisScale: 1.0, clipToEyelids: true });
  assert.ok(clamped[0].cx <= 115 / 400 && clamped[0].cy <= 112 / 200);
});

test('IrisMaskGeometry skips shut eyes, hugs half-closed lids, tilts on roll, and foreshortens profile yaw', () => {
  const closedFace = {
    annotations: {
      leftEyeIris: [[100, 100], [95, 100], [100, 95], [105, 100], [100, 105]],
      leftEyeUpper0: [[80, 100], [100, 99], [120, 100]],
      leftEyeLower0: [[80, 100], [100, 101], [120, 100]],
    },
  };
  assert.equal(IrisMaskGeometry.fromFaceResult(closedFace, 200, 200).length, 0);

  const halfClosed = {
    annotations: {
      leftEyeIris: [[100, 100], [94, 100], [100, 95], [106, 100], [100, 105]],
      leftEyeUpper0: [[80, 100], [100, 97], [120, 100]],
      leftEyeLower0: [[80, 100], [100, 103], [120, 100]],
    },
  };
  const halfMasks = IrisMaskGeometry.fromFaceResult(halfClosed, 200, 200, { clipToEyelids: true });
  assert.equal(halfMasks.length, 1);
  assert.equal(halfMasks[0].eyelidPolygon[1][1], 97 / 200);
  assert.equal(halfMasks[0].rx, halfMasks[0].ry);

  const scaledNarrow = IrisMaskGeometry.fromFaceResult(halfClosed, 200, 200, { irisScale: 1.2, irisRoundness: 1.0, eyelidMargin: 0 });
  assert.equal(scaledNarrow[0].rx, scaledNarrow[0].ry);
  assert.equal(scaledNarrow[0].eyelidPolygon[1][1], 97 / 200);

  const tiltedFace = {
    annotations: {
      leftEyeIris: [[100, 100], [92, 94], [106, 92], [108, 106], [94, 108]],
      leftEyeUpper0: [[85, 86], [104, 92], [115, 110]],
      leftEyeLower0: [[85, 90], [96, 108], [115, 114]],
    },
  };
  const tiltedMasks = IrisMaskGeometry.fromFaceResult(tiltedFace, 200, 200);
  assert.equal(tiltedMasks.length, 1);
  assert.ok(tiltedMasks[0].rotationRad > 0.5 && tiltedMasks[0].rotationRad < 0.85);

  const profileFace = {
    rotation: { angle: { yaw: 0.85, roll: 0, pitch: 0 } },
    annotations: {
      leftEyeIris: [[100, 100], [94, 100], [100, 92], [106, 100], [100, 108]],
      leftEyeUpper0: [[85, 94], [100, 88], [115, 94]],
      leftEyeLower0: [[85, 106], [100, 112], [115, 106]],
      rightEyeIris: [[150, 100], [148, 100], [150, 94], [152, 100], [150, 106]],
      rightEyeUpper0: [[145, 94], [150, 90], [155, 94]],
      rightEyeLower0: [[145, 106], [150, 110], [155, 106]],
    },
  };
  const profileMasks = IrisMaskGeometry.fromFaceResult(profileFace, 200, 200);
  assert.equal(profileMasks.length, 1);
  assert.ok(profileMasks[0].rx < profileMasks[0].ry);

  const blinkingFace = {
    eyeBlink: { left: 0.75, right: 0.1 },
    annotations: {
      leftEyeIris: [[100, 100], [94, 100], [100, 94], [106, 100], [100, 106]],
      leftEyeUpper0: [[85, 95], [100, 90], [115, 95]],
      leftEyeLower0: [[85, 105], [100, 110], [115, 105]],
      rightEyeIris: [[160, 100], [154, 100], [160, 94], [166, 100], [160, 106]],
      rightEyeUpper0: [[145, 95], [160, 90], [175, 95]],
      rightEyeLower0: [[145, 105], [160, 110], [175, 105]],
    },
  };
  const blinkResult = IrisMaskGeometry.fromFaceResult(blinkingFace, 200, 200);
  assert.equal(blinkResult.length, 1);
  assert.equal(blinkResult[0].cx, 160 / 200);
});
