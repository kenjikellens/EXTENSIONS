/*
 * SmoothFrames – FrameSynthesizer.js
 * Projecteert het bewegingsveld glad vooruit naar tijdstip alpha en tekent het eindbeeld via OBMC.
 */
(() => {
  'use strict';

  class FrameSynthesizer {
    /**
     * Binds the WebGL2 context, shader registry, and render target pool for AviSynth-style OBMC synthesis.
     * Renders flow projection, confidence smoothing, and final overlapped compensation onto the canvas.
     */
    constructor(gl, shaders, pool) {
      this.gl = gl;
      this.shaders = shaders;
      this.pool = pool;
    }

    /**
     * Runs a fullscreen shader pass into target FBO (or screen when target is null).
     * Binds textures to sequential texture units and uploads uniform values.
     */
    _pass(progName, target, vals, inputs, w = 0, h = 0) {
      const gl = this.gl;
      const prog = this.shaders.get(progName);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
      gl.viewport(0, 0, target ? target.w : w, target ? target.h : h);
      gl.useProgram(prog.p);
      inputs.forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });
      this.shaders.setUniforms(prog, vals);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /**
     * Forward-splats bidirectional dense flow onto a half-res grid, inpaints gaps, and lightly smooths.
     * Produces a crisp edge-preserving flowAlphaA field and spatially feathered errAlphaB confidence map.
     */
    _prepareAlphaFields(prevIdx, curIdx, alpha, both) {
      const gl = this.gl;
      const r = this.pool.res;
      const count = r.w2 * r.h2;
      const splat = this.shaders.get('flowSplat');
      const srcStep = r.fullRes ? 2.0 : 1.0;

      gl.bindFramebuffer(gl.FRAMEBUFFER, r.flowAlphaRaw.fbo);
      gl.viewport(0, 0, r.w2, r.h2);
      if (this.pool.hasFloat) gl.clearColor(-8192, -8192, 0, 1);
      else gl.clearColor(0, 0, 0, 0);
      gl.clearDepth(1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.useProgram(splat.p);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, r.flowFinal[0].tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, r.occMask.tex);
      this.shaders.setUniforms(splat, {
        uFlow: 0, uOcc: 1, uFlowSize: [r.fw, r.fh], uGridSize: [r.w2, r.h2],
        uVideoSize: [r.vw, r.vh], uFlowDiv: r.flowDiv, uSrcStep: srcStep,
        uShiftScale: 1 - alpha, uSign: 1.0, uDepthBias: 0.0, uHasOcc: both, uOccCh: 0,
      });
      gl.drawArrays(gl.POINTS, 0, count);

      if (both) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, r.flowFinal[1].tex);
        this.shaders.setUniforms(splat, {
          uFlow: 0, uOcc: 1, uFlowSize: [r.fw, r.fh], uGridSize: [r.w2, r.h2],
          uVideoSize: [r.vw, r.vh], uFlowDiv: r.flowDiv, uSrcStep: srcStep,
          uShiftScale: alpha, uSign: -1.0, uDepthBias: 0.40, uHasOcc: 1, uOccCh: 1,
        });
        gl.drawArrays(gl.POINTS, 0, count);
      }
      gl.disable(gl.DEPTH_TEST);

      this._pass('alphaInpaint', r.flowAlphaB, {
        uProj: 0, uFallback: 1, uProjSize: [r.w2, r.h2], uFlowSize: [r.fw, r.fh], uFlowDiv: r.flowDiv,
      }, [r.flowAlphaRaw.tex, r.flowFinal[0].tex]);

      this._pass('alphaSmooth', r.flowAlphaA, {
        uFlow: 0, uSize: [r.w2, r.h2],
      }, [r.flowAlphaB.tex]);

      this._pass('alphaConf', r.errAlphaA, {
        uPrev: 0, uCur: 1, uFlowAlpha: 2, uOcc: 3,
        uVideoSize: [r.vw, r.vh], uProjSize: [r.w2, r.h2], uFlowSize: [r.fw, r.fh],
        uFlowDiv: r.flowDiv, uAlpha: alpha, uBoth: both,
      }, [r.video[prevIdx], r.video[curIdx], r.flowAlphaA.tex, r.occMask.tex]);

      this._pass('confBlur', r.errAlphaB, {
        uConf: 0, uSize: [r.w2, r.h2],
      }, [r.errAlphaA.tex]);
    }

    /**
     * Synthesizes and draws the interpolated frame between prevIdx and curIdx at timestamp alpha.
     * Uses half-res projected flow, spatially feathered confidence, and local pixel verification.
     */
    render(prevIdx, curIdx, alpha, canvasW, canvasH, params) {
      const r = this.pool.res;
      const both = params.bidir ? 1 : 0;

      if (alpha > 0 && alpha < 1) {
        this._prepareAlphaFields(prevIdx, curIdx, alpha, both);
      }

      this._pass('synth', null, {
        uPrev: 0, uCur: 1, uFlowAlpha: 2, uErrAlpha: 3, uCut: 4,
        uVideoSize: [r.vw, r.vh],
        uCanvasSize: [canvasW, canvasH],
        uProjSize: [r.w2, r.h2],
        uAlpha: alpha,
        uFbLo: params.fbLo,
        uFbHi: params.fbHi,
        uFbBlend: params.fbBlend,
        uCutThr: params.cutThr,
      }, [r.video[prevIdx], r.video[curIdx], r.flowAlphaA.tex, r.errAlphaB.tex, r.cut.tex], canvasW, canvasH);
    }
  }

  (typeof self !== 'undefined' ? self : window).SFFrameSynthesizer = FrameSynthesizer;
})();
