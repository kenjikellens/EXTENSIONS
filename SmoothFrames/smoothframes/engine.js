/*
 * SmoothFrames – engine.js (v4)
 * Facade rond ShaderRegistry, RenderTargetPool, MotionEstimator en FrameSynthesizer.
 * Beheert de 3-frame lookahead ringbuffer voor vloeiende dichte subpixel optical flow.
 */
(() => {
  'use strict';

  const DEFAULT_PARAMS = {
    Rc: 8, Rm16: 2, Rm8: 4, Rm4: 4, Rf: 4, blockSize: 16, flowResolution: 'auto', bidir: true, temporal: true,
    lookahead: true, smooth: 1.2, fbLo: 0.08, fbHi: 0.25, fbBlend: 0.20, cutThr: 0.10,
  };

  class SFEngine {
    /**
     * Initializes the WebGL2 context and composes ShaderRegistry, RenderTargetPool, MotionEstimator, and FrameSynthesizer.
     * Attached to the overlay canvas created by a video Session.
     */
    constructor(canvas) {
      const gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
      });
      if (!gl) throw new Error('WebGL2 is niet beschikbaar');
      this.gl = gl;
      this.canvas = canvas;
      this.pool = new SFRenderTargetPool(gl);
      this.shaders = new SFShaderRegistry(gl, this.pool.hasFloat);
      this.estimator = new SFMotionEstimator(gl, this.shaders, this.pool);
      this.synthesizer = new SFFrameSynthesizer(gl, this.shaders, this.pool);
      this.vao = gl.createVertexArray();

      this.params = { ...DEFAULT_PARAMS };
      this.reset();

      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
    }

    /**
     * Exposes allocated GPU resources descriptor for compatibility checks in Session.onRaf.
     * Returns null before setup() or after destroy().
     */
    get res() {
      return this.pool.res;
    }

    /**
     * Updates active optical flow and synthesis parameters without reallocating GPU resources.
     * Merges provided overrides with engine defaults.
     */
    setParams(p) {
      const next = { ...DEFAULT_PARAMS, ...p };
      if (next.lookahead !== this.params.lookahead || next.bidir !== this.params.bidir) {
        this.reset();
      }
      this.params = next;
    }

    /**
     * Allocates GPU buffers for the given video dimensions and block granularity and resets ring-buffer indices.
     * Clears any prior frame history so the next push starts cleanly.
     */
    setup(vw, vh, blockSize, flowResolution = 'auto') {
      this.pool.allocate(vw, vh, blockSize, flowResolution);
      this.reset();
    }

    reset() {
      this.head = 0;
      this.filled = 0;
      this.prevIdx = 0;
      this.curIdx = 0;
      this.holding = true;
    }

    /**
     * Updates the WebGL canvas backing dimensions only when width or height changed.
     * Avoids unnecessary framebuffer clears between animation frames.
     */
    setCanvasSize(w, h) {
      if (this.canvas.width !== w) this.canvas.width = w;
      if (this.canvas.height !== h) this.canvas.height = h;
    }

    /**
     * Uploads a new video frame into the 3-frame ring buffer and estimates dense subpixel optical flow.
     * A discontinuity starts a fresh interval and invalidates the old motion vectors.
     */
    push(video, continuous = true) {
      const gl = this.gl;
      const P = this.params;
      gl.bindVertexArray(this.vao);

      if (!continuous || this.filled === 0) {
        this.reset();
        this.filled = 1;
        this.estimator.uploadAndBuildPyramid(0, video);
        return false;
      }

      this.head = (this.head + 1) % 3;
      this.filled = Math.min(this.filled + 1, 3);
      this.estimator.uploadAndBuildPyramid(this.head, video);

      const temporalHint = !this.holding && P.temporal;
      if (P.lookahead) {
        if (this.filled < 3) return false;
        const f0 = (this.head + 1) % 3;
        const f1 = (this.head + 2) % 3;
        const f2 = this.head;
        this.prevIdx = f0;
        this.curIdx = f1;
        this.holding = false;
        this.estimator.estimateLookahead(f1, f2, P);
        this.estimator.estimatePair(f1, f0, f0, true, P, temporalHint);
        return true;
      }

      const prev = (this.head + 2) % 3;
      const cur = this.head;
      this.prevIdx = prev;
      this.curIdx = cur;
      this.holding = false;
      this.estimator.estimatePair(cur, prev, prev, false, P, temporalHint);
      return true;
    }

    /**
     * Renders the interpolated frame at normalized timestamp alpha (0 = prev, 1 = cur) onto the canvas.
     * Uses dense subpixel flow fields, occlusion masks, and foreground projection.
     */
    draw(alpha) {
      if (!this.pool.res) return;
      this.gl.bindVertexArray(this.vao);
      const a = this.holding ? 1.0 : alpha;
      this.synthesizer.render(
        this.prevIdx,
        this.curIdx,
        a,
        this.canvas.width,
        this.canvas.height,
        this.params
      );
    }

    /**
     * Frees all GPU buffers, shader programs, and vertex arrays, then releases the WebGL2 context.
     * Called when a video element is removed or interpolation fails.
     */
    destroy() {
      try {
        this.pool.free();
        this.shaders.destroy();
        this.gl.deleteVertexArray(this.vao);
      } catch (e) { /* ignore */ }
      const ext = this.gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    }
  }

  (typeof self !== 'undefined' ? self : window).SFEngine = SFEngine;
})();
