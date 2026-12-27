/*
 * SmoothFrames – RenderTargetPool.js
 * Beheert alle WebGL2 textures en framebuffers voor de 3-frame ringbuffer, luma/gradiënt-piramide en dichte flowvelden.
 */
(() => {
  'use strict';

  class RenderTargetPool {
    /**
     * Initializes pool state and probes WebGL2 floating-point FBO support for subpixel flow buffers.
     * Falls back cleanly to packed RGBA8 fixed-point flow targets when float color buffers are unavailable.
     */
    constructor(gl) {
      this.gl = gl;
      this.hasFloat = !!gl.getExtension('EXT_color_buffer_float');
      this.hasFloatLinear = !!gl.getExtension('OES_texture_float_linear');
      this.res = null;
    }

    /**
     * Allocates an immutable 2D texture with the requested internal format and wrap/filter modes.
     * Used for source video frames, pyramid levels, and dense optical flow maps.
     */
    _tex(w, h, internalFmt, linear) {
      const gl = this.gl;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, internalFmt, w, h);
      const f = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }

    /**
     * Creates a framebuffer render target with an optional depth renderbuffer.
     * Throws if framebuffer completeness fails.
     */
    _target(w, h, internalFmt, linear = false, withDepth = false) {
      const gl = this.gl;
      const tex = this._tex(w, h, internalFmt, linear);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      let depth = null;
      if (withDepth) {
        depth = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      }
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error('Framebuffer niet compleet');
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fbo, depth, w, h };
    }

    /**
     * Allocates all 3-frame ring buffers, 5-level luma/gradient pyramids, and dense subpixel flow targets.
     * Releases any prior GPU allocations before recreating resources for the new video dimensions.
     */
    allocate(vw, vh, blockSize, flowResolution = 'auto') {
      const gl = this.gl;
      this.free();
      const bs = [8, 16, 32].includes(blockSize) ? blockSize : 16;
      const bf = bs / 2;

      const w2 = Math.ceil(vw / 2), h2 = Math.ceil(vh / 2);
      const w4 = Math.ceil(w2 / 2), h4 = Math.ceil(h2 / 2);
      const w8 = Math.ceil(w4 / 2), h8 = Math.ceil(h4 / 2);
      const w16 = Math.ceil(w8 / 2), h16 = Math.ceil(h8 / 2);
      const w32 = Math.ceil(w16 / 2), h32 = Math.ceil(h16 / 2);

      const m32w = Math.ceil(w32 / 4), m32h = Math.ceil(h32 / 4);
      const m16w = Math.ceil(w16 / 4), m16h = Math.ceil(h16 / 4);
      const m8w = Math.ceil(w8 / 4), m8h = Math.ceil(h8 / 4);
      const m4w = Math.ceil(w4 / 4), m4h = Math.ceil(h4 / 4);
      const mfw = Math.ceil(w2 / bf), mfh = Math.ceil(h2 / bf);

      const within4K = vw * vh <= 3840 * 2160;
      const fullByDefault = vw <= 1920 || (bs === 8 && vw <= 2560);
      const fullRes = within4K && (flowResolution === 'full' ||
        (flowResolution === 'auto' && fullByDefault));
      const fw = fullRes ? vw : w2;
      const fh = fullRes ? vh : h2;
      const flowDiv = fullRes ? 1 : 2;

      const flowFmt = this.hasFloat ? gl.RGBA16F : gl.RGBA8;
      const allTargets = [];
      const T = (w, h, fmt = gl.RGBA8, linear = false, withDepth = false) => {
        const tgt = this._target(w, h, fmt, linear, withDepth);
        allTargets.push(tgt);
        return tgt;
      };

      const slots = (fn) => [fn(), fn(), fn()];

      this.res = {
        vw, vh, bs, bf, flowResolution, fullRes, fw, fh, flowDiv,
        w2, h2, w4, h4, w8, h8, w16, h16, w32, h32,
        m32w, m32h, m16w, m16h, m8w, m8h, m4w, m4h, mfw, mfh,
        allTargets,
        video: slots(() => this._tex(vw, vh, gl.RGBA8, true)),
        l2: slots(() => T(w2, h2, gl.RGBA8, true)),
        l4: slots(() => T(w4, h4)),
        l8: slots(() => T(w8, h8)),
        l16: slots(() => T(w16, h16)),
        l32: slots(() => T(w32, h32)),
        mv32: T(m32w, m32h),
        mv16: T(m16w, m16h, flowFmt),
        mv16R: T(m16w, m16h, flowFmt),
        mv8: T(m8w, m8h, flowFmt),
        mv8R: [T(m8w, m8h, flowFmt), T(m8w, m8h, flowFmt)],
        mv8Look: T(m8w, m8h, flowFmt),
        mv4: T(m4w, m4h, flowFmt),
        mv4R: T(m4w, m4h, flowFmt),
        mvFRaw: T(mfw, mfh, flowFmt),
        mvF: [
          slots(() => T(mfw, mfh, flowFmt)),
          slots(() => T(mfw, mfh, flowFmt)),
        ],
        flowDense: [T(fw, fh, flowFmt), T(fw, fh, flowFmt)],
        flowLK: [T(fw, fh, flowFmt), T(fw, fh, flowFmt)],
        flowFinal: [T(fw, fh, flowFmt), T(fw, fh, flowFmt)],
        occMask: T(fw, fh, gl.RGBA8),
        flowAlphaRaw: T(w2, h2, flowFmt, false, true),
        flowAlphaA: T(w2, h2, flowFmt),
        flowAlphaB: T(w2, h2, flowFmt),
        errAlphaA: T(w2, h2, gl.RGBA8, true),
        errAlphaB: T(w2, h2, gl.RGBA8, true),
        cut: T(1, 1, gl.RGBA8),
        cutLook: T(1, 1, gl.RGBA8),
      };
      gl.bindTexture(gl.TEXTURE_2D, null);
      return this.res;
    }

    /**
     * Deletes all allocated video textures, render-target textures, FBOs, and depth renderbuffers.
     * Safe to invoke repeatedly during resize or teardown.
     */
    free() {
      const gl = this.gl;
      const r = this.res;
      if (!r) return;
      for (const t of r.video) gl.deleteTexture(t);
      for (const t of r.allTargets) {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fbo);
        if (t.depth) gl.deleteRenderbuffer(t.depth);
      }
      this.res = null;
    }
  }

  (typeof self !== 'undefined' ? self : window).SFRenderTargetPool = RenderTargetPool;
})();
