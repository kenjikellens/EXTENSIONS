import { HandOcclusion } from './HandOcclusion.js';
import { matchEyes } from './matchEyes.js';
import { EyeVisibility } from './EyeVisibility.js';
import { IrisMaskGeometry } from '../shared/IrisMaskGeometry.js';
import { IrisEyeRenderer } from '../shared/IrisEyeRenderer.js';
import { DebugOverlayRenderer } from '../shared/DebugOverlayRenderer.js';
import { WhiskerGeometry } from '../shared/WhiskerGeometry.js';
import { WhiskerRenderer } from '../shared/WhiskerRenderer.js';

/**
 * Buffers non-blocking ImageBitmap frames and renders delayed video + interpolated masks behind player controls.
 */
export class SyncedVideoBuffer {
  static MAX_BUFFER_FRAMES = 90;
  static MAX_HISTORY_SAMPLES = 120;
  static MAX_INTERPOLATION_LINK = 0.22;
  static MAX_CARRY_FORWARD_MS = 180;
  static MAX_FRAME_AGE_MS = 180;

  /**
   * Initializes the ImageBitmap ring buffer, analyzed sample history, and sibling canvas state.
   * Uses SmoothFrames-style sibling placement so YouTube controls render above without a bottom seam.
   */
  constructor(videoElement = null) {
    this.video = videoElement;
    this.frames = [];
    this.analyzedHistory = [];
    this.handHistory = [];
    this.handCache = null;
    this.canvas = null;
    this.context = null;
    this.resizeObserver = null;
    this.isVisibleOnScreen = false;
    this.capture = null;
    this.visibility = new EyeVisibility();
  }

  /**
   * Copy into a separate surface so queued frames cannot pin video decoder surfaces.
   * Guards against overlapping async copies and closes evicted bitmaps immediately.
   */
  async pushCurrentFrame(capturedAt, renderDimension = 0) {
    if (!this.video?.videoWidth || !this.video?.videoHeight) return;
    if (this.capture && capturedAt - this.capture.at < 120) return;
    const token = { at: capturedAt };
    this.capture = token;
    try {
      const vw = this.video.videoWidth;
      const vh = this.video.videoHeight;
      const maxDim = renderDimension === 0 ? 1920 : Math.max(360, Number(renderDimension) || 1920);
      const scale = Math.min(1, maxDim / Math.max(vw, vh));
      const targetW = Math.max(1, Math.round(vw * scale));
      const targetH = Math.max(1, Math.round(vh * scale));
      let frameHandle;
      if (typeof OffscreenCanvas !== 'undefined') {
        if (this.surface?.width !== targetW || this.surface.height !== targetH) {
          this.surface = new OffscreenCanvas(targetW, targetH);
          this.surfaceContext = this.surface.getContext('2d', { alpha: false });
        }
        this.surfaceContext.drawImage(this.video, 0, 0, targetW, targetH);
        frameHandle = this.surface.transferToImageBitmap();
      } else {
        frameHandle = await createImageBitmap(this.video, {
          resizeWidth: targetW, resizeHeight: targetH, resizeQuality: 'medium',
        });
      }

      if (this.capture !== token) {
        frameHandle.close();
        return;
      }
      this.frames.push({
        handle: frameHandle,
        capturedAt,
        width: frameHandle.width || vw,
        height: frameHandle.height || vh,
      });

      while (this.frames.length > SyncedVideoBuffer.MAX_BUFFER_FRAMES) {
        const evicted = this.frames.shift();
        evicted?.handle?.close();
      }
    } catch (error) {
      if (this.capture === token) throw error;
    } finally {
      if (this.capture === token) this.capture = null;
    }
  }

  attachHands(sample) {
    if (!sample || !Number.isFinite(sample.capturedAt) || !Array.isArray(sample.hands)) return;
    if (sample.capturedAt <= (this.handHistory.at(-1)?.capturedAt ?? -Infinity)) return;
    const valid = sample.hands.filter(hand => hand.length === 21
      && hand.every(point => Number.isFinite(point[0]) && Number.isFinite(point[1])));
    this.handHistory.push({ capturedAt: sample.capturedAt, hands: valid });
    if (this.handHistory.length > 32) this.handHistory.shift();
    this.handCache = null;
  }

  handsAt(time) {
    if (!this.handHistory.length) return null;
    if (this.handCache?.time === time) return this.handCache.value;
    let a, b;
    for (let i = this.handHistory.length - 1; i >= 0; i--) {
      const sample = this.handHistory[i];
      if (sample.capturedAt <= time) {
        a = sample;
        break;
      }
      b = sample;
    }
    const age = a ? time - a.capturedAt : Infinity;
    const ahead = b ? b.capturedAt - time : Infinity;
    let hands;
    if (age + ahead <= 220) hands = HandOcclusion.interpolate(a.hands, b.hands, age / (age + ahead));
    else if (age <= 155) hands = a.hands;
    else if (ahead <= 65) hands = b.hands;
    const value = hands?.length
      ? new HandOcclusion(hands, this.video?.videoWidth || 1, this.video?.videoHeight || 1)
      : null;
    this.handCache = { time, value };
    return value;
  }

  /**
   * Records a completed AI inference sample in chronological history for per-frame interpolation.
   * Trims old history entries beyond MAX_HISTORY_SAMPLES to keep memory constant.
   */
  attachAnalysisResult(capturedAt, masks, debugFaces = [], whiskers = [], eyesHidden = false) {
    const history = this.analyzedHistory;
    const sample = { capturedAt, masks: masks ?? [], debugFaces: debugFaces ?? [], whiskers: whiskers ?? [], eyesHidden };
    const previous = history.at(-1);
    history.push(sample);
    if (previous && capturedAt < previous.capturedAt) {
      history.sort((a, b) => a.capturedAt - b.capturedAt);
    } else if (history.length >= 3) {
      this.stabilizeMiddle(history.at(-3), previous, sample);
    }
    if (history.length > SyncedVideoBuffer.MAX_HISTORY_SAMPLES) history.shift();
  }

  // A time-weighted centered filter preserves constant motion even when inference
  // intervals differ. Only correct noise within a small fraction of an eye/cheek.
  stabilizeMiddle(left, middle, right) {
    const span = right.capturedAt - left.capturedAt;
    if (span <= 0 || span > 260) return;
    const t = (middle.capturedAt - left.capturedAt) / span;
    if (t <= 0 || t >= 1) return;
    const prev = left.raw ?? left;
    middle.raw = { masks: middle.masks, whiskers: middle.whiskers };
    if (prev.masks.length && middle.masks.length && right.masks.length) {
      const earlier = matchEyes(middle.masks, prev.masks, 0.12);
      const later = matchEyes(middle.masks, right.masks, 0.12);
      middle.masks = middle.masks.map(eye => {
        const a = earlier.get(eye), b = later.get(eye);
        if (!a || !b || !eye.rx || !eye.ry) return eye;
        const x = a.cx + (b.cx - a.cx) * t;
        const y = a.cy + (b.cy - a.cy) * t;
        const delta = Math.hypot((eye.cx - x) / eye.rx, (eye.cy - y) / eye.ry);
        if (delta >= 0.45 || Math.abs(a.rx - b.rx) > eye.rx * 0.45) return eye;
        const trend = this.blendEye(a, b, t);
        const weight = 0.52 * (1 - (delta / 0.45) ** 2);
        const filtered = this.blendEye(eye, trend, weight);
        filtered.eyePatch = eye.eyePatch;
        return filtered;
      });
    }
    if (prev.whiskers.length && middle.whiskers.length && right.whiskers.length) {
      const trend = WhiskerGeometry.interpolateList(prev.whiskers, right.whiskers, t);
      middle.whiskers = middle.whiskers.map(face => {
        const [x, y] = face.getCentroid();
        const scale = Math.max(...face.cheeks.map(c => c.spanNorm));
        let best, distance = scale * 0.045;
        for (const candidate of trend) {
          const [u, v] = candidate.getCentroid();
          const d = Math.hypot(x - u, y - v);
          if (d < distance) {
            distance = d;
            best = candidate;
          }
        }
        if (!best || best.cheeks.length !== face.cheeks.length) return face;
        const weight = 0.52 * (1 - (distance / (scale * 0.045)) ** 2);
        const result = WhiskerGeometry.interpolatePair(face, best, weight);
        // Keep the measured hair boundary even if adjacent frames are unobscured.
        for (const cheek of result.cheeks) {
          const original = face.cheeks.find(c => c.side === cheek.side);
          if (!original || original.strokes.length !== cheek.strokes.length) return face;
          cheek.strokes.forEach((stroke, i) => {
            stroke.visibleReach = Math.min(stroke.visibleReach, original.strokes[i].visibleReach ?? 1);
          });
        }
        return result;
      });
    }
  }

  /**
   * Renders the delayed frame matching (now - delayMs) and its interpolated iris masks onto the sibling canvas.
   * Respects border fade transparency, whisker paint styling, selective debug layers, and optional mask hiding.
   */
  renderDelayedFrame(now, delayMs, {
    maskOpacity = 1,
    borderFade = 0.35,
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
    motionPredictor = null,
    renderDimension = 0,
  } = {}) {
    const targetTime = now - delayMs;
    // During initial fill, present the first frame until its audio is due.
    const first = this.frames[0];
    const warmingUp = first && targetTime < first.capturedAt && now - first.capturedAt <= delayMs;
    const entry = warmingUp ? first : this.pickFrameForTime(targetTime);
    if (!entry || targetTime - entry.capturedAt > SyncedVideoBuffer.MAX_FRAME_AGE_MS) {
      this.hideCanvas();
      return false;
    }

    this.ensureCanvasOverlay();

    const maxRenderDim = renderDimension === 0 ? 2560 : Math.max(360, Number(renderDimension) || 1920);
    const scale = Math.min(1, maxRenderDim / Math.max(entry.width, entry.height));
    const targetW = Math.max(1, Math.round(entry.width * scale));
    const targetH = Math.max(1, Math.round(entry.height * scale));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.lastPainted = null;
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    // A 24 fps video can be presented several times per frame on a fast screen.
    const latest = this.analyzedHistory.at(-1);
    if (this.context.isContextLost?.()) {
      this.hideCanvas();
      return false;
    }
    const latestHand = this.handHistory.at(-1)?.hands.length ? this.handHistory.at(-1) : null;
    if (this.isVisibleOnScreen && entry === this.lastPainted && entry.handSample === latestHand) {
      // Later samples only refine their immediate predecessor. A completed
      // bracket can be reused across refreshes without another GPU readback.
      if (entry.analysis === latest || entry.settled) return true;
    }

    this.syncCanvasLayout();
    this.context.drawImage(entry.handle, 0, 0, targetW, targetH);

    const { masks, debugFaces, whiskers } = this.getMasksForTimestamp(entry.capturedAt, motionPredictor);
    if (!(debugOverlay && debugHideMasks)) {
      // Reuse the visibility decision when a display refresh repeats this frame.
      if (entry.visibilitySample !== latest || !entry.visibleMasks) {
        entry.visibilitySample = latest;
        entry.visibleMasks = this.visibility.filter(entry.handle, masks, entry.width, entry.height);
      }
      const hand = this.handsAt(entry.capturedAt);
      const visible = hand ? hand.filterEyes(entry.visibleMasks) : entry.visibleMasks;
      this.drawMasksOnFrame(visible, targetW, targetH, { maskOpacity, borderFade, irisStyle, irisHeartColor });
      if (whiskerEnabled && whiskers.length > 0) {
        WhiskerRenderer.drawWhiskers(
          this.context,
          hand ? hand.filterWhiskers(whiskers) : whiskers,
          { x: 0, y: 0, width: targetW, height: targetH },
          { whiskerColor, whiskerOpacity },
        );
      }
    }
    if (debugOverlay && debugFaces.length > 0) {
      DebugOverlayRenderer.drawDebugFaces(this.context, debugFaces, { x: 0, y: 0, width: targetW, height: targetH }, {
        showBoxes: debugShowBoxes,
        showFaceMesh: debugShowFaceMesh,
        showEyes: debugShowEyes,
        showIrises: debugShowIrises,
        minLabelY: 0,
        fontSize: 12,
        dotScale: 1,
      });
    }

    entry.handSample = latestHand;
    entry.analysis = latest;
    entry.settled = this.analyzedHistory.at(-2)?.capturedAt >= entry.capturedAt
      && (masks.length > 0 || whiskers.length > 0);
    this.lastPainted = entry;
    this.showCanvas();
    this.pruneConsumedFrames(entry.capturedAt);
    return true;
  }

  /**
   * Computes smoothly interpolated iris masks, cheek whiskers, and debug faces for any buffered frame timestamp.
   * Bridges brief single-frame misses across adjacent non-empty samples to prevent flicker.
   */
  getMasksForTimestamp(timestamp, predictor = null) {
    const history = this.analyzedHistory;
    if (!history.length) return { masks: [], debugFaces: [], whiskers: [] };

    // If inference is a little behind a short buffer or SmoothFrames, coast
    // briefly instead of freezing on the last detection until the next arrives.
    const latest = history.at(-1);
    const age = timestamp - latest.capturedAt;
    if (predictor && age > 0 && age <= SyncedVideoBuffer.MAX_CARRY_FORWARD_MS
        && predictor.capturedAt === latest.capturedAt) {
      return {
        masks: predictor.getPredictedMasks(timestamp),
        whiskers: predictor.getPredictedWhiskers(timestamp),
        debugFaces: latest.debugFaces,
      };
    }

    let beforeIdx = -1;
    let afterIdx = -1;
    for (let i = 0; i < history.length; i++) {
      if (history[i].capturedAt <= timestamp) beforeIdx = i;
      if (history[i].capturedAt >= timestamp) {
        afterIdx = i;
        break;
      }
    }

    let before = beforeIdx >= 0 ? history[beforeIdx] : null;
    let after = afterIdx >= 0 ? history[afterIdx] : null;
    const isEmpty = sample => !sample.eyesHidden && !sample.masks.length && !sample.whiskers?.length
      && !this.handsAt(sample.capturedAt);

    if (before && isEmpty(before) && after && isEmpty(after)) {
      const prevValid = this.findValidNeighbor(beforeIdx - 1, -1, timestamp, 200);
      const nextValid = this.findValidNeighbor(afterIdx + 1, 1, timestamp, 200);
      if (prevValid && nextValid && nextValid.capturedAt - prevValid.capturedAt <= 260) {
        before = prevValid;
        after = nextValid;
      }
    } else if (before && after && isEmpty(before) && !isEmpty(after)) {
      const prevValid = this.findValidNeighbor(beforeIdx - 1, -1, timestamp, 200);
      if (prevValid && after.capturedAt - prevValid.capturedAt <= 260) before = prevValid;
    } else if (before && after && isEmpty(after) && !isEmpty(before)) {
      const nextValid = this.findValidNeighbor(afterIdx + 1, 1, timestamp, 200);
      if (nextValid && nextValid.capturedAt - before.capturedAt <= 260) after = nextValid;
    }

    if (!before || !after || after.capturedAt - before.capturedAt > 400) {
      if (before && timestamp - before.capturedAt > SyncedVideoBuffer.MAX_CARRY_FORWARD_MS) before = null;
      if (after && after.capturedAt - timestamp > SyncedVideoBuffer.MAX_CARRY_FORWARD_MS) after = null;
    }
    if (before && after) {
      if (before === after || after.capturedAt === before.capturedAt) {
        return { masks: before.masks, debugFaces: before.debugFaces, whiskers: before.whiskers ?? [] };
      }
      const alpha = (timestamp - before.capturedAt) / (after.capturedAt - before.capturedAt);
      return {
        masks: this.interpolateMasks(before.masks, after.masks, alpha),
        whiskers: WhiskerGeometry.interpolateList(before.whiskers, after.whiskers, alpha),
        debugFaces: alpha < 0.5 ? before.debugFaces : after.debugFaces,
      };
    }

    const nearest = before ?? after;
    return {
      masks: nearest?.masks ?? [],
      whiskers: nearest?.whiskers ?? [],
      debugFaces: nearest?.debugFaces ?? [],
    };
  }

  /**
   * Walks backward or forward in analyzedHistory to bridge a single-frame AI miss within maxDeltaMs.
   * Returns null when no non-empty neighboring sample exists close enough to timestamp.
   */
  findValidNeighbor(startIdx, step, timestamp, maxDeltaMs) {
    for (let i = startIdx; i >= 0 && i < this.analyzedHistory.length; i += step) {
      const candidate = this.analyzedHistory[i];
      if (Math.abs(timestamp - candidate.capturedAt) > maxDeltaMs) break;
      if (candidate.eyesHidden || (!candidate.masks.length && this.handsAt(candidate.capturedAt))) break;
      if (candidate.masks.length > 0 || (candidate.whiskers?.length ?? 0) > 0) return candidate;
    }
    return null;
  }

  /**
   * Linearly interpolates each iris mask from prevMasks toward its nearest match in nextMasks.
   * Preserves matching eyelid polygons when point counts align.
   */
  interpolateMasks(prevMasks, nextMasks, alpha) {
    if (!prevMasks.length) return alpha > 0.5 ? nextMasks : [];
    if (!nextMasks.length) return alpha < 0.5 ? prevMasks : [];

    const t = Math.min(1, Math.max(0, alpha));
    const matches = matchEyes(prevMasks, nextMasks, SyncedVideoBuffer.MAX_INTERPOLATION_LINK);
    const usedNext = new Set(matches.values());
    const interpolated = [];

    for (const prev of prevMasks) {
      const next = matches.get(prev);
      if (!next) {
        if (t < 0.5) interpolated.push(prev);
        continue;
      }

      interpolated.push(this.blendEye(prev, next, t));
    }

    for (let i = 0; i < nextMasks.length; i++) {
      if (!usedNext.has(nextMasks[i]) && t >= 0.5) {
        interpolated.push(nextMasks[i]);
      }
    }

    return interpolated;
  }

  blendEye(prev, next, t) {
    const eyelidPolygon = prev.eyelidPolygon.length > 0 && prev.eyelidPolygon.length === next.eyelidPolygon.length
      ? prev.eyelidPolygon.map(([px, py], idx) => [
          px + (next.eyelidPolygon[idx][0] - px) * t,
          py + (next.eyelidPolygon[idx][1] - py) * t,
        ])
      : (t < 0.5 ? prev.eyelidPolygon : next.eyelidPolygon);

    const scleraRgb = prev.scleraRgb.map((c, idx) => Math.round(c + ((next.scleraRgb[idx] ?? c) - c) * t));
    return new IrisMaskGeometry({
      side: prev.side ?? next.side,
      eyePatch: t < 0.5 ? prev.eyePatch : next.eyePatch,
      cx: prev.cx + (next.cx - prev.cx) * t,
      cy: prev.cy + (next.cy - prev.cy) * t,
      rx: prev.rx + (next.rx - prev.rx) * t,
      ry: prev.ry + (next.ry - prev.ry) * t,
      rotationRad: IrisMaskGeometry.lerpAngleRad(prev.rotationRad, next.rotationRad, t),
      ambientLight: prev.ambientLight + (next.ambientLight - prev.ambientLight) * t,
      scleraRgb,
      glint: IrisMaskGeometry.blendGlint(prev.glint, next.glint, t),
      eyelidPolygon,
    });
  }

  /**
   * Round to the nearest frame within half a refresh at 60 Hz. Do not jump across gaps.
   * Returns null until the first frame is due.
   */
  pickFrameForTime(targetTime) {
    if (this.frames.length === 0) return null;
    let chosen = null;
    for (const entry of this.frames) {
      if (entry.capturedAt <= targetTime) {
        chosen = entry;
      } else {
        const ahead = entry.capturedAt - targetTime;
        if (chosen && ahead <= 8.34 && ahead < targetTime - chosen.capturedAt) return entry;
        break;
      }
    }
    return chosen;
  }

  /**
   * Closes and removes frames older than cutoffTime that have already been displayed.
   * Keeps at least the most recent frame so pauses do not blank the buffer prematurely.
   */
  pruneConsumedFrames(cutoffTime) {
    while (this.frames.length > 1 && this.frames[0].capturedAt < cutoffTime) {
      const stale = this.frames.shift();
      stale?.handle?.close();
    }
  }

  /**
   * Draws black contact-lens iris circles clipped to eyelid polygons directly onto the buffered video frame canvas.
   * Delegates opacity and border transparency fade rendering to IrisEyeRenderer.
   */
  drawMasksOnFrame(masks, width, height, renderOptions) {
    IrisEyeRenderer.drawIrisMasks(this.context, masks, { x: 0, y: 0, width, height }, renderOptions);
  }

  /**
   * Creates the sibling overlay <canvas> inside the video's stacking context so player controls stay on top.
   * Uses pointer-events: none and remains hidden until buffered frames are drawn.
   */
  ensureCanvasOverlay() {
    if (this.canvas || !this.video) return;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('data-iris-shield-video', '');
    canvas.style.cssText = 'position:absolute;pointer-events:none;background:#000;margin:0;padding:0;border:0;max-width:none;max-height:none;display:none;';
    this.video.parentNode?.insertBefore(canvas, this.video.nextSibling);

    this.canvas = canvas;
    this.context = canvas.getContext('2d', { alpha: false });
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.syncCanvasLayout());
      this.resizeObserver.observe(this.video);
    }
  }

  /**
   * Synchronizes the buffered canvas CSS geometry, object-fit, transform, and z-index to the video element.
   * Clips only native browser controls when video.controls is true so custom player overlays stay unobstructed.
   */
  syncCanvasLayout() {
    if (!this.canvas || !this.video?.isConnected) return;
    if (this.canvas.parentNode !== this.video.parentNode) {
      this.video.parentNode?.insertBefore(this.canvas, this.video.nextSibling);
    }
    const cs = getComputedStyle(this.video);
    const st = this.canvas.style;
    st.left = `${this.video.offsetLeft}px`;
    st.top = `${this.video.offsetTop}px`;
    st.width = `${this.video.offsetWidth}px`;
    st.height = `${this.video.offsetHeight}px`;
    st.objectFit = cs.objectFit;
    st.objectPosition = cs.objectPosition;
    st.transform = cs.transform === 'none' ? '' : cs.transform;
    st.transformOrigin = cs.transformOrigin;
    st.borderRadius = cs.borderRadius;
    st.zIndex = cs.zIndex === 'auto' ? '' : cs.zIndex;
    const usesCustomPlayer = typeof this.video.closest === 'function'
      && Boolean(this.video.closest('.html5-video-player, .video-js, .plyr, .jwplayer'));
    st.clipPath = this.video.controls && !usesCustomPlayer ? 'inset(0 0 52px 0)' : 'none';
  }

  /**
   * Reveals the buffered video canvas over the video element.
   * Avoids redundant style mutations when already visible.
   */
  showCanvas() {
    if (!this.canvas || this.isVisibleOnScreen) return;
    this.canvas.style.display = 'block';
    this.isVisibleOnScreen = true;
  }

  /**
   * Hides the buffered video canvas so the underlying native video frame shows directly.
   * Used when buffer sync is disabled, paused, or cleared after seeking.
   */
  hideCanvas() {
    if (!this.canvas || !this.isVisibleOnScreen) return;
    this.canvas.style.display = 'none';
    this.isVisibleOnScreen = false;
  }

  /**
   * Closes buffered ImageBitmaps and hides the sibling canvas while keeping analyzedHistory intact.
   * Used when yielding video surface rendering to an external extension such as SmoothFrames.
   */
  flushFramesOnly() {
    this.capture = null;
    this.lastPainted = null;
    for (const entry of this.frames) {
      entry?.handle?.close();
    }
    this.frames = [];
    this.hideCanvas();
  }

  /**
   * Closes every buffered ImageBitmap and clears history without removing the canvas element.
   * Called on pause, seek, disable, or source change.
   */
  flush() {
    this.flushFramesOnly();
    this.analyzedHistory = [];
    this.handHistory = [];
    this.handCache = null;
  }

  /**
   * Releases all buffered ImageBitmaps, ResizeObserver, and removes the sibling canvas from the DOM.
   * Called when VideoMediaTarget is disposed.
   */
  dispose() {
    this.flush();
    this.surface = this.surfaceContext = null;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.canvas?.remove();
    this.canvas = null;
    this.context = null;
  }
}
