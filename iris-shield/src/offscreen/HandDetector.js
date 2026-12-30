import { HandLandmarker } from '@mediapipe/tasks-vision';

// Stateless inference avoids carrying tracked hands across tabs, seeks or cuts.
// Share one model in the serialized offscreen queue, never in the player thread.
export class HandDetector {
  constructor(baseUrl = chrome.runtime.getURL('models/mediapipe/')) {
    this.baseUrl = baseUrl;
  }

  async detect(canvas) {
    if (this.failed) return [];
    try {
      this.ready ??= HandLandmarker.createFromOptions({
        wasmLoaderPath: this.baseUrl + 'vision_wasm_internal.js',
        wasmBinaryPath: this.baseUrl + 'vision_wasm_internal.wasm',
      }, {
        baseOptions: { modelAssetPath: this.baseUrl + 'hand_landmarker.task', delegate: 'CPU' },
        runningMode: 'IMAGE',
        numHands: 2,
        minHandDetectionConfidence: 0.38,
        minHandPresenceConfidence: 0.45,
      });
      const model = await this.ready;
      return model.detect(canvas).landmarks.map(hand => hand.map(({ x, y }) => [x, y]));
    } catch (error) {
      // A broken hand model must not disable face detection.
      console.warn('Iris Shield: handdetectie niet beschikbaar', error);
      this.failed = true;
      return [];
    }
  }
}
