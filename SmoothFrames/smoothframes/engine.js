/*
 * SmoothFrames – engine.js (v2)
 * Klassieke bewegingsinterpolatie (geen AI) in WebGL2:
 *   1. luma-piramide: 1/2, 1/8 en 1/32 resolutie
 *   2. bewegingsschatting grof (1/32, volledige zoekactie) -> midden (1/8) -> fijn (1/2),
 *      elk niveau start met de vectoren van de buren + het vorige frame en verfijnt lokaal
 *   3. dit gebeurt in twee richtingen (huidig->vorig en vorig->huidig)
 *   4. per beeldpunt: kies de beste vector uit beide velden (ook "geprojecteerd"),
 *      verschuif vorig + huidig frame naar tijdstip alpha en meng ze
 *   5. slechte match -> geleidelijk terug naar het originele frame; scènewissel -> frame herhalen
 */
(() => {
  'use strict';

  const VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 outColor;
`;

  const PACK = `
vec4 pack2(ivec2 v) {
  ivec2 u = clamp(v, ivec2(-32000), ivec2(32000)) + 32768;
  return vec4(float(u.x >> 8), float(u.x & 255), float(u.y >> 8), float(u.y & 255)) / 255.0;
}
ivec2 unpack2(vec4 c) {
  ivec4 b = ivec4(floor(c * 255.0 + 0.5));
  return ivec2(((b.x << 8) | b.y) - 32768, ((b.z << 8) | b.w) - 32768);
}
`;

  // Downscale + luma (k x k gemiddelde)
  const FS_DOWN = HEAD + `
uniform sampler2D uSrc;
uniform ivec2 uSrcSize;
uniform int uK;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * uK;
  float s = 0.0;
  for (int y = 0; y < uK; y++) {
    for (int x = 0; x < uK; x++) {
      ivec2 q = min(p + ivec2(x, y), uSrcSize - 1);
      s += dot(texelFetch(uSrc, q, 0).rgb, vec3(0.299, 0.587, 0.114));
    }
  }
  s /= float(uK * uK);
  outColor = vec4(s, s, s, 1.0);
}`;

  // Grove schatting: volledige zoekactie. b-kanaal = gemiddelde matchfout (voor scènewissel).
  const FS_ME_C = HEAD + `
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform ivec2 uSize;
uniform int uBlock;
uniform int uRange;
uniform float uLambda;
float lc(ivec2 p) { return texelFetch(uCur,  clamp(p, ivec2(0), uSize - 1), 0).r; }
float lp(ivec2 p) { return texelFetch(uPrev, clamp(p, ivec2(0), uSize - 1), 0).r; }
void main() {
  ivec2 o0 = ivec2(gl_FragCoord.xy) * uBlock;
  float best = 1e9;
  float bsad = 0.0;
  ivec2 bv = ivec2(0);
  for (int dy = -uRange; dy <= uRange; dy++) {
    for (int dx = -uRange; dx <= uRange; dx++) {
      float sad = 0.0;
      for (int y = 0; y < uBlock; y++) {
        for (int x = 0; x < uBlock; x++) {
          ivec2 p = o0 + ivec2(x, y);
          sad += abs(lc(p) - lp(p + ivec2(dx, dy)));
        }
      }
      float cost = sad + uLambda * float(abs(dx) + abs(dy));
      if (cost < best) { best = cost; bsad = sad; bv = ivec2(dx, dy); }
    }
  }
  float mean = bsad / float(uBlock * uBlock);
  outColor = vec4((vec2(bv) + 128.0) / 255.0, min(mean * 4.0, 1.0), 1.0);
}`;

  // Midden/fijn: kandidaten (buren van het hogere niveau, nul, vorig frame) + lokale verfijning
  const FS_ME_H = HEAD + PACK + `
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform sampler2D uParent;
uniform sampler2D uTemp;
uniform ivec2 uSize;
uniform ivec2 uParentSize;
uniform ivec2 uTempSize;
uniform int uBlock;
uniform int uRange;
uniform int uStride;
uniform int uOutPack;
uniform int uTemporal;
uniform float uParentCell;
uniform float uParentScale;
uniform float uLambda;
float lc(ivec2 p) { return texelFetch(uCur,  clamp(p, ivec2(0), uSize - 1), 0).r; }
float lp(ivec2 p) { return texelFetch(uPrev, clamp(p, ivec2(0), uSize - 1), 0).r; }
float sadAt(ivec2 o0, ivec2 v) {
  float s = 0.0;
  for (int y = 0; y < uBlock; y += uStride) {
    for (int x = 0; x < uBlock; x += uStride) {
      ivec2 p = o0 + ivec2(x, y);
      s += abs(lc(p) - lp(p + v));
    }
  }
  return s;
}
ivec2 parentVec(ivec2 c) {
  c = clamp(c, ivec2(0), uParentSize - 1);
  vec2 d = texelFetch(uParent, c, 0).rg * 255.0 - 128.0;
  return ivec2(floor(d * uParentScale + 0.5));
}
void consider(ivec2 o0, ivec2 v, ivec2 ref, float lam, inout float best, inout ivec2 bc) {
  float c = sadAt(o0, v) + lam * float(abs(v.x - ref.x) + abs(v.y - ref.y));
  if (c < best) { best = c; bc = v; }
}
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy);
  ivec2 o0 = b * uBlock;
  vec2 ctr = vec2(o0) + 0.5 * float(uBlock);
  vec2 q = ctr / uParentCell - 0.5;
  ivec2 i0 = ivec2(floor(q));
  ivec2 near = parentVec(ivec2(floor(ctr / uParentCell)));
  int per = (uBlock + uStride - 1) / uStride;
  float lam = uLambda * float(per * per) / 16.0;

  float best = 1e9;
  ivec2 bc = near;
  consider(o0, near, near, lam, best, bc);
  consider(o0, parentVec(i0), near, lam, best, bc);
  consider(o0, parentVec(i0 + ivec2(1, 0)), near, lam, best, bc);
  consider(o0, parentVec(i0 + ivec2(0, 1)), near, lam, best, bc);
  consider(o0, parentVec(i0 + ivec2(1, 1)), near, lam, best, bc);
  consider(o0, ivec2(0), near, lam, best, bc);
  if (uTemporal == 1) {
    ivec2 tv = unpack2(texelFetch(uTemp, clamp(b, ivec2(0), uTempSize - 1), 0));
    consider(o0, tv, near, lam, best, bc);
  }

  ivec2 base = bc;
  for (int dy = -uRange; dy <= uRange; dy++) {
    for (int dx = -uRange; dx <= uRange; dx++) {
      if (dx == 0 && dy == 0) continue;
      consider(o0, base + ivec2(dx, dy), near, lam, best, bc);
    }
  }

  if (uOutPack == 1) {
    outColor = pack2(bc);
  } else {
    outColor = vec4((vec2(clamp(bc, ivec2(-127), ivec2(127))) + 128.0) / 255.0, 0.0, 1.0);
  }
}`;

  // Gemiddelde matchfout van het grove veld -> 1x1 (scènewissel-detectie)
  const FS_CUT = HEAD + `
uniform sampler2D uMV;
uniform ivec2 uSize;
void main() {
  float s = 0.0;
  for (int y = 0; y < uSize.y; y++) {
    for (int x = 0; x < uSize.x; x++) {
      s += texelFetch(uMV, ivec2(x, y), 0).b;
    }
  }
  outColor = vec4(s / float(uSize.x * uSize.y), 0.0, 0.0, 1.0);
}`;

  // Eindbeeld: bewegingsgecompenseerde menging op tijdstip alpha
  const FS_OUT = HEAD + PACK + `
uniform sampler2D uPrev;
uniform sampler2D uCur;
uniform sampler2D uMVF;
uniform sampler2D uMVB;
uniform sampler2D uCut;
uniform vec2 uVideoSize;
uniform vec2 uCanvasSize;
uniform ivec2 uMVSize;
uniform float uAlpha;
uniform float uCell;
uniform float uFbLo;
uniform float uFbHi;
uniform float uFbBlend;
uniform float uCutThr;
uniform int uBoth;

vec2 decF(ivec2 c) {
  c = clamp(c, ivec2(0), uMVSize - 1);
  return vec2(unpack2(texelFetch(uMVF, c, 0))) * 2.0;
}
vec2 decB(ivec2 c) {
  c = clamp(c, ivec2(0), uMVSize - 1);
  return vec2(unpack2(texelFetch(uMVB, c, 0))) * 2.0;
}
float df(vec3 a, vec3 b) {
  vec3 d = abs(a - b);
  return (d.r + d.g + d.b) * (1.0 / 3.0);
}
void tryPos(vec2 pP, vec2 pC, float a, vec2 sz, float bias, inout float bestErr, inout vec3 bestCol) {
  vec3 P = texture(uPrev, pP / sz).rgb;
  vec3 C = texture(uCur, pC / sz).rgb;
  float e = df(P, C) + bias;
  if (e < bestErr) { bestErr = e; bestCol = mix(P, C, a); }
}
void main() {
  vec2 uv = gl_FragCoord.xy / uCanvasSize;
  vec3 pz = texture(uPrev, uv).rgb;
  vec3 cz = texture(uCur, uv).rgb;
  float a = uAlpha;
  if (a <= 0.0) { outColor = vec4(pz, 1.0); return; }
  if (a >= 1.0) { outColor = vec4(cz, 1.0); return; }

  float cut = texelFetch(uCut, ivec2(0), 0).r * 0.25;
  bool isCut = uCutThr > 0.0 && cut > uCutThr;

  vec3 blend = mix(pz, cz, a);
  vec3 nearest = a < 0.5 ? pz : cz;
  float bestErr = df(pz, cz);
  vec3 bestCol = blend;

  if (!isCut) {
    vec2 sz = uVideoSize;
    vec2 pn = uv * sz;
    vec2 q = pn / uCell - 0.5;
    ivec2 i0 = ivec2(floor(q));
    vec2 f = fract(q);
    ivec2 cn = ivec2(floor(pn / uCell));

    // veld vanuit het huidige frame: prev(x + a*v) <-> cur(x - (1-a)*v)
    vec2 f00 = decF(i0);
    vec2 f10 = decF(i0 + ivec2(1, 0));
    vec2 f01 = decF(i0 + ivec2(0, 1));
    vec2 f11 = decF(i0 + ivec2(1, 1));
    vec2 fb = mix(mix(f00, f10, f.x), mix(f01, f11, f.x), f.y);
    vec2 fn = decF(cn);
    vec2 fp = decF(ivec2(floor((pn - (1.0 - a) * fn) / uCell)));
    tryPos(pn + a * f00, pn - (1.0 - a) * f00, a, sz, 0.004, bestErr, bestCol);
    tryPos(pn + a * f10, pn - (1.0 - a) * f10, a, sz, 0.004, bestErr, bestCol);
    tryPos(pn + a * f01, pn - (1.0 - a) * f01, a, sz, 0.004, bestErr, bestCol);
    tryPos(pn + a * f11, pn - (1.0 - a) * f11, a, sz, 0.004, bestErr, bestCol);
    tryPos(pn + a * fb,  pn - (1.0 - a) * fb,  a, sz, 0.004, bestErr, bestCol);
    tryPos(pn + a * fp,  pn - (1.0 - a) * fp,  a, sz, 0.004, bestErr, bestCol);

    if (uBoth == 1) {
      // veld vanuit het vorige frame: prev(x - a*w) <-> cur(x + (1-a)*w)
      vec2 b00 = decB(i0);
      vec2 b10 = decB(i0 + ivec2(1, 0));
      vec2 b01 = decB(i0 + ivec2(0, 1));
      vec2 b11 = decB(i0 + ivec2(1, 1));
      vec2 bb = mix(mix(b00, b10, f.x), mix(b01, b11, f.x), f.y);
      vec2 bn = decB(cn);
      vec2 bp = decB(ivec2(floor((pn - a * bn) / uCell)));
      tryPos(pn - a * b00, pn + (1.0 - a) * b00, a, sz, 0.004, bestErr, bestCol);
      tryPos(pn - a * b10, pn + (1.0 - a) * b10, a, sz, 0.004, bestErr, bestCol);
      tryPos(pn - a * b01, pn + (1.0 - a) * b01, a, sz, 0.004, bestErr, bestCol);
      tryPos(pn - a * b11, pn + (1.0 - a) * b11, a, sz, 0.004, bestErr, bestCol);
      tryPos(pn - a * bb,  pn + (1.0 - a) * bb,  a, sz, 0.004, bestErr, bestCol);
      tryPos(pn - a * bp,  pn + (1.0 - a) * bp,  a, sz, 0.004, bestErr, bestCol);
    }
  }

  float conf = isCut ? 1.0 : smoothstep(uFbLo, uFbHi, bestErr);
  vec3 fallback = isCut ? nearest : mix(nearest, blend, uFbBlend);
  outColor = vec4(mix(bestCol, fallback, conf), 1.0);
}`;

  const DEFAULT_PARAMS = {
    Rc: 6, Rm: 3, Rf: 3, blockSize: 16, bidir: true, temporal: true,
    smooth: 1, fbLo: 0.08, fbHi: 0.25, fbBlend: 0.25, cutThr: 0.09,
  };

  class SFEngine {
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
      this.lost = false;
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });

      this.vs = this._shader(gl.VERTEX_SHADER, VS);
      this.prog = {
        down: this._program(FS_DOWN),
        meC: this._program(FS_ME_C),
        meH: this._program(FS_ME_H),
        cut: this._program(FS_CUT),
        out: this._program(FS_OUT),
      };
      this.vao = gl.createVertexArray();
      this.res = null;
      this.cur = 0;
      this.params = { ...DEFAULT_PARAMS };
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
    }

    setParams(p) {
      this.params = { ...DEFAULT_PARAMS, ...p };
    }

    _shader(type, src) {
      const gl = this.gl;
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s);
        gl.deleteShader(s);
        throw new Error('Shader-fout: ' + log);
      }
      return s;
    }

    _program(fsSrc) {
      const gl = this.gl;
      const fs = this._shader(gl.FRAGMENT_SHADER, fsSrc);
      const p = gl.createProgram();
      gl.attachShader(p, this.vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error('Link-fout: ' + gl.getProgramInfoLog(p));
      }
      const uniforms = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i);
        uniforms[info.name] = { loc: gl.getUniformLocation(p, info.name), type: info.type };
      }
      return { p, uniforms };
    }

    _set(prog, vals) {
      const gl = this.gl;
      for (const name in vals) {
        const u = prog.uniforms[name];
        if (!u) continue;
        const v = vals[name];
        switch (u.type) {
          case gl.FLOAT: gl.uniform1f(u.loc, v); break;
          case gl.INT:
          case gl.SAMPLER_2D: gl.uniform1i(u.loc, v); break;
          case gl.FLOAT_VEC2: gl.uniform2f(u.loc, v[0], v[1]); break;
          case gl.INT_VEC2: gl.uniform2i(u.loc, v[0], v[1]); break;
          default: break;
        }
      }
    }

    _tex(w, h, linear) {
      const gl = this.gl;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      const f = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }

    _target(w, h) {
      const gl = this.gl;
      const tex = this._tex(w, h, false);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error('Framebuffer niet compleet');
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fbo, w, h };
    }

    _free() {
      const gl = this.gl;
      const r = this.res;
      if (!r) return;
      for (const t of r.video) gl.deleteTexture(t);
      const targets = [...r.l2, ...r.l8, ...r.l32, ...r.mvC, ...r.mvM, ...r.mvF[0], ...r.mvF[1], r.cut];
      for (const t of targets) {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fbo);
      }
      this.res = null;
    }

    /** Alloceer alle buffers voor een videoresolutie en blokgrootte (px, 8/16/32). */
    setup(vw, vh, blockSize) {
      const gl = this.gl;
      this._free();
      const bs = [8, 16, 32].includes(blockSize) ? blockSize : 16;
      const bf = bs / 2;                                   // blokgrootte op halve resolutie
      const w2 = Math.ceil(vw / 2), h2 = Math.ceil(vh / 2);
      const w8 = Math.ceil(w2 / 4), h8 = Math.ceil(h2 / 4);
      const w32 = Math.ceil(w8 / 4), h32 = Math.ceil(h8 / 4);
      const mcw = Math.ceil(w32 / 4), mch = Math.ceil(h32 / 4);   // grof veld (blok 4 op 1/32)
      const mmw = Math.ceil(w8 / 4), mmh = Math.ceil(h8 / 4);     // midden veld (blok 4 op 1/8)
      const mfw = Math.ceil(w2 / bf), mfh = Math.ceil(h2 / bf);   // fijn veld
      const T = (w, h) => this._target(w, h);
      this.res = {
        vw, vh, bs, bf, w2, h2, w8, h8, w32, h32, mcw, mch, mmw, mmh, mfw, mfh,
        video: [this._tex(vw, vh, true), this._tex(vw, vh, true)],
        l2: [T(w2, h2), T(w2, h2)],
        l8: [T(w8, h8), T(w8, h8)],
        l32: [T(w32, h32), T(w32, h32)],
        mvC: [T(mcw, mch), T(mcw, mch)],
        mvM: [T(mmw, mmh), T(mmw, mmh)],
        mvF: [[T(mfw, mfh), T(mfw, mfh)], [T(mfw, mfh), T(mfw, mfh)]],
        cut: T(1, 1),
      };
      this.cur = 0;
      gl.bindTexture(gl.TEXTURE_2D, null);
    }

    setCanvasSize(w, h) {
      if (this.canvas.width !== w) this.canvas.width = w;
      if (this.canvas.height !== h) this.canvas.height = h;
    }

    _pass(prog, target, vals, inputs) {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
      gl.viewport(0, 0, target ? target.w : this.canvas.width, target ? target.h : this.canvas.height);
      gl.useProgram(prog.p);
      inputs.forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });
      this._set(prog, vals);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /** Upload een nieuw videoframe en bereken de bewegingsvectoren t.o.v. het vorige frame. */
    push(video) {
      const gl = this.gl;
      const r = this.res;
      const P = this.params;
      const n = 1 - this.cur;
      this.cur = n;
      const p = 1 - n;
      gl.bindVertexArray(this.vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, r.video[n]);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

      const down = this.prog.down;
      this._pass(down, r.l2[n], { uSrc: 0, uSrcSize: [r.vw, r.vh], uK: 2 }, [r.video[n]]);
      this._pass(down, r.l8[n], { uSrc: 0, uSrcSize: [r.w2, r.h2], uK: 4 }, [r.l2[n].tex]);
      this._pass(down, r.l32[n], { uSrc: 0, uSrcSize: [r.w8, r.h8], uK: 4 }, [r.l8[n].tex]);

      const lam = 0.006 * P.smooth;
      const dirs = P.bidir ? 2 : 1;
      for (let d = 0; d < dirs; d++) {
        // richting 0: huidig -> vorig; richting 1: vorig -> huidig
        const c = d === 0 ? n : p;
        const q = d === 0 ? p : n;
        this._pass(this.prog.meC, r.mvC[d], {
          uCur: 0, uPrev: 1, uSize: [r.w32, r.h32], uBlock: 4, uRange: P.Rc, uLambda: lam,
        }, [r.l32[c].tex, r.l32[q].tex]);

        this._pass(this.prog.meH, r.mvM[d], {
          uCur: 0, uPrev: 1, uParent: 2, uTemp: 3,
          uSize: [r.w8, r.h8], uParentSize: [r.mcw, r.mch], uTempSize: [1, 1],
          uBlock: 4, uRange: P.Rm, uStride: 1, uOutPack: 0, uTemporal: 0,
          uParentCell: 16, uParentScale: 4, uLambda: lam,
        }, [r.l8[c].tex, r.l8[q].tex, r.mvC[d].tex, r.mvC[d].tex]);

        this._pass(this.prog.meH, r.mvF[d][n], {
          uCur: 0, uPrev: 1, uParent: 2, uTemp: 3,
          uSize: [r.w2, r.h2], uParentSize: [r.mmw, r.mmh], uTempSize: [r.mfw, r.mfh],
          uBlock: r.bf, uRange: P.Rf, uStride: r.bf >= 8 ? 2 : 1, uOutPack: 1,
          uTemporal: P.temporal ? 1 : 0,
          uParentCell: 16, uParentScale: 4, uLambda: lam * 0.7,
        }, [r.l2[c].tex, r.l2[q].tex, r.mvM[d].tex, r.mvF[d][p].tex]);
      }

      this._pass(this.prog.cut, r.cut, { uMV: 0, uSize: [r.mcw, r.mch] }, [r.mvC[0].tex]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /** Teken het tussenframe op tijdstip alpha (0 = vorig frame, 1 = huidig frame). */
    draw(alpha) {
      const r = this.res;
      const P = this.params;
      const n = this.cur, p = 1 - n;
      this.gl.bindVertexArray(this.vao);
      const both = P.bidir ? 1 : 0;
      this._pass(this.prog.out, null, {
        uPrev: 0, uCur: 1, uMVF: 2, uMVB: 3, uCut: 4,
        uVideoSize: [r.vw, r.vh],
        uCanvasSize: [this.canvas.width, this.canvas.height],
        uMVSize: [r.mfw, r.mfh],
        uAlpha: alpha,
        uCell: r.bs,
        uFbLo: P.fbLo, uFbHi: P.fbHi, uFbBlend: P.fbBlend, uCutThr: P.cutThr,
        uBoth: both,
      }, [r.video[p], r.video[n], r.mvF[0][n].tex, (both ? r.mvF[1][n] : r.mvF[0][n]).tex, r.cut.tex]);
    }

    destroy() {
      try { this._free(); } catch (e) { /* ignore */ }
      const ext = this.gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    }
  }

  (typeof self !== 'undefined' ? self : window).SFEngine = SFEngine;
})();
