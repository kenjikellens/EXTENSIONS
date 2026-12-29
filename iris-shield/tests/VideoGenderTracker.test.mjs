import test from 'node:test';
import assert from 'node:assert/strict';
import { VideoGenderTracker } from '../src/offscreen/VideoGenderTracker.js';

test('VideoGenderTracker stabilizes rolling gender scores and flags unmatched faces', () => {
  const tracker = new VideoGenderTracker(600);
  assert.equal(tracker.needsGenderRefresh('vid-1', 1000), true);

  const first = tracker.recordFreshFaces(
    'vid-1',
    [{ box: [100, 50, 100, 100], gender: 'female', genderScore: 0.86 }],
    400,
    200,
    1000,
  );
  assert.equal(first[0].gender, 'female');

  const noisyTurn = tracker.recordFreshFaces(
    'vid-1',
    [{ box: [102, 50, 100, 100], gender: 'male', genderScore: 0.20 }],
    400,
    200,
    1700,
  );
  assert.equal(noisyTurn[0].gender, 'female');

  assert.equal(tracker.needsGenderRefresh('vid-1', 1800), false);
  const reuse = tracker.applyCachedGenders(
    'vid-1',
    [{ box: [104, 52, 100, 100], gender: 'unknown', genderScore: 0 }],
    400,
    200,
  );
  assert.equal(reuse.hasUnmatchedFace, false);
  assert.equal(reuse.faces[0].gender, 'female');

  const newcomer = tracker.applyCachedGenders(
    'vid-1',
    [{ box: [300, 50, 80, 80], gender: 'unknown', genderScore: 0 }],
    400,
    200,
  );
  assert.equal(newcomer.hasUnmatchedFace, true);

  const steepProfile = tracker.recordFreshFaces(
    'vid-1',
    [{ box: [104, 52, 100, 100], gender: 'male', genderScore: 0.25, rotation: { angle: { yaw: 0.72, roll: 0, pitch: 0 } } }],
    400,
    200,
    2100,
  );
  assert.equal(steepProfile[0].gender, 'female');
});
