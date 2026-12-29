import test from 'node:test';
import assert from 'node:assert/strict';
import { FemaleFaceFilter } from '../src/shared/FemaleFaceFilter.js';

test('FemaleFaceFilter keeps only qualifying female faces in female mode and all faces in all mode', () => {
  const faces = [
    { id: 1, gender: 'female', genderScore: 0.88 },
    { id: 2, gender: 'female', genderScore: 0.35 },
    { id: 3, gender: 'male', genderScore: 0.95 },
    { id: 4, gender: 'unknown', genderScore: 0.0 },
  ];

  const femaleFilter = new FemaleFaceFilter(0.45, 'female');
  const femaleMatched = femaleFilter.filterFaces(faces);
  assert.equal(femaleMatched.length, 1);
  assert.equal(femaleMatched[0].id, 1);

  const allFilter = new FemaleFaceFilter(0.45, 'all');
  assert.equal(allFilter.filterFaces(faces).length, 4);

  const profileFaces = [
    { id: 5, gender: 'female', genderScore: 0.39, rotation: { angle: { yaw: 0.65, roll: 0, pitch: 0 } } },
    { id: 6, gender: 'female', genderScore: 0.39, rotation: { angle: { yaw: 0.10, roll: 0, pitch: 0 } } },
    { id: 7, gender: 'male', genderScore: 0.80, rotation: { angle: { yaw: 0.65, roll: 0, pitch: 0 } } },
  ];
  const profileMatched = femaleFilter.filterFaces(profileFaces);
  assert.deepEqual(profileMatched.map((f) => f.id), [5]);
});
