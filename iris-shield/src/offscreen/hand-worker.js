import { HandDetector } from './HandDetector.js';

const detector = new HandDetector(new URL('../models/mediapipe/', self.location.href).href);
self.onmessage = async ({ data: bitmap }) => {
  try {
    const hands = await detector.detect(bitmap);
    self.postMessage({ hands, failed: Boolean(detector.failed) });
  } finally {
    bitmap.close();
  }
};
