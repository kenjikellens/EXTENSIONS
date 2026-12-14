/*
 * SmoothFrames – ShaderRegistry.js
 * Compileert, linkt en beheert alle GLSL ES 3.00 shaders voor dichte subpixel optical flow.
 */
(() => {
  'use strict';

  const VS_QUAD = `#version 300 es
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

  const FLOW_CODEC = (useFloat) => useFloat ? `
vec4 encodeFlow(vec2 v) {
  return vec4(v, 0.0, 1.0);
}
vec2 decodeFlow(vec4 c) {
  return c.xy;
}
` : `
vec4 encodeFlow(vec2 v) {
  ivec2 q = clamp(ivec2(floor(v * 4.0 + 0.5)), ivec2(-32000), ivec2(32000)) + 32768;
  return vec4(float(q.x >> 8), float(q.x & 255), float(q.y >> 8), float(q.y & 255)) / 255.0;
}
vec2 decodeFlow(vec4 c) {
  ivec4 b = ivec4(floor(c * 255.0 + 0.5));
  ivec2 q = ivec2(((b.x << 8) | b.y) - 32768, ((b.z << 8) | b.w) - 32768);
  return vec2(q) * 0.25;
}
`;

  const FS_LUMA_GRAD = HEAD + `
uniform sampler2D uSrc;
uniform ivec2 uSrcSize;
uniform int uK;
uniform int uFromRgb;
float lumaAt(ivec2 q) {
  vec3 c = texelFetch(uSrc, clamp(q, ivec2(0), uSrcSize - 1), 0).rgb;
  return uFromRgb == 1 ? dot(c, vec3(0.299, 0.587, 0.114)) : c.r;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * uK;
  if (uFromRgb == 1) {
    float s = 0.0;
    for (int y = 0; y < uK; y++) {
      for (int x = 0; x < uK; x++) {
        s += lumaAt(p + ivec2(x, y));
      }
    }
    s /= float(uK * uK);
    float gx = 0.5 * (lumaAt(p + ivec2(uK, 0)) - lumaAt(p - ivec2(1, 0)));
    float gy = 0.5 * (lumaAt(p + ivec2(0, uK)) - lumaAt(p - ivec2(0, 1)));
    outColor = vec4(s, clamp(0.5 + gx, 0.0, 1.0), clamp(0.5 + gy, 0.0, 1.0), 1.0);
  } else {
    vec3 sum = vec3(0.0);
    for (int y = 0; y < uK; y++) {
      for (int x = 0; x < uK; x++) {
        sum += texelFetch(uSrc, clamp(p + ivec2(x, y), ivec2(0), uSrcSize - 1), 0).rgb;
      }
    }
    outColor = vec4(sum / float(uK * uK), 1.0);
  }
}`;

  const SAD_LG = `
float sadAt(ivec2 o0, ivec2 v) {
  float s = 0.0;
  float cnt = 0.0;
  for (int y = 0; y < uBlock; y += uStride) {
    for (int x = 0; x < uBlock; x += uStride) {
      ivec2 p = o0 + ivec2(x, y);
      ivec2 q = p + v;
      bool oob = q.x < 0 || q.y < 0 || q.x >= uSize.x || q.y >= uSize.y;
      vec3 c = texelFetch(uCur, clamp(p, ivec2(0), uSize - 1), 0).rgb;
      vec3 pr = texelFetch(uPrev, clamp(q, ivec2(0), uSize - 1), 0).rgb;
      float dl = abs(c.r - pr.r);
      float dg = abs(c.g - pr.g) + abs(c.b - pr.b);
      s += dl + 0.6 * dg + (oob ? 0.14 : 0.0);
      cnt += 1.0;
    }
  }
  return s / max(cnt, 1.0);
}
`;

  const FS_ME_COARSE = HEAD + `
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform ivec2 uSize;
uniform int uBlock;
uniform int uStride;
uniform int uRange;
uniform float uLambda;
` + SAD_LG + `
void main() {
  ivec2 o0 = ivec2(gl_FragCoord.xy) * uBlock;
  float best = 1e9;
  ivec2 bv = ivec2(0);
  int step = uRange > 8 ? 2 : 1;
  for (int dy = -uRange; dy <= uRange; dy += step) {
    for (int dx = -uRange; dx <= uRange; dx += step) {
      float cost = sadAt(o0, ivec2(dx, dy)) + uLambda * float(abs(dx) + abs(dy));
      if (cost < best) { best = cost; bv = ivec2(dx, dy); }
    }
  }
  if (step > 1) {
    ivec2 c0 = bv;
    for (int dy = -2; dy <= 2; dy++) {
      for (int dx = -2; dx <= 2; dx++) {
        ivec2 cand = clamp(c0 + ivec2(dx, dy), ivec2(-uRange), ivec2(uRange));
        float cost = sadAt(o0, cand) + uLambda * float(abs(cand.x) + abs(cand.y));
        if (cost < best) { best = cost; bv = cand; }
      }
    }
  }
  outColor = vec4((vec2(bv) + 128.0) / 255.0, 0.0, 1.0);
}`;

  const FS_ME_REFINE = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform sampler2D uParent;
uniform sampler2D uTemp;
uniform sampler2D uLookahead;
uniform sampler2D uCut;
uniform ivec2 uSize;
uniform ivec2 uParentSize;
uniform ivec2 uTempSize;
uniform ivec2 uLookSize;
uniform int uBlock;
uniform int uRange;
uniform int uStride;
uniform int uParentPacked;
uniform int uTemporal;
uniform int uUseLookahead;
uniform float uParentCell;
uniform float uParentScale;
uniform float uLookScale;
uniform float uLambda;
` + SAD_LG + `
ivec2 parentVec(ivec2 c) {
  c = clamp(c, ivec2(0), uParentSize - 1);
  vec4 raw = texelFetch(uParent, c, 0);
  if (uParentPacked == 1) {
    return ivec2(floor(decodeFlow(raw) * uParentScale + 0.5));
  }
  vec2 d = raw.rg * 255.0 - 128.0;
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

  float best = 1e9;
  ivec2 bc = near;
  consider(o0, near, near, uLambda, best, bc);
  consider(o0, parentVec(i0), near, uLambda, best, bc);
  consider(o0, parentVec(i0 + ivec2(1, 0)), near, uLambda, best, bc);
  consider(o0, parentVec(i0 + ivec2(0, 1)), near, uLambda, best, bc);
  consider(o0, parentVec(i0 + ivec2(1, 1)), near, uLambda, best, bc);
  consider(o0, ivec2(0), near, uLambda, best, bc);

  if (uTemporal == 1) {
    vec2 cutInfo = texelFetch(uCut, ivec2(0), 0).rg;
    if (!(cutInfo.r > 0.08 && cutInfo.g > 0.40)) {
      vec2 tvf = decodeFlow(texelFetch(uTemp, clamp(b, ivec2(0), uTempSize - 1), 0));
      if (abs(tvf.x) < 4000.0 && abs(tvf.y) < 4000.0) {
        consider(o0, ivec2(floor(tvf + 0.5)), near, uLambda, best, bc);
      }
    }
  }

  if (uUseLookahead == 1) {
    ivec2 lc = clamp(ivec2(floor(ctr / uParentCell)), ivec2(0), uLookSize - 1);
    vec2 lv = -decodeFlow(texelFetch(uLookahead, lc, 0)) * uLookScale;
    if (abs(lv.x) < 4000.0 && abs(lv.y) < 4000.0) {
      consider(o0, ivec2(floor(lv + 0.5)), near, uLambda * 0.75, best, bc);
    }
  }

  ivec2 base = bc;
  int step = uRange > 4 ? 2 : 1;
  for (int dy = -uRange; dy <= uRange; dy += step) {
    for (int dx = -uRange; dx <= uRange; dx += step) {
      if (dx == 0 && dy == 0) continue;
      consider(o0, base + ivec2(dx, dy), near, uLambda, best, bc);
    }
  }
  if (step > 1) {
    ivec2 c0 = bc;
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        if (dx == 0 && dy == 0) continue;
        consider(o0, c0 + ivec2(dx, dy), near, uLambda, best, bc);
      }
    }
  }

  outColor = encodeFlow(vec2(bc));
}`;

  const FS_MV_REG = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform sampler2D uMV;
uniform ivec2 uSize;
uniform ivec2 uMVSize;
uniform int uBlock;
uniform int uStride;
uniform float uLambda;
` + SAD_LG + `
float med9(float a[9]) {
  for (int i = 0; i < 5; i++) {
    for (int j = i + 1; j < 9; j++) {
      if (a[j] < a[i]) { float t = a[i]; a[i] = a[j]; a[j] = t; }
    }
  }
  return a[4];
}
ivec2 readMV(ivec2 c) {
  return ivec2(floor(decodeFlow(texelFetch(uMV, clamp(c, ivec2(0), uMVSize - 1), 0)) + 0.5));
}
void considerReg(ivec2 o0, ivec2 v, ivec2 vMed, float lam, inout float best, inout ivec2 bc) {
  float c = sadAt(o0, v) + lam * float(abs(v.x - vMed.x) + abs(v.y - vMed.y));
  if (c < best) { best = c; bc = v; }
}
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy);
  ivec2 o0 = b * uBlock;
  float xs[9];
  float ys[9];
  ivec2 n0 = readMV(b + ivec2(-1, -1));
  ivec2 n1 = readMV(b + ivec2( 0, -1));
  ivec2 n2 = readMV(b + ivec2( 1, -1));
  ivec2 n3 = readMV(b + ivec2(-1,  0));
  ivec2 n4 = readMV(b);
  ivec2 n5 = readMV(b + ivec2( 1,  0));
  ivec2 n6 = readMV(b + ivec2(-1,  1));
  ivec2 n7 = readMV(b + ivec2( 0,  1));
  ivec2 n8 = readMV(b + ivec2( 1,  1));
  xs[0] = float(n0.x); xs[1] = float(n1.x); xs[2] = float(n2.x);
  xs[3] = float(n3.x); xs[4] = float(n4.x); xs[5] = float(n5.x);
  xs[6] = float(n6.x); xs[7] = float(n7.x); xs[8] = float(n8.x);
  ys[0] = float(n0.y); ys[1] = float(n1.y); ys[2] = float(n2.y);
  ys[3] = float(n3.y); ys[4] = float(n4.y); ys[5] = float(n5.y);
  ys[6] = float(n6.y); ys[7] = float(n7.y); ys[8] = float(n8.y);
  ivec2 vMed = ivec2(floor(med9(xs) + 0.5), floor(med9(ys) + 0.5));

  float best = 1e9;
  ivec2 bc = n4;
  considerReg(o0, vMed, vMed, uLambda, best, bc);
  considerReg(o0, n4, vMed, uLambda, best, bc);
  considerReg(o0, n1, vMed, uLambda, best, bc);
  considerReg(o0, n3, vMed, uLambda, best, bc);
  considerReg(o0, n5, vMed, uLambda, best, bc);
  considerReg(o0, n7, vMed, uLambda, best, bc);

  outColor = encodeFlow(vec2(bc));
}`;

  // Zuivere beeldgeleide joint bilaterale upsampling (geen ruisige patch-switching op gladde vlakken)
  const FS_FLOW_UPSAMPLE = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uCur;
uniform sampler2D uMV;
uniform ivec2 uSize;
uniform ivec2 uMVSize;
uniform float uBlock;
float lumaAt(vec2 p) {
  return texture(uCur, clamp(p / vec2(uSize), vec2(0.0), vec2(1.0))).r;
}
void main() {
  vec2 p = gl_FragCoord.xy;
  float lp = lumaAt(p);
  vec2 bCoord = p / uBlock - 0.5;
  ivec2 i0 = ivec2(floor(bCoord));
  vec2 f = fract(bCoord);

  float sw[4];
  sw[0] = (1.0 - f.x) * (1.0 - f.y);
  sw[1] = f.x * (1.0 - f.y);
  sw[2] = (1.0 - f.x) * f.y;
  sw[3] = f.x * f.y;

  ivec2 idx[4];
  idx[0] = i0;
  idx[1] = i0 + ivec2(1, 0);
  idx[2] = i0 + ivec2(0, 1);
  idx[3] = i0 + ivec2(1, 1);

  vec2 accV = vec2(0.0);
  float accW = 0.0;
  for (int k = 0; k < 4; k++) {
    ivec2 ci = clamp(idx[k], ivec2(0), uMVSize - 1);
    vec2 vk = decodeFlow(texelFetch(uMV, ci, 0));
    float lc = lumaAt((vec2(ci) + 0.5) * uBlock);
    float w = max(sw[k], 0.01) * exp(-abs(lp - lc) * 18.0);
    accV += vk * w;
    accW += w;
  }
  outColor = encodeFlow(accW > 1e-6 ? accV / accW : decodeFlow(texelFetch(uMV, clamp(i0, ivec2(0), uMVSize - 1), 0)));
}`;

  // Subpixel Lucas-Kanade verfijning met 3x3 patch-verificatie en textuur-drempel
  const FS_LK_REFINE = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform sampler2D uFlow;
uniform ivec2 uSize;
float lumaC(vec2 p) {
  return texture(uCur, clamp(p / vec2(uSize), vec2(0.0), vec2(1.0))).r;
}
float lumaP(vec2 p) {
  return texture(uPrev, clamp(p / vec2(uSize), vec2(0.0), vec2(1.0))).r;
}
float patchDiff(vec2 p, vec2 v) {
  float s = 0.0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      vec2 o = vec2(float(dx), float(dy));
      s += abs(lumaP(p + o + v) - lumaC(p + o));
    }
  }
  return s;
}
void main() {
  ivec2 ip = ivec2(gl_FragCoord.xy);
  vec2 p = gl_FragCoord.xy;
  vec2 v = decodeFlow(texelFetch(uFlow, clamp(ip, ivec2(0), uSize - 1), 0));

  for (int iter = 0; iter < 2; iter++) {
    float a11 = 0.025, a12 = 0.0, a22 = 0.025;
    float b1 = 0.0, b2 = 0.0;
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        vec2 o = vec2(float(dx), float(dy));
        vec2 q = p + o + v;
        float it = lumaP(q) - lumaC(p + o);
        float ix = 0.5 * (lumaP(q + vec2(1.0, 0.0)) - lumaP(q - vec2(1.0, 0.0)));
        float iy = 0.5 * (lumaP(q + vec2(0.0, 1.0)) - lumaP(q - vec2(0.0, 1.0)));
        a11 += ix * ix;
        a12 += ix * iy;
        a22 += iy * iy;
        b1 += ix * it;
        b2 += iy * it;
      }
    }
    float det = a11 * a22 - a12 * a12;
    if (det > 0.002) {
      vec2 dv = vec2(-(a22 * b1 - a12 * b2), -(a11 * b2 - a12 * b1)) / det;
      float m = length(dv);
      if (m > 0.65) dv *= 0.65 / m;
      vec2 cand = v + dv;
      if (patchDiff(p, cand) < patchDiff(p, v)) {
        v = cand;
      }
    }
  }
  outColor = encodeFlow(v);
}`;

  // Edge-aware 3x3 vector-mediaan op dichte 1/2-res flow (verwijdert losse uitschieters in gladde vlakken)
  const FS_FLOW_MEDIAN = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uCur;
uniform sampler2D uFlow;
uniform ivec2 uSize;
float med9(float a[9]) {
  for (int i = 0; i < 5; i++) {
    for (int j = i + 1; j < 9; j++) {
      if (a[j] < a[i]) { float t = a[i]; a[i] = a[j]; a[j] = t; }
    }
  }
  return a[4];
}
void main() {
  ivec2 ip = ivec2(gl_FragCoord.xy);
  float c0 = texelFetch(uCur, clamp(ip, ivec2(0), uSize - 1), 0).r;
  vec2 v0 = decodeFlow(texelFetch(uFlow, clamp(ip, ivec2(0), uSize - 1), 0));
  float xs[9];
  float ys[9];
  int k = 0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      ivec2 q = clamp(ip + ivec2(dx * 2, dy * 2), ivec2(0), uSize - 1);
      float cq = texelFetch(uCur, q, 0).r;
      vec2 vq = abs(c0 - cq) < 0.08 ? decodeFlow(texelFetch(uFlow, q, 0)) : v0;
      xs[k] = vq.x;
      ys[k] = vq.y;
      k++;
    }
  }
  outColor = encodeFlow(vec2(med9(xs), med9(ys)));
}`;

  // Zuiver beeldgeleide bilaterale flow-smoothing (zonder dv-afwijzing zodat uitschieters weggewerkt worden)
  const FS_FLOW_SMOOTH = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uCur;
uniform sampler2D uFlow;
uniform ivec2 uSize;
uniform int uStep;
void main() {
  ivec2 ip = ivec2(gl_FragCoord.xy);
  float c0 = texelFetch(uCur, clamp(ip, ivec2(0), uSize - 1), 0).r;
  vec2 v0 = decodeFlow(texelFetch(uFlow, clamp(ip, ivec2(0), uSize - 1), 0));
  vec2 acc = v0;
  float wSum = 1.0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      if (dx == 0 && dy == 0) continue;
      ivec2 q = clamp(ip + ivec2(dx * uStep, dy * uStep), ivec2(0), uSize - 1);
      float cq = texelFetch(uCur, q, 0).r;
      vec2 vq = decodeFlow(texelFetch(uFlow, q, 0));
      float dc = abs(c0 - cq);
      float w = exp(-dc * 26.0);
      acc += vq * w;
      wSum += w;
    }
  }
  outColor = encodeFlow(acc / wSum);
}`;

  // Forward-backward occlusiemasker op 1/2 resolutie: R = occF, G = occB, B = occCombined
  const FS_OCCLUSION = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uFlowF;
uniform sampler2D uFlowB;
uniform ivec2 uSize;
vec2 sampleF(vec2 p) {
  return decodeFlow(texelFetch(uFlowF, clamp(ivec2(floor(p)), ivec2(0), uSize - 1), 0));
}
vec2 sampleB(vec2 p) {
  return decodeFlow(texelFetch(uFlowB, clamp(ivec2(floor(p)), ivec2(0), uSize - 1), 0));
}
void main() {
  vec2 p = gl_FragCoord.xy;
  vec2 vf = sampleF(p);
  vec2 vb = sampleB(p);
  vec2 vbAtPrev = sampleB(p + vf);
  vec2 vfAtCur = sampleF(p + vb);
  float occF = clamp((length(vf + vbAtPrev) - 1.2) / 5.0, 0.0, 1.0);
  float occB = clamp((length(vb + vfAtCur) - 1.2) / 5.0, 0.0, 1.0);
  outColor = vec4(occF, occB, max(occF, occB), 1.0);
}`;

  // Scènewissel-detectie op 1/8 resolutie
  const FS_CUT = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform sampler2D uMV;
uniform ivec2 uSize;
uniform ivec2 uMVSize;
uniform int uBlock;
void main() {
  int sx = max(1, uMVSize.x / 16);
  int sy = max(1, uMVSize.y / 12);
  float total = 0.0;
  float bad = 0.0;
  float cnt = 0.0;
  for (int by = 0; by < uMVSize.y; by += sy) {
    for (int bx = 0; bx < uMVSize.x; bx += sx) {
      ivec2 v = ivec2(floor(decodeFlow(texelFetch(uMV, ivec2(bx, by), 0)) + 0.5));
      ivec2 o0 = ivec2(bx, by) * uBlock;
      float s = 0.0;
      for (int y = 0; y < uBlock; y += 2) {
        for (int x = 0; x < uBlock; x += 2) {
          ivec2 p = o0 + ivec2(x, y);
          float cv = texelFetch(uCur, clamp(p, ivec2(0), uSize - 1), 0).r;
          float pv = texelFetch(uPrev, clamp(p + v, ivec2(0), uSize - 1), 0).r;
          s += abs(cv - pv);
        }
      }
      float mean = s * 0.25;
      total += mean;
      if (mean > 0.12) bad += 1.0;
      cnt += 1.0;
    }
  }
  float inv = 1.0 / max(cnt, 1.0);
  outColor = vec4(total * inv, bad * inv, 0.0, 1.0);
}`;

  // Synthese: dichte subpixel flow, 9-taps patchvalidatie, occlusie-bescherming (zonder blok-splats)
  const FS_SYNTH = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uPrev;
uniform sampler2D uCur;
uniform sampler2D uFlowF;
uniform sampler2D uFlowB;
uniform sampler2D uOcc;
uniform sampler2D uCut;
uniform vec2 uVideoSize;
uniform vec2 uCanvasSize;
uniform ivec2 uFlowSize;
uniform float uAlpha;
uniform float uFbLo;
uniform float uFbHi;
uniform float uFbBlend;
uniform float uCutThr;
uniform int uBoth;

vec2 readF(vec2 pn) {
  vec2 p = clamp(pn * 0.5, vec2(0.0), vec2(uFlowSize) - 1.0);
  ivec2 i0 = ivec2(floor(p));
  vec2 f = fract(p);
  vec2 v00 = decodeFlow(texelFetch(uFlowF, i0, 0));
  vec2 v10 = decodeFlow(texelFetch(uFlowF, min(i0 + ivec2(1, 0), uFlowSize - 1), 0));
  vec2 v01 = decodeFlow(texelFetch(uFlowF, min(i0 + ivec2(0, 1), uFlowSize - 1), 0));
  vec2 v11 = decodeFlow(texelFetch(uFlowF, min(i0 + ivec2(1, 1), uFlowSize - 1), 0));
  return mix(mix(v00, v10, f.x), mix(v01, v11, f.x), f.y) * 2.0;
}
vec2 readB(vec2 pn) {
  vec2 p = clamp(pn * 0.5, vec2(0.0), vec2(uFlowSize) - 1.0);
  ivec2 i0 = ivec2(floor(p));
  vec2 f = fract(p);
  vec2 v00 = decodeFlow(texelFetch(uFlowB, i0, 0));
  vec2 v10 = decodeFlow(texelFetch(uFlowB, min(i0 + ivec2(1, 0), uFlowSize - 1), 0));
  vec2 v01 = decodeFlow(texelFetch(uFlowB, min(i0 + ivec2(0, 1), uFlowSize - 1), 0));
  vec2 v11 = decodeFlow(texelFetch(uFlowB, min(i0 + ivec2(1, 1), uFlowSize - 1), 0));
  return mix(mix(v00, v10, f.x), mix(v01, v11, f.x), f.y) * 2.0;
}
vec3 readOcc(vec2 pn) {
  ivec2 p = clamp(ivec2(floor(pn * 0.5)), ivec2(0), uFlowSize - 1);
  return texelFetch(uOcc, p, 0).rgb;
}
float df(vec3 a, vec3 b) {
  vec3 d = abs(a - b);
  return (d.r + d.g + d.b) * (1.0 / 3.0);
}
vec3 sharpSample(sampler2D tex, vec2 p, vec2 sz) {
  vec2 uv = p / sz;
  vec3 c = texture(tex, uv).rgb;
  vec2 px = 0.75 / sz;
  vec3 n = texture(tex, uv + vec2(0.0, px.y)).rgb;
  vec3 s = texture(tex, uv - vec2(0.0, px.y)).rgb;
  vec3 e = texture(tex, uv + vec2(px.x, 0.0)).rgb;
  vec3 w = texture(tex, uv - vec2(px.x, 0.0)).rgb;
  return clamp(c + 0.10 * (4.0 * c - n - s - e - w), 0.0, 1.0);
}
void patchEval(vec2 pP, vec2 pC, float a, vec2 sz, out vec3 col, out float err, out float occMax) {
  bool oobP = pP.x < 0.5 || pP.y < 0.5 || pP.x > sz.x - 0.5 || pP.y > sz.y - 0.5;
  bool oobC = pC.x < 0.5 || pC.y < 0.5 || pC.x > sz.x - 0.5 || pC.y > sz.y - 0.5;
  vec3 P = sharpSample(uPrev, pP, sz);
  vec3 C = sharpSample(uCur, pC, sz);
  float occF = uBoth == 1 ? readOcc(pC).x : 0.0;
  float occB = uBoth == 1 ? readOcc(pP).y : 0.0;
  occMax = max(occF, occB);
  if (oobP && !oobC) { col = C; err = 0.06; return; }
  if (oobC && !oobP) { col = P; err = 0.06; return; }
  if (oobP && oobC) { col = mix(P, C, a); err = 0.5; return; }

  float e = df(P, C);
  vec2 d1 = vec2(1.5, 1.5);
  vec2 d2 = vec2(1.5, -1.5);
  vec2 d3 = vec2(3.5, 0.0);
  vec2 d4 = vec2(0.0, 3.5);
  e += df(texture(uPrev, (pP + d1) / sz).rgb, texture(uCur, (pC + d1) / sz).rgb);
  e += df(texture(uPrev, (pP - d1) / sz).rgb, texture(uCur, (pC - d1) / sz).rgb);
  e += df(texture(uPrev, (pP + d2) / sz).rgb, texture(uCur, (pC + d2) / sz).rgb);
  e += df(texture(uPrev, (pP - d2) / sz).rgb, texture(uCur, (pC - d2) / sz).rgb);
  e += df(texture(uPrev, (pP + d3) / sz).rgb, texture(uCur, (pC + d3) / sz).rgb);
  e += df(texture(uPrev, (pP - d3) / sz).rgb, texture(uCur, (pC - d3) / sz).rgb);
  e += df(texture(uPrev, (pP + d4) / sz).rgb, texture(uCur, (pC + d4) / sz).rgb);
  e += df(texture(uPrev, (pP - d4) / sz).rgb, texture(uCur, (pC - d4) / sz).rgb);
  err = e / 9.0;

  float wP = (1.0 - a) * (1.0 - 0.85 * occB);
  float wC = a * (1.0 - 0.85 * occF);
  float ws = wP + wC;
  col = ws > 1e-4 ? (P * wP + C * wC) / ws : mix(P, C, a);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uCanvasSize;
  vec3 pz = texture(uPrev, uv).rgb;
  vec3 cz = texture(uCur, uv).rgb;
  float a = uAlpha;
  if (a <= 0.0) { outColor = vec4(pz, 1.0); return; }
  if (a >= 1.0) { outColor = vec4(cz, 1.0); return; }

  vec2 cutInfo = texelFetch(uCut, ivec2(0), 0).rg;
  bool isCut = uCutThr > 0.0 && cutInfo.r > uCutThr && cutInfo.g > 0.45;

  vec3 blend = mix(pz, cz, a);
  vec3 nearest = a < 0.5 ? pz : cz;
  float bestErr = 1.0;
  vec3 bestCol = blend;

  if (!isCut) {
    vec2 sz = uVideoSize;
    vec2 pn = uv * sz;

    vec2 vf0 = readF(pn);
    vec2 vf = readF(pn - (1.0 - a) * vf0);

    vec3 colF;
    float errF;
    float occMF;
    patchEval(pn + a * vf, pn - (1.0 - a) * vf, a, sz, colF, errF, occMF);
    bestCol = colF;
    bestErr = errF + occMF * 0.14;

    if (uBoth == 1) {
      vec2 vb0 = readB(pn);
      vec2 vb = readB(pn - a * vb0);
      vec3 colB;
      float errB;
      float occMB;
      patchEval(pn - a * vb, pn + (1.0 - a) * vb, a, sz, colB, errB, occMB);

      float eF = errF + occMF * 0.14;
      float eB = errB + occMB * 0.14;
      float dis = clamp((length(vf + vb) - 3.0) / 10.0, 0.0, 1.0);

      if (dis > 0.6 && abs(eF - eB) < 0.02 && eF < 0.05 && eB < 0.05) {
        if (length(vf) >= length(vb)) {
          bestCol = colF;
          bestErr = eF + dis * 0.12;
        } else {
          bestCol = colB;
          bestErr = eB + dis * 0.12;
        }
      } else {
        float wF = exp(-clamp(eF, 0.0, 1.0) * 32.0);
        float wB = exp(-clamp(eB, 0.0, 1.0) * 32.0);
        bestCol = (colF * wF + colB * wB) / max(wF + wB, 1e-6);
        bestErr = min(eF, eB) + dis * 0.12;
      }
    }
  }

  float conf = isCut ? 1.0 : smoothstep(uFbLo, uFbHi, bestErr);
  vec3 fallback = isCut ? nearest : mix(nearest, blend, uFbBlend);
  outColor = vec4(mix(bestCol, fallback, conf), 1.0);
}`;

  class ShaderRegistry {
    /**
     * Compiles and caches all WebGL2 shader programs required for dense subpixel optical flow.
     * Adapts flow encoding shaders automatically to floating-point or packed RGBA8 FBO support.
     */
    constructor(gl, useFloatFlow) {
      this.gl = gl;
      this.useFloatFlow = !!useFloatFlow;
      this.vsQuad = this._compile(gl.VERTEX_SHADER, VS_QUAD);
      this.programs = {
        downGrad: this._link(FS_LUMA_GRAD),
        meCoarse: this._link(FS_ME_COARSE),
        meRefine: this._link(FS_ME_REFINE(this.useFloatFlow)),
        mvReg: this._link(FS_MV_REG(this.useFloatFlow)),
        flowUpsample: this._link(FS_FLOW_UPSAMPLE(this.useFloatFlow)),
        lkRefine: this._link(FS_LK_REFINE(this.useFloatFlow)),
        flowMedian: this._link(FS_FLOW_MEDIAN(this.useFloatFlow)),
        flowSmooth: this._link(FS_FLOW_SMOOTH(this.useFloatFlow)),
        occlusion: this._link(FS_OCCLUSION(this.useFloatFlow)),
        cut: this._link(FS_CUT(this.useFloatFlow)),
        synth: this._link(FS_SYNTH(this.useFloatFlow)),
      };
    }

    /**
     * Compiles a single GLSL vertex or fragment shader and throws with diagnostics on failure.
     * Used internally when building program entries.
     */
    _compile(type, src) {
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

    /**
     * Links a fragment shader with the shared fullscreen quad vertex shader and caches uniform metadata.
     * Returns the program handle and uniform map.
     */
    _link(fsSrc) {
      const gl = this.gl;
      const fs = this._compile(gl.FRAGMENT_SHADER, fsSrc);
      const p = gl.createProgram();
      gl.attachShader(p, this.vsQuad);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error('Link-fout: ' + gl.getProgramInfoLog(p));
      }
      gl.deleteShader(fs);

      const uniforms = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i);
        uniforms[info.name] = { loc: gl.getUniformLocation(p, info.name), type: info.type };
      }
      return { p, uniforms };
    }

    /**
     * Returns the compiled program descriptor for the requested pipeline stage name.
     * Throws if an unknown shader key is requested.
     */
    get(name) {
      const prog = this.programs[name];
      if (!prog) throw new Error('Onbekend shaderprogramma: ' + name);
      return prog;
    }

    /**
     * Uploads scalar and vector uniform values for a compiled program descriptor.
     * Ignores uniforms stripped by the GLSL compiler.
     */
    setUniforms(prog, vals) {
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

    /**
     * Deletes all compiled WebGL programs and the shared vertex shader.
     * Called when tearing down the WebGL2 engine.
     */
    destroy() {
      const gl = this.gl;
      for (const k in this.programs) gl.deleteProgram(this.programs[k].p);
      gl.deleteShader(this.vsQuad);
    }
  }

  (typeof self !== 'undefined' ? self : window).SFShaderRegistry = ShaderRegistry;
})();
