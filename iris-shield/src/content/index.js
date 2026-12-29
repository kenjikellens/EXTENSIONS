import { ContentController } from './ContentController.js';

if (!globalThis.__irisShieldContentLoaded) {
  globalThis.__irisShieldContentLoaded = true;
  const controller = new ContentController();
  controller.start();
}
