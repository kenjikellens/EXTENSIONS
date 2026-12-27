/*
 * SmoothFrames – FrameSynthesizer.js
 * Tekent het geïnterpoleerde eindbeeld met dichte subpixel flow en occlusie-bescherming.
 */
(() => {
  'use strict';

  class FrameSynthesizer {
    /**
     * Binds the WebGL2 context, shader registry, and render target pool for frame synthesis.
     * Renders directly into the display canvas framebuffer.
     */
    constructor(gl, shaders, pool) {
      this.gl = gl;
      this.shaders = shaders;
      this.pool = pool;
    }

    /**
     * Synthesizes and draws the interpolated frame between prevIdx and curIdx at timestamp alpha.
     * Uses dense subpixel flow fields and uses original pixels where the match is unreliable.
     */
    render(prevIdx, curIdx, alpha, canvasW, canvasH, params) {
      const gl = this.gl;
      const r = this.pool.res;
      const both = params.bidir ? 1 : 0;

      const prog = this.shaders.get('synth');
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvasW, canvasH);
      gl.useProgram(prog.p);

      const inputs = [
        r.video[prevIdx],
        r.video[curIdx],
        r.flowFinal[0].tex,
        (both ? r.flowFinal[1] : r.flowFinal[0]).tex,
        r.occMask.tex,
        r.cut.tex,
      ];
      inputs.forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });

      this.shaders.setUniforms(prog, {
        uPrev: 0, uCur: 1, uFlowF: 2, uFlowB: 3, uOcc: 4, uCut: 5,
        uVideoSize: [r.vw, r.vh],
        uCanvasSize: [canvasW, canvasH],
        uFlowSize: [r.fw, r.fh],
        uFlowDiv: r.flowDiv,
        uAlpha: alpha,
        uFbLo: params.fbLo,
        uFbHi: params.fbHi,
        uFbBlend: params.fbBlend,
        uCutThr: params.cutThr,
        uBoth: both,
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  (typeof self !== 'undefined' ? self : window).SFFrameSynthesizer = FrameSynthesizer;
})();
