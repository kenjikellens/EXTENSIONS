import test from 'node:test';
import assert from 'node:assert/strict';
import { MessageProtocol } from '../src/shared/MessageProtocol.js';

test('MessageProtocol creates and matches targeted envelopes', () => {
  const msg = MessageProtocol.createMessage(
    MessageProtocol.TARGETS.OFFSCREEN,
    MessageProtocol.TYPES.ANALYZE_FRAME,
    { dataUrl: 'data:image/jpeg;base64,abc' },
  );

  assert.equal(MessageProtocol.isTarget(msg, MessageProtocol.TARGETS.OFFSCREEN), true);
  assert.equal(MessageProtocol.isTarget(msg, MessageProtocol.TARGETS.BACKGROUND), false);
  assert.equal(msg.type, MessageProtocol.TYPES.ANALYZE_FRAME);
});
