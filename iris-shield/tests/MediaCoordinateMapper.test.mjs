import test from 'node:test';
import assert from 'node:assert/strict';
import { MediaCoordinateMapper } from '../src/content/MediaCoordinateMapper.js';

test('MediaCoordinateMapper computes contain and cover rects accurately', () => {
  const mapper = new MediaCoordinateMapper();
  const elementRect = { left: 10, top: 20, width: 200, height: 200 };

  const containRect = mapper.computeContentRect(elementRect, 400, 200, 'contain', '50% 50%');
  assert.deepEqual(containRect, { x: 10, y: 70, width: 200, height: 100 });

  const coverRect = mapper.computeContentRect(elementRect, 400, 200, 'cover', '50% 50%');
  assert.deepEqual(coverRect, { x: -90, y: 20, width: 400, height: 200 });

  const pxRect = mapper.computeContentRect(elementRect, 400, 200, 'contain', '0px 10px');
  assert.deepEqual(pxRect, { x: 10, y: 30, width: 200, height: 100 });
});
