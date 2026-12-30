import test from 'node:test';
import assert from 'node:assert/strict';
import { ExtensionSettings } from '../src/shared/ExtensionSettings.js';

test('ExtensionSettings respects global toggle, clamps tuning fields, and computes fingerprints', () => {
  const settings = new ExtensionSettings({
    enabled: true,
    pausedHosts: ['Paused.COM'],
    minFemaleConfidence: 0.35,
    irisScale: 5.0,
    maxInferenceDimension: 1280,
    maskMode: 'all',
  });

  assert.equal(settings.isActiveForHost('paused.com'), false);
  assert.equal(settings.isActiveForHost('example.com'), true);
  assert.equal(settings.irisScale, 2.2);
  assert.equal(settings.maxInferenceDimension, 1280);
  assert.equal(settings.maskMode, 'all');

  const clampedRange = new ExtensionSettings({
    maxInferenceDimension: 0,
    videoInferenceDimension: 960,
    videoRenderDimension: 1920,
    videoIntervalMs: -5,
    videoBufferDelayMs: 1200,
  });
  assert.equal(clampedRange.maxInferenceDimension, 0);
  assert.equal(clampedRange.videoInferenceDimension, 960);
  assert.equal(clampedRange.videoRenderDimension, 1920);
  assert.equal(clampedRange.videoIntervalMs, 0);
  assert.equal(clampedRange.videoBufferDelayMs, 1000);
  assert.equal(new ExtensionSettings({ videoIntervalMs: 120 }).videoIntervalMs, 64);
  assert.equal(new ExtensionSettings({ maxInferenceDimension: 1920 }).maxInferenceDimension, 1920);
  assert.equal(new ExtensionSettings({ maxInferenceDimension: 360, videoInferenceDimension: 0 }).maxInferenceDimension, 360);
  assert.equal(new ExtensionSettings({ maxInferenceDimension: 360, videoInferenceDimension: 0 }).videoInferenceDimension, 0);

  settings.toggleHostPaused('example.com');
  assert.equal(settings.isActiveForHost('example.com'), false);

  const fp1 = settings.getAnalysisFingerprint();
  settings.irisScale = 1.5;
  assert.notEqual(settings.getAnalysisFingerprint(), fp1);

  const debugCfg = new ExtensionSettings({
    irisStyle: 'black-heart',
    irisHeartColor: '#12AB89',
    irisRoundness: 0.9,
    irisEdgeFade: 0.5,
    eyelidMargin: -0.05,
    minElementSizePx: 4,
    debugShowBoxes: false,
    debugShowFaceMesh: false,
    debugShowEyes: false,
    debugShowIrises: true,
    debugHideMasks: true,
  });
  assert.equal(debugCfg.irisStyle, 'black-heart');
  assert.equal(debugCfg.irisHeartColor, '#12ab89');
  assert.equal(new ExtensionSettings({ irisStyle: 'invalid', irisHeartColor: 'red' }).irisStyle, 'black');
  assert.equal(new ExtensionSettings({ irisHeartColor: 'red' }).irisHeartColor, '#ff4d8d');
  assert.equal(new ExtensionSettings({ irisStyle: 'sclera' }).irisStyle, 'sclera');
  assert.equal(debugCfg.irisRoundness, 0.9);
  assert.equal(debugCfg.irisEdgeFade, 0.5);
  assert.equal(debugCfg.eyelidMargin, -0.05);
  assert.equal(debugCfg.minElementSizePx, 8);
  assert.equal(new ExtensionSettings({ minElementSizePx: 200 }).minElementSizePx, 128);
  assert.equal(debugCfg.debugShowBoxes, false);
  assert.equal(debugCfg.debugShowIrises, true);
  assert.equal(debugCfg.debugHideMasks, true);
});

test('ExtensionSettings loads and saves through storage abstraction', async () => {
  const memory = {};
  const mockStorage = {
    /** Reads keys from the in-memory mock storage map. */
    async get(key) {
      return { [key]: memory[key] };
    },
    /** Writes keys to the in-memory mock storage map. */
    async set(values) {
      Object.assign(memory, values);
    },
  };

  const original = new ExtensionSettings({
    enabled: true,
    pausedHosts: ['news.ycombinator.com'],
    minFemaleConfidence: 0.55,
    debugOverlay: true,
  });
  await original.saveToStorage(mockStorage);

  const loaded = await ExtensionSettings.loadFromStorage(mockStorage);
  assert.deepEqual(loaded.toPlainObject(), original.toPlainObject());
});
