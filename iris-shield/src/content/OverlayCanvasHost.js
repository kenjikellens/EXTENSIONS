import { MediaCoordinateMapper } from './MediaCoordinateMapper.js';
import { IrisEyeRenderer } from '../shared/IrisEyeRenderer.js';
import { DebugOverlayRenderer } from '../shared/DebugOverlayRenderer.js';
import { WhiskerRenderer } from '../shared/WhiskerRenderer.js';

/**
 * Renders black iris masks and optional debug boxes over visible media inside a Shadow DOM canvas.
 */
export class OverlayCanvasHost {
  static HOST_TAG = 'iris-shield-overlay';

  /**
   * Initializes the overlay host with a coordinate mapper and pending animation frame state.
   * Defers DOM mounting until mount() is called by ContentController.
   */
  constructor(mapper = new MediaCoordinateMapper()) {
    this.mapper = mapper;
    this.hostElement = null;
    this.shadowRoot = null;
    this.canvas = null;
    this.context = null;
    this.rafId = 0;
    this.activeTargetsProvider = () => [];
    this.settingsProvider = () => ({ maskOpacity: 1, debugOverlay: false });
    this.boundSchedule = () => this.scheduleRender();
  }

  /**
   * Mounts a closed Shadow DOM overlay canvas onto document.documentElement and attaches viewport listeners.
   * Uses pointer-events: none so page clicks, hovers, and video player controls stay unaffected.
   */
  mount(activeTargetsProvider, settingsProvider = () => ({ maskOpacity: 1, debugOverlay: false })) {
    this.activeTargetsProvider = activeTargetsProvider;
    this.settingsProvider = settingsProvider;
    if (this.hostElement) return;

    const host = document.createElement(OverlayCanvasHost.HOST_TAG);
    host.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646;margin:0;padding:0;border:0;';

    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = `
      /* [:host] - Non-interactive full-viewport container for iris masks */
      :host {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 2147483646;
      }
      /* [canvas] - Full-viewport crisp drawing surface aligned to CSS pixels */
      canvas {
        display: block;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
    `;

    const canvas = document.createElement('canvas');
    shadow.append(style, canvas);
    (document.documentElement ?? document.body).appendChild(host);

    this.hostElement = host;
    this.shadowRoot = shadow;
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.resizeCanvas();

    window.addEventListener('scroll', this.boundSchedule, { capture: true, passive: true });
    window.addEventListener('resize', this.boundSchedule, { passive: true });
  }

  /**
   * Removes the Shadow DOM overlay host and detaches scroll/resize listeners from window.
   * Clears pending animation frames when the extension is disabled or paused on a site.
   */
  unmount() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    window.removeEventListener('scroll', this.boundSchedule, { capture: true });
    window.removeEventListener('resize', this.boundSchedule);
    this.hostElement?.remove();
    this.hostElement = null;
    this.shadowRoot = null;
    this.canvas = null;
    this.context = null;
  }

  /**
   * Coalesces multiple render triggers into a single requestAnimationFrame repaint.
   * Prevents redundant canvas clears during rapid scrolling or video frame callbacks.
   */
  scheduleRender() {
    if (!this.canvas || this.rafId) return;
    this.rafId = requestAnimationFrame(now => {
      this.rafId = 0;
      this.paintVideoFrame(now);
    });
  }

  // The player is already in rAF. Scheduling another rAF here costs a refresh.
  paintVideoFrame(now) {
    if (!this.canvas || this.paintedAt === now) return;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.paintedAt = now;
    this.render(now);
  }

  /**
   * Synchronizes backing canvas resolution to window.devicePixelRatio for sharp iris edges.
   * Resizes the canvas only when viewport dimensions or DPR actually change.
   */
  resizeCanvas() {
    if (!this.canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetWidth = Math.max(1, Math.round(window.innerWidth * dpr));
    const targetHeight = Math.max(1, Math.round(window.innerHeight * dpr));
    if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
      this.canvas.width = targetWidth;
      this.canvas.height = targetHeight;
    }
    this.context?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Clears the overlay canvas and draws black iris circles and optional debug boxes for visible media.
   * Clips drawings strictly inside each media element's viewport bounding rectangle.
   */
  render(now = performance.now()) {
    if (!this.context || !this.canvas) return;
    this.resizeCanvas();
    const ctx = this.context;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    const settings = this.settingsProvider();
    const {
      maskOpacity = 1,
      irisEdgeFade = 0.35,
      irisStyle = 'black',
      irisHeartColor = '#ff4d8d',
      whiskerEnabled = false,
      whiskerColor = '#1c1917',
      whiskerOpacity = 0.85,
      debugOverlay = false,
      debugShowBoxes = true,
      debugShowFaceMesh = true,
      debugShowEyes = true,
      debugShowIrises = true,
      debugHideMasks = false,
    } = settings;
    const hideMasksForDebug = Boolean(debugOverlay && debugHideMasks);
    const targets = this.activeTargetsProvider();

    for (const target of targets) {
      if (!target.isVisible || !target.shouldDrawOnOverlayHost()) continue;
      const renderMasks = hideMasksForDebug ? [] : target.getRenderableMasks(now);
      const renderWhiskers = !hideMasksForDebug && whiskerEnabled ? target.getRenderableWhiskers(now) : [];
      const renderDebugFaces = debugOverlay ? target.getDebugFaces(now) : [];
      const hasContent = renderMasks.length > 0 || renderWhiskers.length > 0 || renderDebugFaces.length > 0;
      if (!hasContent) continue;

      const rect = target.element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) continue;

      const { width: naturalWidth, height: naturalHeight } = target.getIntrinsicSize();
      if (!naturalWidth || !naturalHeight) continue;

      const computedStyle = getComputedStyle(target.element);
      const contentRect = this.mapper.computeContentRect(
        rect,
        naturalWidth,
        naturalHeight,
        computedStyle.objectFit ?? 'fill',
        computedStyle.objectPosition ?? '50% 50%',
      );

      if (renderMasks.length > 0 || renderWhiskers.length > 0) {
        this.drawTargetMasks(ctx, renderMasks, renderWhiskers, rect, contentRect, {
          maskOpacity,
          borderFade: irisEdgeFade,
          irisStyle,
          irisHeartColor,
          whiskerColor,
          whiskerOpacity,
        });
      }
      if (renderDebugFaces.length > 0) {
        this.drawDebugBoxes(ctx, renderDebugFaces, rect, contentRect, {
          showBoxes: debugShowBoxes,
          showFaceMesh: debugShowFaceMesh,
          showEyes: debugShowEyes,
          showIrises: debugShowIrises,
        });
      }
    }
  }

  /**
   * Draws all iris masks and cheek whiskers for one media element clipped to its viewport box.
   * Delegates eye painting to IrisEyeRenderer and cheek stroke painting to WhiskerRenderer.
   */
  drawTargetMasks(ctx, masks, whiskers, rect, contentRect, renderOptions) {
    if (!masks.length && !whiskers.length) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.left, rect.top, rect.width, rect.height);
    ctx.clip();
    if (masks.length > 0) {
      IrisEyeRenderer.drawIrisMasks(ctx, masks, contentRect, renderOptions);
    }
    if (whiskers.length > 0) {
      WhiskerRenderer.drawWhiskers(ctx, whiskers, contentRect, renderOptions);
    }
    ctx.restore();
  }

  /**
   * Draws enabled diagnostic boxes and AI landmark layers clipped strictly inside the media rectangle.
   * Delegates rendering to DebugOverlayRenderer so live overlays match buffered video frames.
   */
  drawDebugBoxes(ctx, debugFaces, rect, contentRect, layerOptions) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.left, rect.top, rect.width, rect.height);
    ctx.clip();
    DebugOverlayRenderer.drawDebugFaces(ctx, debugFaces, contentRect, {
      ...layerOptions,
      minLabelY: rect.top,
      fontSize: 11,
      dotScale: 1,
    });
    ctx.restore();
  }
}
