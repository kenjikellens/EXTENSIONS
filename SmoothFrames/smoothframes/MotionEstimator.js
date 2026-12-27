/*
 * SmoothFrames – MotionEstimator.js
 * Voert piramidale bewegingsschatting, lookahead-validatie, bilaterale upsampling,
 * Lucas-Kanade subpixel-verfijning en occlusiedetectie uit.
 */
(() => {
  'use strict';

  class MotionEstimator {
    /**
     * Binds the WebGL2 context, shader registry, and render target pool for optical flow estimation.
     * Owns no GPU resources directly; delegates allocation to RenderTargetPool.
     */
    constructor(gl, shaders, pool) {
      this.gl = gl;
      this.shaders = shaders;
      this.pool = pool;
    }

    /**
     * Executes a single shader pass reading input textures into a target FBO.
     * Binds consecutive texture units and uploads uniform values.
     */
    _pass(progName, target, vals, inputs) {
      const gl = this.gl;
      const prog = this.shaders.get(progName);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
      gl.viewport(0, 0, target.w, target.h);
      gl.useProgram(prog.p);
      inputs.forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });
      this.shaders.setUniforms(prog, vals);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /**
     * Uploads a video element into ring-buffer slotIdx and builds its 5-level luma/gradient pyramid.
     * Populates l2 through l32 targets for the given slot index.
     */
    uploadAndBuildPyramid(slotIdx, video) {
      const gl = this.gl;
      const r = this.pool.res;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, r.video[slotIdx]);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

      this._pass('downGrad', r.l2[slotIdx], { uSrc: 0, uSrcSize: [r.vw, r.vh], uK: 2, uFromRgb: 1 }, [r.video[slotIdx]]);
      this._pass('downGrad', r.l4[slotIdx], { uSrc: 0, uSrcSize: [r.w2, r.h2], uK: 2, uFromRgb: 0 }, [r.l2[slotIdx].tex]);
      this._pass('downGrad', r.l8[slotIdx], { uSrc: 0, uSrcSize: [r.w4, r.h4], uK: 2, uFromRgb: 0 }, [r.l4[slotIdx].tex]);
      this._pass('downGrad', r.l16[slotIdx], { uSrc: 0, uSrcSize: [r.w8, r.h8], uK: 2, uFromRgb: 0 }, [r.l8[slotIdx].tex]);
      this._pass('downGrad', r.l32[slotIdx], { uSrc: 0, uSrcSize: [r.w16, r.h16], uK: 2, uFromRgb: 0 }, [r.l16[slotIdx].tex]);
    }

    /**
     * Runs one hierarchical motion-estimation pass followed by 3x3 vector-median regularization.
     * Writes refined block vectors into regTarget for the current pyramid level.
     */
    _refineLevel(curTex, prevTex, parentTex, tempTex, rawTarget, regTarget, opts) {
      const r = this.pool.res;
      this._pass('meRefine', rawTarget, {
        uCur: 0, uPrev: 1, uParent: 2, uTemp: 3, uLookahead: 4, uCut: 5, uCutLook: 6,
        uSize: opts.size,
        uParentSize: opts.parentSize,
        uTempSize: opts.tempSize,
        uLookSize: [r.m8w, r.m8h],
        uBlock: opts.block,
        uRange: opts.range,
        uStride: opts.stride,
        uParentPacked: opts.parentPacked,
        uTemporal: opts.temporal,
        uUseLookahead: opts.useLookahead || 0,
        uParentCell: 8,
        uParentScale: 2,
        uLookScale: 2,
        uLambda: opts.lambda,
        uCutThr: opts.cutThr ?? 0,
      }, [curTex, prevTex, parentTex, tempTex, r.mv8Look.tex, r.cut.tex, r.cutLook.tex]);

      if (opts.extraReg) {
        this._pass('mvReg', regTarget, {
          uCur: 0, uPrev: 1, uMV: 2,
          uSize: opts.size,
          uMVSize: [rawTarget.w, rawTarget.h],
          uBlock: opts.block,
          uStride: opts.stride,
          uStep: 4,
          uLambda: opts.regLambda,
        }, [curTex, prevTex, rawTarget.tex]);

        this._pass('mvReg', rawTarget, {
          uCur: 0, uPrev: 1, uMV: 2,
          uSize: opts.size,
          uMVSize: [rawTarget.w, rawTarget.h],
          uBlock: opts.block,
          uStride: opts.stride,
          uStep: 2,
          uLambda: opts.regLambda,
        }, [curTex, prevTex, regTarget.tex]);

        this._pass('mvReg', regTarget, {
          uCur: 0, uPrev: 1, uMV: 2,
          uSize: opts.size,
          uMVSize: [rawTarget.w, rawTarget.h],
          uBlock: opts.block,
          uStride: opts.stride,
          uStep: 1,
          uLambda: opts.regLambda,
        }, [curTex, prevTex, rawTarget.tex]);
      } else {
        this._pass('mvReg', regTarget, {
          uCur: 0, uPrev: 1, uMV: 2,
          uSize: opts.size,
          uMVSize: [rawTarget.w, rawTarget.h],
          uBlock: opts.block,
          uStride: opts.stride,
          uStep: 1,
          uLambda: opts.regLambda,
        }, [curTex, prevTex, rawTarget.tex]);
      }
    }

    /**
     * Estimates coarse-to-mid forward motion from curIdx (F1) to lookIdx (F2) into mv8Look.
     * Provides trajectory lookahead candidates when estimating the active [F0, F1] interval.
     */
    estimateLookahead(curIdx, lookIdx, params) {
      const r = this.pool.res;
      const lam = 0.0012 * params.smooth;
      const regLam = 0.006 * Math.max(0.5, params.smooth);

      this._pass('meCoarse', r.mv32, {
        uCur: 0, uPrev: 1, uSize: [r.w32, r.h32], uBlock: 4, uStride: 1, uRange: params.Rc, uLambda: lam,
      }, [r.l32[curIdx].tex, r.l32[lookIdx].tex]);

      this._refineLevel(r.l16[curIdx].tex, r.l16[lookIdx].tex, r.mv32.tex, r.mv32.tex, r.mv16, r.mv16R, {
        size: [r.w16, r.h16], parentSize: [r.m32w, r.m32h], tempSize: [1, 1],
        block: 4, range: params.Rm16, stride: 1, parentPacked: 0, temporal: 0,
        lambda: lam, regLambda: regLam,
      });

      this._refineLevel(r.l8[curIdx].tex, r.l8[lookIdx].tex, r.mv16R.tex, r.mv16R.tex, r.mv8, r.mv8Look, {
        size: [r.w8, r.h8], parentSize: [r.m16w, r.m16h], tempSize: [1, 1],
        block: 4, range: params.Rm8, stride: 1, parentPacked: 1, temporal: 0,
        lambda: lam, regLambda: regLam,
      });

      this._pass('cut', r.cutLook, {
        uCur: 0, uPrev: 1, uMV: 2, uCurRgb: 3, uPrevRgb: 4,
        uSize: [r.w8, r.h8], uMVSize: [r.m8w, r.m8h], uBlock: 4,
      }, [r.l8[curIdx].tex, r.l8[lookIdx].tex, r.mv8Look.tex, r.video[curIdx], r.video[lookIdx]]);
    }

    /**
     * Computes dense subpixel optical flow, occlusion mask, and scene-cut status for [prevIdx, curIdx].
     * Uses temporal history from tempIdx and optional lookahead trajectory from mv8Look.
     */
    estimatePair(curIdx, prevIdx, tempIdx, hasLookahead, params, useTemporal) {
      const r = this.pool.res;
      const lam = 0.0012 * params.smooth;
      const regLam = 0.006 * Math.max(0.5, params.smooth);
      const dirs = params.bidir ? 2 : 1;

      for (let d = 0; d < dirs; d++) {
        const c = d === 0 ? curIdx : prevIdx;
        const q = d === 0 ? prevIdx : curIdx;

        this._pass('meCoarse', r.mv32, {
          uCur: 0, uPrev: 1, uSize: [r.w32, r.h32], uBlock: 4, uStride: 1, uRange: params.Rc, uLambda: lam,
        }, [r.l32[c].tex, r.l32[q].tex]);

        this._refineLevel(r.l16[c].tex, r.l16[q].tex, r.mv32.tex, r.mv32.tex, r.mv16, r.mv16R, {
          size: [r.w16, r.h16], parentSize: [r.m32w, r.m32h], tempSize: [1, 1],
          block: 4, range: params.Rm16, stride: 1, parentPacked: 0, temporal: 0,
          lambda: lam, regLambda: regLam,
        });

        this._refineLevel(r.l8[c].tex, r.l8[q].tex, r.mv16R.tex, r.mv16R.tex, r.mv8, r.mv8R[d], {
          size: [r.w8, r.h8], parentSize: [r.m16w, r.m16h], tempSize: [1, 1],
          block: 4, range: params.Rm8, stride: 1, parentPacked: 1, temporal: 0,
          lambda: lam, regLambda: regLam,
        });

        if (d === 0) {
          this._pass('cut', r.cut, {
            uCur: 0, uPrev: 1, uMV: 2, uCurRgb: 3, uPrevRgb: 4,
            uSize: [r.w8, r.h8], uMVSize: [r.m8w, r.m8h], uBlock: 4,
          }, [r.l8[curIdx].tex, r.l8[prevIdx].tex, r.mv8R[0].tex, r.video[curIdx], r.video[prevIdx]]);
        }

        this._refineLevel(r.l4[c].tex, r.l4[q].tex, r.mv8R[d].tex, r.mv8R[d].tex, r.mv4, r.mv4R, {
          size: [r.w4, r.h4], parentSize: [r.m8w, r.m8h], tempSize: [1, 1],
          block: 4, range: params.Rm4, stride: 1, parentPacked: 1, temporal: 0,
          useLookahead: d === 0 && hasLookahead ? 1 : 0, extraReg: true,
          lambda: lam * 0.85, regLambda: regLam * 0.9, cutThr: params.cutThr,
        });

        this._refineLevel(r.l2[c].tex, r.l2[q].tex, r.mv4R.tex, r.mvF[d][tempIdx].tex, r.mvFRaw, r.mvF[d][curIdx], {
          size: [r.w2, r.h2], parentSize: [r.m4w, r.m4h], tempSize: [r.mfw, r.mfh],
          block: r.bf, range: params.Rf, stride: r.bf > 8 ? 2 : 1,
          parentPacked: 1, temporal: useTemporal && params.temporal ? 1 : 0, extraReg: true,
          lambda: lam * 0.7, regLambda: regLam * 0.85, cutThr: params.cutThr,
        });

        const upScale = r.fullRes ? 2 : 1;
        const lkCur = r.fullRes ? r.video[c] : r.l2[c].tex;
        const lkPrev = r.fullRes ? r.video[q] : r.l2[q].tex;

        this._pass('flowUpsample', r.flowDense[d], {
          uColor: 0, uMV: 1, uSize: [r.fw, r.fh], uMVSize: [r.mfw, r.mfh],
          uBlock: r.bf * upScale, uUpScale: upScale,
        }, [r.video[c], r.mvF[d][curIdx].tex]);

        this._pass('lkRefine', r.flowLK[d], {
          uCur: 0, uPrev: 1, uFlow: 2, uSize: [r.fw, r.fh], uSrcIsRgb: r.fullRes ? 1 : 0,
        }, [lkCur, lkPrev, r.flowDense[d].tex]);

        this._pass('flowMedian', r.flowFinal[d], {
          uColor: 0, uFlow: 1, uSize: [r.fw, r.fh], uStep: r.fullRes ? 2 : 1,
        }, [r.video[c], r.flowLK[d].tex]);

        const steps = r.fullRes ? [6, 4, 2, 1] : [2, 1];
        for (let i = 0; i < steps.length; i++) {
          const src = i % 2 === 0 ? r.flowFinal[d].tex : r.flowLK[d].tex;
          const dst = i % 2 === 0 ? r.flowLK[d] : r.flowFinal[d];
          this._pass('flowSmooth', dst, {
            uColor: 0, uFlow: 1, uSize: [r.fw, r.fh], uStep: steps[i],
          }, [r.video[c], src]);
        }
      }

      if (params.bidir) {
        this._pass('occlusion', r.occMask, {
          uFlowF: 0, uFlowB: 1, uSize: [r.fw, r.fh],
          uOccThr: r.fullRes ? 2.0 : 1.2, uOccSpan: r.fullRes ? 8.0 : 5.0,
        }, [r.flowFinal[0].tex, r.flowFinal[1].tex]);
      }

      this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    }
  }

  (typeof self !== 'undefined' ? self : window).SFMotionEstimator = MotionEstimator;
})();
