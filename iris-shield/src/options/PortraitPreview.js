import landmarks from './preview-faces.json';
import { WhiskerGeometry } from '../shared/WhiskerGeometry.js';
import { WhiskerRenderer } from '../shared/WhiskerRenderer.js';
import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';
import { IrisEyeRenderer } from '../shared/IrisEyeRenderer.js';
import { WhiskerSkinVisibility } from '../offscreen/WhiskerSkinVisibility.js';
import { EyeLightingSampler } from '../offscreen/EyeLightingSampler.js';

// Only the landmarks used by the renderers are stored, measured once with
// MediaPipe on each 887 px square of portraits.webp. No model loads in settings.
export class PortraitPreview {
  constructor(onMove) {
    this.root = document.querySelector('#preview');
    this.compare = document.querySelector('#compare');
    this.tip = document.querySelector('#drag-tip');
    this.sampler = new EyeLightingSampler();
    this.skin = new WhiskerSkinVisibility();
    this.onMove = onMove;
    this.tiles = [...this.root.querySelectorAll('canvas')].map((canvas, i) => {
      const face = { ...landmarks[i], mesh: Object.assign(Array(478), landmarks[i].mesh) };
      this.bindDrag(canvas, face);
      return { canvas, face };
    });
    this.compare.addEventListener('click', () => {
      this.original = !this.original;
      this.render(this.settings);
    });
    this.image = new Image();
    this.image.onload = () => this.render(this.settings);
    this.image.onerror = () => { this.tip.textContent = 'Portretten konden niet worden geladen.'; };
    this.image.src = 'portraits.webp';
  }

  select(page) {
    this.page = page;
    this.original = false;
    this.root.hidden = page !== 'paint' && page !== 'iris';
  }

  render(settings) {
    this.settings = settings;
    if (!settings || this.root.hidden || !this.image.naturalWidth) return;
    this.compare.setAttribute('aria-pressed', String(this.original));
    this.compare.querySelector('span').textContent = this.original ? 'Toon effect' : 'Toon origineel';
    const movable = this.page === 'paint' && !this.original;
    this.root.classList.toggle('movable', movable);
    this.tip.hidden = !movable;
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      this.tiles.forEach(({ canvas, face }, i) => this.draw(canvas, face, i));
    });
  }

  draw(canvas, face, i) {
    const { width, height } = canvas;
    const rect = { x: 0, y: 0, width, height };
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(this.image, i * width, 0, width, height, 0, 0, width, height);
    if (this.original) return;
    if (this.page === 'paint') {
      const geometry = WhiskerGeometry.fromFaceResult(face, width, height, this.settings);
      const visible = this.skin.filterOccluded(canvas, [{ face, geometry }], width, height);
      WhiskerRenderer.drawWhiskers(ctx, visible, rect, this.settings);
    } else {
      const masks = IrisMaskGeometry.fromFaceResult(face, width, height, this.settings);
      for (const mask of masks) {
        const sample = this.sampler.sampleEyeAppearance(canvas, mask, width, height);
        mask.ambientLight = sample.ambientLight;
        mask.scleraRgb = sample.scleraRgb;
        mask.glint = sample.glint ?? mask.glint;
      }
      IrisEyeRenderer.drawIrisMasks(ctx, masks, rect, { ...this.settings, borderFade: this.settings.irisEdgeFade });
    }
  }

  bindDrag(canvas, face) {
    let drag;
    canvas.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0 || !this.root.classList.contains('movable')) return;
      const { width, height } = canvas;
      const { cheeks } = WhiskerGeometry.fromFaceResult(face, width, height, this.settings);
      const bounds = canvas.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const cheek = cheeks.reduce((a, b) => Math.abs(x - a.centerX) < Math.abs(x - b.centerX) ? a : b);
      drag = {
        x: event.clientX, y: event.clientY, id: event.pointerId,
        start: this.settings, up: WhiskerGeometry.faceUp(face.mesh),
        across: bounds.width * cheek.spanNorm * (cheek.side === 'right' ? -1 : 1),
        vertical: bounds.width * Math.max(...cheeks.map((c) => c.spanNorm)),
      };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      const [ux, uy] = drag.up;
      this.onMove({
        whiskerOffsetX: drag.start.whiskerOffsetX + 100 * (dy * ux - dx * uy) / drag.across,
        whiskerOffsetY: drag.start.whiskerOffsetY + 100 * (dx * ux + dy * uy) / drag.vertical,
      }, false);
    });
    canvas.addEventListener('lostpointercapture', (event) => {
      if (drag?.id !== event.pointerId) return;
      if (drag.start !== this.settings) this.onMove({}, true);
      drag = null;
    });
  }
}
