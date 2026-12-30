import { ImageMediaTarget } from './ImageMediaTarget.js';
import { VideoMediaTarget } from './VideoMediaTarget.js';

/**
 * Discovers <img> and <video> elements across regular DOM and Shadow Roots and tracks viewport visibility.
 */
export class MediaObserver {
  static RESCAN_INTERVAL_MS = 10000;
  static VIEWPORT_MARGIN_PX = 150;

  /**
   * Initializes target registry, shadow root observer cache, and lifecycle callbacks.
   * Uses direct bounding-box visibility checks instead of IntersectionObserver so occluded/iframe media never stalls.
   */
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.targets = new Map();
    this.shadowObservers = new WeakMap();
    this.activeShadowObservers = new Set();
    this.mutationObserver = null;
    this.rescanTimer = 0;
    this.visibilityRaf = 0;
    this.boundScheduleVisibility = () => this.scheduleVisibilitySync();
  }

  /**
   * Starts observing existing and future <img> and <video> elements within document.documentElement.
   * Performs immediate viewport visibility sync plus periodic rescanning for dynamic SPAs and players.
   */
  start() {
    if (this.mutationObserver) return;

    this.mutationObserver = this.createMutationObserver();
    this.scanSubtree(document.body ?? document.documentElement);
    this.mutationObserver.observe(document.documentElement, { childList: true, subtree: true });

    window.addEventListener('scroll', this.boundScheduleVisibility, { capture: true, passive: true });
    window.addEventListener('resize', this.boundScheduleVisibility, { passive: true });

    this.rescanTimer = window.setInterval(() => {
      this.scanSubtree(document.body ?? document.documentElement);
      this.pruneDisconnectedTargets();
      this.syncAllVisibility();
    }, MediaObserver.RESCAN_INTERVAL_MS);

    this.syncAllVisibility();
    this.callbacks.onMasksUpdated();
  }

  /**
   * Creates a MutationObserver that registers added media and disposes removed elements.
   * Shared between documentElement and any discovered open shadowRoot subtrees.
   */
  createMutationObserver() {
    return new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          this.scanSubtree(node);
        }
        for (const node of mutation.removedNodes) {
          this.removeSubtree(node);
        }
      }
      this.scheduleVisibilitySync();
    });
  }

  /**
   * Stops all DOM observers, timers, and scroll listeners, and disposes every tracked MediaTarget.
   * Frees listeners and clears cached masks when disabled or paused on the current site.
   */
  stop() {
    this.mutationObserver?.disconnect();
    this.mutationObserver = null;
    for (const observer of this.activeShadowObservers) {
      observer.disconnect();
    }
    this.activeShadowObservers.clear();
    this.shadowObservers = new WeakMap();

    if (this.rescanTimer) {
      clearInterval(this.rescanTimer);
      this.rescanTimer = 0;
    }
    if (this.visibilityRaf) {
      cancelAnimationFrame(this.visibilityRaf);
      this.visibilityRaf = 0;
    }

    window.removeEventListener('scroll', this.boundScheduleVisibility, { capture: true });
    window.removeEventListener('resize', this.boundScheduleVisibility);

    for (const target of this.targets.values()) {
      target.dispose();
    }
    this.targets.clear();
  }

  /**
   * Returns an array of all currently tracked MediaTarget instances.
   * Used by OverlayCanvasHost and ContentController to draw masks and aggregate stats.
   */
  getTargets() {
    return Array.from(this.targets.values());
  }

  /**
   * Coalesces scroll/resize visibility checks into a single requestAnimationFrame pass.
   * Prevents redundant getBoundingClientRect calls during rapid scrolling.
   */
  scheduleVisibilitySync() {
    if (this.visibilityRaf) return;
    this.visibilityRaf = requestAnimationFrame(() => {
      this.visibilityRaf = 0;
      this.syncAllVisibility();
    });
  }

  /**
   * Updates visibility state on all tracked targets based on their current viewport bounding boxes.
   * Avoids IntersectionObserver stalls in occluded tabs, transformed players, or nested iframes.
   */
  syncAllVisibility() {
    for (const target of this.targets.values()) {
      if (!target.element.isConnected) continue;
      const visible = this.isElementNearViewport(target.element);
      if (visible !== target.isVisible) {
        target.setVisible(visible);
      }
    }
  }

  /**
   * Checks whether an element has non-zero layout dimensions and lies within the viewport plus margin.
   * Pure geometry check replacing async IntersectionObserver callbacks.
   */
  isElementNearViewport(element) {
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const margin = MediaObserver.VIEWPORT_MARGIN_PX;
    const viewW = window.innerWidth || document.documentElement.clientWidth || 0;
    const viewH = window.innerHeight || document.documentElement.clientHeight || 0;
    return (
      rect.bottom >= -margin &&
      rect.top <= viewH + margin &&
      rect.right >= -margin &&
      rect.left <= viewW + margin
    );
  }

  /**
   * Disposes and removes targets whose DOM elements have been detached outside MutationObserver scope.
   * Keeps tracked target memory bounded during SPA route transitions.
   */
  pruneDisconnectedTargets() {
    for (const [element, target] of this.targets.entries()) {
      if (element.isConnected) continue;
      target.dispose();
      this.targets.delete(element);
      this.callbacks.onMasksUpdated();
    }
  }

  /**
   * Walks an added DOM subtree and any open Shadow DOM roots to register <img> and <video> elements.
   * Ignores non-element nodes such as text and comment nodes.
   */
  scanSubtree(rootNode) {
    if (!rootNode) return;
    if (rootNode instanceof ShadowRoot) {
      this.observeShadowRoot(rootNode);
      for (const child of rootNode.children) {
        this.scanSubtree(child);
      }
      return;
    }
    if (!(rootNode instanceof Element)) return;
    if (rootNode.matches('img, video')) this.registerElement(rootNode);
    if (rootNode.shadowRoot) this.scanSubtree(rootNode.shadowRoot);

    const descendants = rootNode.querySelectorAll('*');
    for (const el of descendants) {
      if (el.matches('img, video')) this.registerElement(el);
      if (el.shadowRoot) this.scanSubtree(el.shadowRoot);
    }
  }

  /**
   * Attaches a MutationObserver to an open ShadowRoot once so dynamically inserted media inside components is tracked.
   * Uses a WeakMap to avoid duplicate observers on the same shadowRoot.
   */
  observeShadowRoot(shadowRoot) {
    if (this.shadowObservers.has(shadowRoot)) return;
    const observer = this.createMutationObserver();
    observer.observe(shadowRoot, { childList: true, subtree: true });
    this.shadowObservers.set(shadowRoot, observer);
    this.activeShadowObservers.add(observer);
  }

  /**
   * Walks a removed DOM subtree to dispose and unregister detached <img> and <video> elements.
   * Prevents memory leaks and ghost masks on single-page apps and infinite scrolls.
   */
  removeSubtree(rootNode) {
    if (!(rootNode instanceof Element)) return;
    if (rootNode.matches('img, video')) this.unregisterElement(rootNode);
    const descendants = rootNode.querySelectorAll('img, video');
    for (const el of descendants) {
      this.unregisterElement(el);
    }
  }

  /**
   * Instantiates the appropriate MediaTarget subclass for an <img> or <video> element.
   * Immediately evaluates viewport visibility and starts element lifecycle tracking.
   */
  registerElement(element) {
    if (this.targets.has(element)) return;
    const target = element instanceof HTMLVideoElement
      ? new VideoMediaTarget(element, this.callbacks)
      : new ImageMediaTarget(element, this.callbacks);

    this.targets.set(element, target);
    target.setVisible(this.isElementNearViewport(element));
    target.start();
    this.callbacks.onMasksUpdated();
  }

  /**
   * Unregisters and disposes a removed media element and notifies the overlay renderer.
   * Cleans up target resources immediately upon DOM removal.
   */
  unregisterElement(element) {
    const target = this.targets.get(element);
    if (!target) return;
    target.dispose();
    this.targets.delete(element);
    this.callbacks.onMasksUpdated();
  }
}
