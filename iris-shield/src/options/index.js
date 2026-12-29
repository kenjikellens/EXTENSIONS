import { OptionsController } from './OptionsController.js';

document.addEventListener('DOMContentLoaded', async () => {
  const controller = new OptionsController();
  await controller.init();
});
