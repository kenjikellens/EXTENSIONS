import test from 'node:test';
import assert from 'node:assert/strict';
import { FaceDebugSnapshot } from '../src/shared/FaceDebugSnapshot.js';

test('FaceDebugSnapshot.fromFaceResult preserves full 468 mesh points when present and falls back to annotations', () => {
  const fullMesh = Array.from({ length: 478 }, (_, idx) => [idx % 400, (idx * 2) % 200, 0]);
  const face = {
    box: [100, 50, 200, 100],
    gender: 'female',
    genderScore: 0.84,
    mesh: fullMesh,
    annotations: {
      leftEyeIris: [[150, 75], [145, 75], [150, 70], [155, 75], [150, 80]],
      rightEyeIris: [[250, 75], [245, 75], [250, 70], [255, 75], [250, 80]],
      leftEyeUpper0: [[140, 70], [150, 68], [160, 70]],
      leftEyeUpper2: [[138, 66], [150, 64], [162, 66]],
      rightEyeLower3: [[238, 84], [250, 86], [262, 84]],
    },
  };

  const record = FaceDebugSnapshot.fromFaceResult(face, 400, 200, true).toPlainObject();
  assert.deepEqual(record.box, [0.25, 0.25, 0.5, 0.5]);
  assert.equal(record.masked, true);
  assert.equal(record.irises.length, 10);
  assert.equal(record.eyes.length, 9);
  assert.equal(record.features.length, 468);
});
