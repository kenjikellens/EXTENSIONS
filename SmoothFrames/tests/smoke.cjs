const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '..', 'smoothframes');
const read = (file) => fs.readFileSync(path.join(dir, file), 'utf8');

for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.js'))) {
  new vm.Script(read(file), { filename: file });
}

const manifest = JSON.parse(read('manifest.json'));
const extensionFiles = [
  ...manifest.content_scripts.flatMap(({ js }) => js),
  manifest.background.service_worker,
  manifest.action.default_popup,
  manifest.options_ui.page,
  ...Object.values(manifest.icons),
  ...Object.values(manifest.action.default_icon),
];
for (const file of extensionFiles) {
  assert(fs.existsSync(path.join(dir, file)), file);
}

const calls = [];
const gl = {
  createVertexArray: () => ({}),
  disable() {},
  bindVertexArray() {},
};

class Pool {
  allocate(vw, vh, bs, flowResolution) {
    this.res = { vw, vh, bs, flowResolution };
  }
}

class Estimator {
  uploadAndBuildPyramid(slot) {
    calls.push(['upload', slot]);
  }

  estimatePair(cur, prev, temp, lookahead, params, temporal) {
    calls.push(['pair', cur, prev, temp, lookahead, temporal]);
  }

  estimateLookahead(cur, next) {
    calls.push(['look', cur, next]);
  }
}

class Synthesizer {
  render(prev, cur, alpha) {
    calls.push(['draw', prev, cur, alpha]);
  }
}

const ctx = {
  self: {},
  SFRenderTargetPool: Pool,
  SFShaderRegistry: class {},
  SFMotionEstimator: Estimator,
  SFFrameSynthesizer: Synthesizer,
};
vm.runInNewContext(read('engine.js'), ctx);

const engine = new ctx.self.SFEngine({ width: 1, height: 1, getContext: () => gl });
const frame = {};
engine.setup(1920, 1080, 16);
assert.equal(engine.push(frame), false);
engine.draw(0);
assert.deepEqual(calls.splice(0), [['upload', 0], ['draw', 0, 0, 1]]);

assert.equal(engine.push(frame), false);
assert.equal(engine.push(frame), true);
assert.deepEqual(calls.splice(0), [
  ['upload', 1], ['upload', 2], ['look', 1, 2], ['pair', 1, 0, 0, true, false],
]);
assert.equal(engine.push(frame), true);
assert.deepEqual(calls.splice(0), [['upload', 0], ['look', 2, 0], ['pair', 2, 1, 1, true, true]]);

engine.setParams({ lookahead: false });
assert.equal(engine.push(frame), false);
assert.equal(engine.push(frame), true);
assert.deepEqual(calls.splice(0), [['upload', 0], ['upload', 1], ['pair', 1, 0, 0, false, false]]);

assert.equal(engine.push(frame, false), false);
assert.equal(engine.push(frame), true);
assert.deepEqual(calls.splice(0), [['upload', 0], ['upload', 1], ['pair', 1, 0, 0, false, false]]);

const res = engine.res;
engine.reset();
assert.equal(engine.res, res);
assert.equal(engine.push(frame), false);
assert.deepEqual(calls.splice(0), [['upload', 0]]);
assert.equal(engine.push(frame), true);
calls.length = 0;

engine.setParams({ lookahead: false, bidir: false });
assert.equal(engine.push(frame), false);
assert.equal(engine.push(frame), true);
assert.deepEqual(calls.splice(0), [['upload', 0], ['upload', 1], ['pair', 1, 0, 0, false, false]]);

vm.runInNewContext(read('shared.js'), ctx);
vm.runInNewContext(read('RenderTargetPool.js'), ctx);
const { SF, SFRenderTargetPool } = ctx.self;
const pool = new SFRenderTargetPool({
  getExtension: () => null,
  bindTexture() {},
  deleteTexture() {},
  deleteFramebuffer() {},
});
pool._target = (w, h) => ({ w, h });
pool._tex = () => ({});

function flowWidth(preset, adv = {}, width = 1920, height = 1080) {
  const settings = SF.effective({ preset, adv });
  const { blockSize, flowResolution } = SF.toEngineParams(settings);
  return pool.allocate(width, height, blockSize, flowResolution).fw;
}

assert.equal(flowWidth('fast', {}, 1280, 720), 640);
assert.equal(flowWidth('balanced', {}, 1280, 720), 1280);
assert.equal(flowWidth('balanced'), 1920);
assert.equal(flowWidth('max'), 1920);
assert.equal(flowWidth('fast', {}, 3840, 2160), 1920);
assert.equal(flowWidth('balanced', {}, 3840, 2160), 1920);
assert.equal(flowWidth('max', {}, 3840, 2160), 3840);
assert.equal(flowWidth('max', {}, 7680, 4320), 3840);
assert.equal(flowWidth('custom', { blockSize: 16 }), 1920);
assert.equal(flowWidth('custom', { flowResolution: 'full' }), 1920);
assert.equal(flowWidth('custom', { blockSize: 8, flowResolution: 'half' }), 960);

const [fast, balanced, max] = ['fast', 'balanced', 'max'].map((preset) => (
  SF.toEngineParams(SF.effective({ preset }))
));
for (const key of ['Rc', 'Rm16', 'Rm8', 'Rm4', 'Rf']) {
  assert(fast[key] < balanced[key] && balanced[key] < max[key], key);
}
assert.deepEqual([fast.blockSize, balanced.blockSize, max.blockSize], [32, 16, 8]);
assert.deepEqual([fast.bidir, balanced.bidir, max.bidir], [false, true, true]);
assert.deepEqual([fast.lookahead, balanced.lookahead, max.lookahead], [false, true, true]);

const settings = { ...SF.DEFAULTS, preset: 'max', mode: '3' };
Object.assign(settings, SF.settingsForPreset(settings, 'custom'));
assert.equal(settings.preset, 'custom');
assert.equal(settings.adv.flowResolution, 'full');
assert.equal(settings.adv.blockSize, 8);
assert.notEqual(settings.adv, SF.PRESETS.max);
settings.adv.blockSize = 16;
Object.assign(settings, SF.settingsForPreset(settings, 'fast'));
assert.equal(SF.effective(settings).blockSize, 32);
Object.assign(settings, SF.settingsForPreset(settings, 'custom'));
assert.equal(SF.effective(settings).blockSize, 16);
assert.equal(settings.mode, '3');
assert.equal(SF.effective({ preset: 'custom', adv: { maxCanvas: 1920 } }).flowResolution, 'auto');

console.log('OK: syntax, manifest, ringbuffer, bewegingshistorie, standaardprofielen en eigen profiel');
