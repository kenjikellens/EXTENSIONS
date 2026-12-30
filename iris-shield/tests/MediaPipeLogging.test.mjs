import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { configureMediaPipeLogging } from '../scripts/MediaPipeLogging.js';

test('MediaPipe startup logs stay local to the module and genuine errors are reported', () => {
  const entries = [];
  const console = Object.fromEntries(['debug', 'warn', 'error'].map((level) =>
    [level, (line) => entries.push([level, line])]));
  const factory = configureMediaPipeLogging('(moduleArg) => { var Module = moduleArg; return Module["printErr"]; }');
  const create = runInNewContext(factory, { console });
  const print = create({});
  print('INFO: Created TensorFlow Lite XNNPACK delegate for CPU.');
  print('W0000 00:00:00 warning');
  print('E0000 00:00:00 error');
  print('Aborted');
  console.error('INFO: unrelated message');
  assert.deepEqual(entries.map(([level]) => level), ['debug', 'warn', 'error', 'error', 'error']);
  assert.equal(create({ printErr: console.warn }), console.warn);
});
