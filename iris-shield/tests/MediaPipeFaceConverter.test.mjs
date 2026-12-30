import test from 'node:test';
import assert from 'node:assert/strict';
import { MediaPipeFaceConverter } from '../src/offscreen/MediaPipeFaceConverter.js';

test('MediaPipeFaceConverter maps normalized 478 landmarks, blendshapes, and 3D pose matrix cleanly', () => {
  const landmarks = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  landmarks[263] = { x: 0.65, y: 0.45, z: 0 };
  landmarks[362] = { x: 0.58, y: 0.45, z: 0 };
  landmarks[33] = { x: 0.35, y: 0.45, z: 0 };
  landmarks[133] = { x: 0.42, y: 0.45, z: 0 };
  landmarks[473] = { x: 0.615, y: 0.45, z: 0 };
  landmarks[468] = { x: 0.385, y: 0.45, z: 0 };

  const result = {
    faceLandmarks: [landmarks],
    faceBlendshapes: [{
      categories: [
        { categoryName: 'eyeBlinkLeft', score: 0.72 },
        { categoryName: 'eyeBlinkRight', score: 0.08 },
      ],
    }],
    facialTransformationMatrixes: [{
      data: [
        0.707, 0, -0.707, 0,
        0, 1, 0, 0,
        0.707, 0, 0.707, 0,
        0, 0, 0, 1,
      ],
    }],
  };

  const faces = MediaPipeFaceConverter.fromResult(result, 400, 200);
  assert.equal(faces.length, 1);
  assert.equal(faces[0].mesh.length, 478);
  assert.equal(faces[0].annotations.leftEyeIris.length, 5);
  assert.equal(faces[0].annotations.rightEyeIris.length, 5);
  assert.equal(faces[0].eyeBlink.left, 0.72);
  assert.equal(faces[0].eyeBlink.right, 0.08);
  assert.ok(Math.abs(faces[0].rotation.angle.yaw - 0.7854) < 0.02);
});
