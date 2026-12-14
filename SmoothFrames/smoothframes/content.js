/*
 * SmoothFrames – content.js
 * Zoekt <video>-elementen, legt er een WebGL-canvas overheen en toont daar
 * de geïnterpoleerde frames. De originele video blijft gewoon afspelen
 * (geluid, buffer, controls), alleen het beeld wordt vervangen.
 *
 * Timing: we tonen steeds het interval tussen frame N en N+1 nadat N+1 binnen
 * is. Het beeld loopt daardoor ongeveer 1 frame (~20-40 ms) achter op het geluid.
 */
(() => {
  'use strict';
  if (window.__smoothFramesLoaded) return;
  window.__smoothFramesLoaded = true;
  if (typeof SFEngine === 'undefined') return;
  if (!('requestVideoFrameCallback' in HTMLVideoElement.prototype)) return;

  if (typeof SF === 'undefined') return;
  const DEFAULTS = SF.DEFAULTS;
  let settings = { ...DEFAULTS };
  let eff = SF.effective(settings);
  let engineParams = SF.toEngineParams(eff);

  const hosts = [location.hostname];
  try {
    for (const o of location.ancestorOrigins || []) hosts.push(new URL(o).hostname);
  } catch (e) { /* ignore */ }

  const isOn = () => settings.enabled && !hosts.some((h) => settings.disabledHosts.includes(h));
  const mult = () => (settings.mode === 'auto' ? 0 : parseInt(settings.mode, 10) || 2);

  /* ---------- schermfrequentie meten ---------- */
  let refreshHz = 60;
  let measuring = false;
  function measureRefresh() {
    if (measuring) return;
    measuring = true;
    const ds = [];
    let last = 0;
    const step = (t) => {
      if (last) ds.push(t - last);
      last = t;
      if (ds.length < 50) { requestAnimationFrame(step); return; }
      ds.sort((a, b) => a - b);
      const q = ds[ds.length >> 2]; // 25e percentiel: robuust tegen gemiste frames
      if (q > 2 && q < 40) refreshHz = Math.round(1000 / q);
      measuring = false;
    };
    requestAnimationFrame(step);
  }

  measureRefresh();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) measureRefresh(); });

  /* ---------- sessie per video ---------- */
  const sessions = new WeakMap();
  const live = new Set();

  class Session {
    constructor(video) {
      this.v = video;
      this.engine = null;
      this.canvas = null;
      this.badge = null;
      this.badgeTimer = 0;
      this.engaged = false;
      this.failed = false;
      this.lastMT = -1;
      this.fd = 0;
      this.badFdCount = 0;
      this.t0 = 0;
      this.lastA = -1;
      this.dirty = true;
      this.rafId = 0;
      this.vw = 0;
      this.vh = 0;
      this.bs = 0;
      this.layoutTick = 0;
      this.fps = 0;
      this.onFrame = this.onFrame.bind(this);
      this.onRaf = this.onRaf.bind(this);
      this.ro = null;
    }

    start() {
      this.v.requestVideoFrameCallback(this.onFrame);
      this.v.addEventListener('loadstart', () => { this.failed = false; this.lastMT = -1; this.fd = 0; });
    }

    shouldEngage() {
      const v = this.v;
      if (this.failed || !isOn() || !this.fd) return false;
      if (v.mediaKeys) return false;                         // DRM (Netflix e.d.): niet leesbaar
      if (!v.videoWidth || v.readyState < 2) return false;
      if (document.pictureInPictureElement === v) return false;
      if (v.clientWidth < 320 || v.clientHeight < 180) return false;
      return this.fps * 1.2 < refreshHz;                     // 60 fps op 60 Hz: niets te winnen
    }

    /**
     * Handles each decoded video frame callback, tracks frame cadence, and pushes frames to SFEngine.
     * Adapts cleanly to framerate changes without letting isolated dropped frames corrupt frame duration.
     */
    onFrame(now, meta) {
      const v = this.v;
      v.requestVideoFrameCallback(this.onFrame);
      if (!v.isConnected) { this.disengage(); return; }

      const rate = v.playbackRate || 1;
      const md = meta.mediaTime - this.lastMT;
      const normal = this.lastMT >= 0 && md > 0 && md < 0.25;
      this.lastMT = meta.mediaTime;
      let dropped = false;
      if (normal) {
        const fd = (md / rate) * 1000;
        dropped = this.fd > 0 && fd > this.fd * 1.6;
        if (!this.fd || (fd > this.fd * 0.55 && fd < this.fd * 1.55)) {
          this.fd = this.fd ? this.fd * 0.85 + fd * 0.15 : fd;
          this.badFdCount = 0;
        } else if (++this.badFdCount >= 4) {
          this.fd = fd;
          this.badFdCount = 0;
          dropped = false;
        }
      }
      this.fps = this.fd ? 1000 / this.fd : 0;

      const want = this.shouldEngage();
      if (want && !this.engaged) this.engage();
      else if (!want && this.engaged) this.disengage();
      if (!this.engaged) return;

      try {
        this.feed(normal, now, dropped);
      } catch (e) {
        this.fail(e);
      }
    }

    /**
     * Uploads the current video frame to SFEngine and locks display phase t0 to minimize cadence jitter.
     * Keeps the ring buffer active on isolated dropped frames and only resets on seeks or resolution changes.
     */
    feed(normal, now, dropped) {
      const v = this.v;
      const e = this.engine;
      let ok = normal;
      if (v.videoWidth !== this.vw || v.videoHeight !== this.vh || this.bs !== engineParams.blockSize) {
        this.vw = v.videoWidth;
        this.vh = v.videoHeight;
        this.bs = engineParams.blockSize;
        e.setup(this.vw, this.vh, this.bs);
        ok = false;
      }
      e.setParams(engineParams);
      const s = Math.min(1, eff.maxCanvas / this.vw);
      e.setCanvasSize(Math.round(this.vw * s), Math.round(this.vh * s));

      const active = e.push(v, ok, !dropped);
      if (!active) {
        this.t0 = now - 2 * this.fd;     // toon meteen het gebufferde echte frame tijdens opstart/seek
      } else if (this.t0 < now - 1.5 * this.fd) {
        this.t0 = now;
      } else {
        // fasevergrendeling: vlakt jitter uit zonder grote fase-afwijking op te bouwen
        const pred = this.t0 + this.fd;
        const err = now - pred;
        this.t0 = Math.abs(err) > this.fd * 0.28 ? now : pred + 0.22 * err;
      }
      this.dirty = true;
    }

    onRaf(t) {
      if (!this.engaged) return;
      this.rafId = requestAnimationFrame(this.onRaf);
      if (++this.layoutTick % 20 === 0) this.syncLayout();
      if (!this.fd || !this.engine || !this.engine.res) return;

      let a = (t - this.t0) / this.fd;
      a = a < 0 ? 0 : a > 1 ? 1 : a;
      const m = mult();
      if (m) a = Math.round(a * m) / m;
      if (!this.dirty && a === this.lastA) return;
      try {
        this.engine.draw(a);
      } catch (e) {
        this.fail(e);
        return;
      }
      this.lastA = a;
      this.dirty = false;
    }

    createOverlay() {
      const v = this.v;
      const c = document.createElement('canvas');
      c.setAttribute('data-smoothframes', '');
      Object.assign(c.style, {
        position: 'absolute',
        pointerEvents: 'none',
        background: '#000',
        margin: '0',
        padding: '0',
        border: '0',
        maxWidth: 'none',
        maxHeight: 'none',
      });
      v.parentNode.insertBefore(c, v.nextSibling);
      this.canvas = c;
      this.engine = new SFEngine(c);
      c.addEventListener('webglcontextlost', () => this.fail(new Error('WebGL-context verloren')));

      const b = document.createElement('div');
      b.setAttribute('data-smoothframes-badge', '');
      Object.assign(b.style, {
        position: 'absolute',
        pointerEvents: 'none',
        font: '600 12px/1 system-ui, sans-serif',
        color: '#fff',
        background: 'rgba(20,20,20,.72)',
        padding: '5px 8px',
        borderRadius: '6px',
        transition: 'opacity .4s',
        opacity: '0',
      });
      v.parentNode.insertBefore(b, c.nextSibling);
      this.badge = b;

      if (typeof ResizeObserver !== 'undefined') {
        this.ro = new ResizeObserver(() => this.syncLayout());
        this.ro.observe(v);
      }
    }

    syncLayout() {
      const v = this.v;
      const c = this.canvas;
      if (!c || !v.isConnected) return;
      if (c.parentNode !== v.parentNode) {
        v.parentNode.insertBefore(c, v.nextSibling);
        if (this.badge) v.parentNode.insertBefore(this.badge, c.nextSibling);
      }
      const cs = getComputedStyle(v);
      const st = c.style;
      st.left = v.offsetLeft + 'px';
      st.top = v.offsetTop + 'px';
      st.width = v.offsetWidth + 'px';
      st.height = v.offsetHeight + 'px';
      st.objectFit = cs.objectFit;
      st.objectPosition = cs.objectPosition;
      st.transform = cs.transform === 'none' ? '' : cs.transform;
      st.transformOrigin = cs.transformOrigin;
      st.borderRadius = cs.borderRadius;
      const z = cs.zIndex === 'auto' ? '' : cs.zIndex;
      st.zIndex = z;
      // Native browserbediening zit in de video zelf: laat onderaan een strook vrij
      st.clipPath = v.controls ? 'inset(0 0 52px 0)' : 'none';
      if (this.badge) {
        this.badge.style.left = v.offsetLeft + 10 + 'px';
        this.badge.style.top = v.offsetTop + 10 + 'px';
        this.badge.style.zIndex = z;
      }
    }

    flashBadge() {
      if (!this.badge) return;
      if (!settings.showBadge) { this.badge.style.opacity = '0'; return; }
      const m = mult();
      const out = m ? Math.min(Math.round(this.fps * m), refreshHz) : refreshHz;
      this.badge.textContent = `SmoothFrames  ${Math.round(this.fps)} → ${out} fps`;
      this.badge.style.opacity = '1';
      clearTimeout(this.badgeTimer);
      this.badgeTimer = setTimeout(() => { if (this.badge) this.badge.style.opacity = '0'; }, 3500);
    }

    engage() {
      if (this.engaged) return;
      try {
        if (!this.canvas) this.createOverlay();
        this.canvas.style.display = 'block';
        this.engaged = true;
        this.vw = this.vh = 0;
        this.lastA = -1;
        this.dirty = true;
        this.syncLayout();
        this.flashBadge();
        cancelAnimationFrame(this.rafId);
        this.rafId = requestAnimationFrame(this.onRaf);
      } catch (e) {
        this.fail(e);
      }
    }

    disengage() {
      if (!this.engaged) return;
      this.engaged = false;
      cancelAnimationFrame(this.rafId);
      if (this.canvas) this.canvas.style.display = 'none';
      if (this.badge) this.badge.style.opacity = '0';
    }

    fail(e) {
      console.warn('[SmoothFrames] uitgeschakeld voor deze video:', e && e.message ? e.message : e);
      this.failed = true;
      this.disengage();
      this.destroy();
    }

    destroy() {
      cancelAnimationFrame(this.rafId);
      if (this.ro) { this.ro.disconnect(); this.ro = null; }
      if (this.engine) { this.engine.destroy(); this.engine = null; }
      if (this.canvas) { this.canvas.remove(); this.canvas = null; }
      if (this.badge) { this.badge.remove(); this.badge = null; }
      this.engaged = false;
    }
  }

  /* ---------- video's zoeken ---------- */
  function track(v) {
    if (sessions.has(v)) return;
    const s = new Session(v);
    sessions.set(v, s);
    live.add(s);
    s.start();
  }

  function scan(root) {
    if (root.tagName === 'VIDEO') track(root);
    if (root.querySelectorAll) root.querySelectorAll('video').forEach(track);
  }

  new MutationObserver((muts) => {
    for (const m of muts) {
      m.addedNodes.forEach((n) => { if (n.nodeType === 1) scan(n); });
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
  scan(document);
  setInterval(() => {
    scan(document);
    for (const s of live) {
      if (!s.v.isConnected) { s.destroy(); live.delete(s); }
    }
  }, 3000);

  /* ---------- instellingen ---------- */
  function refreshDerived() {
    eff = SF.effective(settings);
    engineParams = SF.toEngineParams(eff);
  }

  function applySettings() {
    for (const s of live) {
      if (!isOn()) s.disengage();
      else if (s.engaged) s.flashBadge();
    }
  }

  try {
    chrome.storage.sync.get(SF.DEFAULTS, (stored) => {
      settings = { ...DEFAULTS, ...stored };
      refreshDerived();
      applySettings();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      for (const k in changes) settings[k] = changes[k].newValue;
      refreshDerived();
      applySettings();
    });
  } catch (e) { /* buiten extensiecontext: standaardinstellingen */ }
})();
