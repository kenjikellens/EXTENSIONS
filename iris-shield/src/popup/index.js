import { PopupController } from './PopupController.js';

document.addEventListener('DOMContentLoaded', async () => {
  const controller = new PopupController();
  await controller.init();
});
