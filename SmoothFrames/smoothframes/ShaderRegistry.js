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
    vec3 rgb = vec3(0.0);
    for (int y = 0; y < uK; y++) {
      for (int x = 0; x < uK; x++) {
        rgb += texelFetch(uSrc, clamp(p + ivec2(x, y), ivec2(0), uSrcSize - 1), 0).rgb;
      }
    }
    rgb /= float(uK * uK);
    float s = dot(rgb, vec3(0.299, 0.587, 0.114));
    float cr = clamp(0.5 + 0.5 * (rgb.r - s), 0.0, 1.0);
    float cb = clamp(0.5 + 0.5 * (rgb.b - s), 0.0, 1.0);
    float gx = 0.5 * (lumaAt(p + ivec2(uK, 0)) - lumaAt(p - ivec2(1, 0)));
    float gy = 0.5 * (lumaAt(p + ivec2(0, uK)) - lumaAt(p - ivec2(0, 1)));
    float gMag = clamp(abs(gx) + abs(gy), 0.0, 1.0);
    outColor = vec4(s, cr, cb, gMag);
  } else {
    vec4 sum = vec4(0.0);
    for (int y = 0; y < uK; y++) {
      for (int x = 0; x < uK; x++) {
        sum += texelFetch(uSrc, clamp(p + ivec2(x, y), ivec2(0), uSrcSize - 1), 0);
      }
    }
    outColor = sum / float(uK * uK);
  }
}`;

  const SAD_LG = `
float sadAt(ivec2 o0, ivec2 v) {
  float sumD = 0.0;
  float sumSq = 0.0;
  float sumC = 0.0;
  float sumG = 0.0;
  float oobS = 0.0;
  float cnt = 0.0;
  for (int y = 0; y < uBlock; y += uStride) {
    for (int x = 0; x < uBlock; x += uStride) {
      ivec2 p = o0 + ivec2(x, y);
      ivec2 q = p + v;
      bool oob = q.x < 0 || q.y < 0 || q.x >= uSize.x || q.y >= uSize.y;
      vec4 c = texelFetch(uCur, clamp(p, ivec2(0), uSize - 1), 0);
      vec4 pr = texelFetch(uPrev, clamp(q, ivec2(0), uSize - 1), 0);
      float d = c.r - pr.r;
      sumD += d;
      sumSq += d * d;
      sumC += abs(c.g - pr.g) + abs(c.b - pr.b);
      sumG += abs(c.a - pr.a);
      if (oob) oobS += 0.14;
      cnt += 1.0;
    }
  }
  float inv = 1.0 / max(cnt, 1.0);
  float md = sumD * inv;
  float zm = sqrt(max(0.0, sumSq * inv - md * md));
  return zm + 0.35 * abs(md) + 1.4 * (sumC * inv) + 0.5 * (sumG * inv) + oobS * inv;
}
`;

  const CUT_TEST = `
bool sceneCut(vec3 info, float threshold) {
  return threshold > 0.0 && ((info.r > threshold && info.g > 0.45) ||
    info.b > max(0.15, threshold * 2.0));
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
  ivec2 bv = ivec2(0);
  float zeroCost = sadAt(o0, bv);
  float best = zeroCost < 0.020 ? zeroCost - 0.014 : zeroCost;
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
uniform sampler2D uCutLook;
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
uniform float uCutThr;
` + SAD_LG + CUT_TEST + `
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
    vec3 cutInfo = texelFetch(uCut, ivec2(0), 0).rgb;
    if (!sceneCut(cutInfo, uCutThr)) {
      vec2 tvf = decodeFlow(texelFetch(uTemp, clamp(b, ivec2(0), uTempSize - 1), 0));
      if (abs(tvf.x) < 4000.0 && abs(tvf.y) < 4000.0) {
        consider(o0, ivec2(floor(tvf + 0.5)), near, uLambda, best, bc);
      }
    }
  }

  if (uUseLookahead == 1) {
    vec3 lookCut = texelFetch(uCutLook, ivec2(0), 0).rgb;
    if (!sceneCut(lookCut, uCutThr)) {
      ivec2 lc = clamp(ivec2(floor(ctr / uParentCell)), ivec2(0), uLookSize - 1);
      vec2 lv = -decodeFlow(texelFetch(uLookahead, lc, 0)) * uLookScale;
      if (abs(lv.x) < 4000.0 && abs(lv.y) < 4000.0) {
        consider(o0, ivec2(floor(lv + 0.5)), near, uLambda * 0.75, best, bc);
      }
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
uniform int uStep;
uniform float uLambda;
` + SAD_LG + `
ivec2 readMV(ivec2 c) {
  return ivec2(floor(decodeFlow(texelFetch(uMV, clamp(c, ivec2(0), uMVSize - 1), 0)) + 0.5));
}
vec3 blockYcc(ivec2 c) {
  ivec2 bo = clamp(c, ivec2(0), uMVSize - 1) * uBlock;
  vec3 s = vec3(0.0);
  float n = 0.0;
  for (int y = 0; y < uBlock; y += uStride) {
    for (int x = 0; x < uBlock; x += uStride) {
      s += texelFetch(uCur, clamp(bo + ivec2(x, y), ivec2(0), uSize - 1), 0).rgb;
      n += 1.0;
    }
  }
  return s / max(n, 1.0);
}
void considerReg(ivec2 o0, ivec2 v, ivec2 vMed, float lam, inout float best, inout ivec2 bc) {
  float c = sadAt(o0, v) + lam * float(abs(v.x - vMed.x) + abs(v.y - vMed.y));
  if (c < best) { best = c; bc = v; }
}
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy);
  ivec2 o0 = b * uBlock;
  int st = max(1, uStep);
  float minL = 1.0, maxL = 0.0;
  for (int y = 0; y < uBlock; y += uStride) {
    for (int x = 0; x < uBlock; x += uStride) {
      float l = texelFetch(uCur, clamp(o0 + ivec2(x, y), ivec2(0), uSize - 1), 0).r;
      minL = min(minL, l);
      maxL = max(maxL, l);
    }
  }
  vec3 c0 = blockYcc(b);
  float lam = uLambda * mix(1.8, 1.0, smoothstep(0.015, 0.070, maxL - minL));

  ivec2 nb[9];
  float wc[9];
  int k = 0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      ivec2 qb = b + ivec2(dx * st, dy * st);
      nb[k] = readMV(qb);
      wc[k] = (dx == 0 && dy == 0) ? 1.0 : exp(-length(blockYcc(qb) - c0) * 14.0);
      k++;
    }
  }

  ivec2 vMed = nb[4];
  float minD = 1e9;
  for (int i = 0; i < 9; i++) {
    if (wc[i] < 0.20) continue;
    float ds = 0.0;
    for (int j = 0; j < 9; j++) ds += wc[j] * length(vec2(nb[i] - nb[j]));
    if (ds < minD) { minD = ds; vMed = nb[i]; }
  }

  float best = 1e9;
  ivec2 bc = nb[4];
  considerReg(o0, vMed, vMed, lam, best, bc);
  for (int i = 0; i < 9; i++) considerReg(o0, nb[i], vMed, lam, best, bc);

  outColor = encodeFlow(vec2(bc));
}`;

  // Zuivere RGB-beeldgeleide joint bilaterale upsampling naar doelresolutie (1:1 of 1:2)
  const FS_FLOW_UPSAMPLE = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uColor;
uniform sampler2D uMV;
uniform ivec2 uSize;
uniform ivec2 uMVSize;
uniform float uBlock;
uniform float uUpScale;
vec3 colorAt(vec2 p) {
  return texture(uColor, clamp(p / vec2(uSize), vec2(0.0), vec2(1.0))).rgb;
}
float cdist(vec3 a, vec3 b) {
  vec3 d = abs(a - b);
  return 0.5 * ((d.r + d.g + d.b) * (1.0 / 3.0) + max(d.r, max(d.g, d.b)));
}
void main() {
  vec2 p = gl_FragCoord.xy;
  vec3 cp = colorAt(p);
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
    vec2 vk = decodeFlow(texelFetch(uMV, ci, 0)) * uUpScale;
    float dc = cdist(cp, colorAt((vec2(ci) + 0.5) * uBlock));
    float w = max(sw[k], 0.01) * exp(-dc * 22.0);
    accV += vk * w;
    accW += w;
  }
  vec2 fb = decodeFlow(texelFetch(uMV, clamp(i0, ivec2(0), uMVSize - 1), 0)) * uUpScale;
  outColor = encodeFlow(accW > 1e-6 ? accV / accW : fb);
}`;

  // Subpixel Lucas-Kanade verfijning op volledige 1:1 (of 1:2) resolutie met 3x3 patch-verificatie
  const FS_LK_REFINE = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform sampler2D uFlow;
uniform ivec2 uSize;
uniform int uSrcIsRgb;
float sampleLuma(sampler2D tex, vec2 p) {
  vec3 c = texture(tex, clamp(p / vec2(uSize), vec2(0.0), vec2(1.0))).rgb;
  return uSrcIsRgb == 1 ? dot(c, vec3(0.299, 0.587, 0.114)) : c.r;
}
float patchDiff(vec2 p, vec2 v) {
  float s = 0.0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      vec2 o = vec2(float(dx), float(dy));
      s += abs(sampleLuma(uPrev, p + o + v) - sampleLuma(uCur, p + o));
    }
  }
  return s;
}
void main() {
  ivec2 ip = ivec2(gl_FragCoord.xy);
  vec2 p = gl_FragCoord.xy;
  vec2 v = decodeFlow(texelFetch(uFlow, clamp(ip, ivec2(0), uSize - 1), 0));

  for (int iter = 0; iter < 2; iter++) {
    float a11 = 0.02, a12 = 0.0, a22 = 0.02;
    float b1 = 0.0, b2 = 0.0;
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        vec2 o = vec2(float(dx), float(dy));
        vec2 q = p + o + v;
        float it = sampleLuma(uPrev, q) - sampleLuma(uCur, p + o);
        float ix = 0.5 * (sampleLuma(uPrev, q + vec2(1.0, 0.0)) - sampleLuma(uPrev, q - vec2(1.0, 0.0)));
        float iy = 0.5 * (sampleLuma(uPrev, q + vec2(0.0, 1.0)) - sampleLuma(uPrev, q - vec2(0.0, 1.0)));
        a11 += ix * ix;
        a12 += ix * iy;
        a22 += iy * iy;
        b1 += ix * it;
        b2 += iy * it;
      }
    }
    float det = a11 * a22 - a12 * a12;
    if (det > 0.0015) {
      vec2 dv = vec2(-(a22 * b1 - a12 * b2), -(a11 * b2 - a12 * b1)) / det;
      float m = length(dv);
      if (m > 0.75) dv *= 0.75 / m;
      vec2 cand = v + dv;
      if (patchDiff(p, cand) < patchDiff(p, v)) {
        v = cand;
      }
    }
  }
  outColor = encodeFlow(v);
}`;

  // RGB-kleurgeleide 2D vector-mediaan op dichte flow
  const FS_FLOW_MEDIAN = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uColor;
uniform sampler2D uFlow;
uniform ivec2 uSize;
uniform int uStep;
vec3 colorAt(ivec2 ip) {
  return texture(uColor, (vec2(clamp(ip, ivec2(0), uSize - 1)) + 0.5) / vec2(uSize)).rgb;
}
float cdist(vec3 a, vec3 b) {
  vec3 d = abs(a - b);
  return 0.5 * ((d.r + d.g + d.b) * (1.0 / 3.0) + max(d.r, max(d.g, d.b)));
}
void main() {
  ivec2 ip = ivec2(gl_FragCoord.xy);
  vec3 c0 = colorAt(ip);
  vec2 v0 = decodeFlow(texelFetch(uFlow, clamp(ip, ivec2(0), uSize - 1), 0));
  vec2 vs[9];
  int k = 0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      ivec2 q = clamp(ip + ivec2(dx * uStep, dy * uStep), ivec2(0), uSize - 1);
      vs[k] = cdist(c0, colorAt(q)) < 0.07 ? decodeFlow(texelFetch(uFlow, q, 0)) : v0;
      k++;
    }
  }
  vec2 best = v0;
  float minD = 1e9;
  for (int i = 0; i < 9; i++) {
    float ds = 0.0;
    for (int j = 0; j < 9; j++) ds += length(vs[i] - vs[j]);
    if (ds < minD) { minD = ds; best = vs[i]; }
  }
  outColor = encodeFlow(best);
}`;

  // Zuiver RGB-kleurgeleide bilaterale flow-smoothing
  const FS_FLOW_SMOOTH = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uColor;
uniform sampler2D uFlow;
uniform ivec2 uSize;
uniform int uStep;
vec3 colorAt(ivec2 ip) {
  return texture(uColor, (vec2(clamp(ip, ivec2(0), uSize - 1)) + 0.5) / vec2(uSize)).rgb;
}
float cdist(vec3 a, vec3 b) {
  vec3 d = abs(a - b);
  return 0.5 * ((d.r + d.g + d.b) * (1.0 / 3.0) + max(d.r, max(d.g, d.b)));
}
void main() {
  ivec2 ip = ivec2(gl_FragCoord.xy);
  vec3 c0 = colorAt(ip);
  vec2 v0 = decodeFlow(texelFetch(uFlow, clamp(ip, ivec2(0), uSize - 1), 0));
  vec2 acc = v0;
  float wSum = 1.0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      if (dx == 0 && dy == 0) continue;
      ivec2 q = clamp(ip + ivec2(dx * uStep, dy * uStep), ivec2(0), uSize - 1);
      vec3 cq = colorAt(q);
      vec2 vq = decodeFlow(texelFetch(uFlow, q, 0));
      float dc = cdist(c0, cq);
      float w = exp(-dc * 26.0);
      acc += vq * w;
      wSum += w;
    }
  }
  outColor = encodeFlow(acc / wSum);
}`;

  // R at a current pixel flags a missing previous match. G does the reverse.
  const FS_OCCLUSION = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uFlowF;
uniform sampler2D uFlowB;
uniform ivec2 uSize;
uniform float uOccThr;
uniform float uOccSpan;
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
  float occF = clamp((length(vf + vbAtPrev) - uOccThr) / uOccSpan, 0.0, 1.0);
  float occB = clamp((length(vb + vfAtCur) - uOccThr) / uOccSpan, 0.0, 1.0);
  outColor = vec4(occF, occB, max(occF, occB), 1.0);
}`;

  // Scènewissel-detectie op 1/8 resolutie
  const FS_CUT = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform sampler2D uMV;
uniform sampler2D uCurRgb;
uniform sampler2D uPrevRgb;
uniform ivec2 uSize;
uniform ivec2 uMVSize;
uniform int uBlock;
void main() {
  int sx = max(1, uMVSize.x / 16);
  int sy = max(1, uMVSize.y / 12);
  float total = 0.0;
  float bad = 0.0;
  float cnt = 0.0;
  vec3 colorShift = vec3(0.0);
  for (int by = 0; by < uMVSize.y; by += sy) {
    for (int bx = 0; bx < uMVSize.x; bx += sx) {
      ivec2 v = ivec2(floor(decodeFlow(texelFetch(uMV, ivec2(bx, by), 0)) + 0.5));
      ivec2 o0 = ivec2(bx, by) * uBlock;
      float s = 0.0;
      for (int y = 0; y < uBlock; y += 2) {
        for (int x = 0; x < uBlock; x += 2) {
          ivec2 p = clamp(o0 + ivec2(x, y), ivec2(0), uSize - 1);
          ivec2 q = clamp(o0 + ivec2(x, y) + v, ivec2(0), uSize - 1);
          s += abs(texelFetch(uCur, p, 0).r - texelFetch(uPrev, q, 0).r);
          vec2 uv = (vec2(p) + 0.5) / vec2(uSize);
          colorShift += texture(uCurRgb, uv).rgb - texture(uPrevRgb, uv).rgb;
        }
      }
      float mean = s * 0.25;
      total += mean;
      if (mean > 0.12) bad += 1.0;
      cnt += 1.0;
    }
  }
  float inv = 1.0 / max(cnt, 1.0);
  // Compare average colors so a moving texture alone does not count as a palette change.
  float paletteShift = dot(abs(colorShift) * (0.25 * inv), vec3(1.0 / 3.0));
  outColor = vec4(total * inv, bad * inv, paletteShift, 1.0);
}`;

  // Voorwaartse flow-projectie naar tijdstip alpha op 1/2 resolutie (consistente voorgrond eerst, inconsistente uitschieters achteraan)
  const VS_FLOW_SPLAT = (useFloat) => `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uFlow;
uniform sampler2D uOcc;
uniform ivec2 uFlowSize;
uniform ivec2 uGridSize;
uniform vec2 uVideoSize;
uniform float uFlowDiv;
uniform float uSrcStep;
uniform float uShiftScale;
uniform float uSign;
uniform float uDepthBias;
uniform int uHasOcc;
uniform int uOccCh;
flat out vec4 vPacked;
` + FLOW_CODEC(useFloat) + `
void main() {
  int idx = gl_VertexID;
  ivec2 g = ivec2(idx % uGridSize.x, idx / uGridSize.x);
  ivec2 fc = clamp(ivec2(floor((vec2(g) + 0.5) * uSrcStep)), ivec2(0), uFlowSize - 1);
  vec2 vFull = decodeFlow(texelFetch(uFlow, fc, 0)) * uFlowDiv;
  vec2 centerFull = (vec2(g) + 0.5) * (uSrcStep * uFlowDiv);
  vec2 shifted = centerFull + uShiftScale * vFull;
  vec2 ndc = (shifted / uVideoSize) * 2.0 - 1.0;
  float occVal = 0.0;
  if (uHasOcc == 1) {
    vec2 oc = texelFetch(uOcc, fc, 0).rg;
    occVal = uOccCh == 0 ? oc.x : oc.y;
  }
  float mag = length(vFull);
  if (uHasOcc == 1 && occVal > 0.45 && mag > 8.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 1.0;
    vPacked = encodeFlow(vec2(0.0));
    return;
  }
  float depth;
  if (mag < 3.0) {
    depth = 0.85 + float(uOccCh) * 0.02 + occVal * 0.05;
  } else {
    float tier = clamp(0.14 - min(mag, 48.0) / 1024.0 + occVal * 0.25, 0.04, 0.39);
    depth = clamp(tier + uDepthBias, 0.01, 0.99);
  }
  gl_Position = vec4(ndc, depth, 1.0);
  gl_PointSize = 2.0;
  vPacked = encodeFlow(vFull * uSign);
}`;

  const FS_FLOW_SPLAT = HEAD + `
flat in vec4 vPacked;
void main() {
  outColor = vPacked;
}`;

  // Gaten in het geprojecteerde flowveld opvullen vanuit kleinste geldige achtergrondburen
  const FS_ALPHA_INPAINT = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uProj;
uniform sampler2D uFallback;
uniform ivec2 uProjSize;
uniform ivec2 uFlowSize;
uniform float uFlowDiv;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 v = decodeFlow(texelFetch(uProj, p, 0));
  if (abs(v.x) < 4000.0 && abs(v.y) < 4000.0) {
    outColor = encodeFlow(v);
    return;
  }
  vec2 bestMin = vec2(0.0);
  vec2 sumV = vec2(0.0);
  float minMag = 1e9;
  float maxMag = 0.0;
  int cnt = 0;
  int rads[4];
  rads[0] = 1; rads[1] = 2; rads[2] = 4; rads[3] = 8;
  for (int ri = 0; ri < 4; ri++) {
    int r = rads[ri];
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        if (dx == 0 && dy == 0) continue;
        ivec2 q = clamp(p + ivec2(dx * r, dy * r), ivec2(0), uProjSize - 1);
        vec2 vq = decodeFlow(texelFetch(uProj, q, 0));
        if (abs(vq.x) < 4000.0 && abs(vq.y) < 4000.0) {
          float m = dot(vq, vq);
          if (m < minMag) { minMag = m; bestMin = vq; }
          if (m > maxMag) maxMag = m;
          sumV += vq;
          cnt++;
        }
      }
    }
    if (cnt > 0) break;
  }
  vec2 best;
  if (cnt == 0) {
    ivec2 fc = clamp(ivec2(floor((vec2(p) + 0.5) * (vec2(uFlowSize) / vec2(uProjSize)))), ivec2(0), uFlowSize - 1);
    best = decodeFlow(texelFetch(uFallback, fc, 0)) * uFlowDiv;
  } else if (minMag < 16.0 && maxMag > 144.0) {
    best = bestMin;
  } else {
    best = sumV / float(cnt);
  }
  outColor = encodeFlow(best);
}`;

  // Randbewuste smoothing over het geprojecteerde flowveld (voorkomt gehallucineerde half-snelheid vectoren op randen)
  const FS_ALPHA_SMOOTH = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uFlow;
uniform ivec2 uSize;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 v0 = decodeFlow(texelFetch(uFlow, p, 0));
  vec2 acc = v0 * 4.0;
  float wSum = 4.0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      if (dx == 0 && dy == 0) continue;
      float gw = (dx == 0 || dy == 0) ? 2.0 : 1.0;
      ivec2 q = clamp(p + ivec2(dx, dy), ivec2(0), uSize - 1);
      vec2 vq = decodeFlow(texelFetch(uFlow, q, 0));
      vec2 dv = vq - v0;
      float w = gw / (1.0 + 0.35 * dot(dv, dv));
      acc += vq * w;
      wSum += w;
    }
  }
  outColor = encodeFlow(acc / wSum);
}`;

  // Ruimtelijke fout- en occlusiekaart op 1/4 resolutie (voorkomt losse pixel-confettifouten)
  const FS_ALPHA_CONF = (useFloat) => HEAD + FLOW_CODEC(useFloat) + `
uniform sampler2D uPrev;
uniform sampler2D uCur;
uniform sampler2D uFlowAlpha;
uniform sampler2D uOcc;
uniform vec2 uVideoSize;
uniform ivec2 uProjSize;
uniform ivec2 uFlowSize;
uniform float uFlowDiv;
uniform float uAlpha;
uniform int uBoth;
float df(vec3 a, vec3 b) {
  vec3 d = abs(a - b);
  return (d.r + d.g + d.b) * (1.0 / 3.0);
}
void main() {
  vec2 uv = gl_FragCoord.xy / vec2(uProjSize);
  vec2 pn = uv * uVideoSize;
  ivec2 pc = clamp(ivec2(gl_FragCoord.xy), ivec2(0), uProjSize - 1);
  vec2 v = decodeFlow(texelFetch(uFlowAlpha, pc, 0));
  vec2 pP = pn + uAlpha * v;
  vec2 pC = pn - (1.0 - uAlpha) * v;
  vec2 sz = uVideoSize;
  bool oobP = pP.x < 0.5 || pP.y < 0.5 || pP.x > sz.x - 0.5 || pP.y > sz.y - 0.5;
  bool oobC = pC.x < 0.5 || pC.y < 0.5 || pC.x > sz.x - 0.5 || pC.y > sz.y - 0.5;

  float occPrev = 0.0;
  float occCur = 0.0;
  if (uBoth == 1) {
    occPrev = texelFetch(uOcc, clamp(ivec2(floor(pC / uFlowDiv)), ivec2(0), uFlowSize - 1), 0).x;
    occCur = texelFetch(uOcc, clamp(ivec2(floor(pP / uFlowDiv)), ivec2(0), uFlowSize - 1), 0).y;
  }

  float err = 0.05;
  if (oobP && oobC) {
    err = 1.0;
  } else if (oobP != oobC) {
    vec3 pz = texture(uPrev, uv).rgb;
    vec3 cz = texture(uCur, uv).rgb;
    vec3 ws = oobP ? texture(uCur, pC / sz).rgb : texture(uPrev, pP / sz).rgb;
    float st = 1.0 - smoothstep(0.015, 0.05, df(pz, cz));
    float dev = max(0.0, df(ws, mix(pz, cz, 0.5)) - 0.035) * st;
    err = 0.05 + dev * 3.0;
  } else if (!oobP && !oobC) {
    vec3 P = texture(uPrev, pP / sz).rgb;
    vec3 C = texture(uCur, pC / sz).rgb;
    vec3 ps[9];
    vec3 cs[9];
    float wts[9];
    ps[0] = P; cs[0] = C; wts[0] = 2.0;
    vec2 offs[8];
    offs[0] = vec2(1.5, 0.0);   offs[1] = vec2(-1.5, 0.0);
    offs[2] = vec2(0.0, 1.5);   offs[3] = vec2(0.0, -1.5);
    offs[4] = vec2(2.5, 2.5);   offs[5] = vec2(-2.5, -2.5);
    offs[6] = vec2(2.5, -2.5);  offs[7] = vec2(-2.5, 2.5);
    vec3 sumP = P * 2.0;
    vec3 sumC = C * 2.0;
    float wSum = 2.0;
    for (int i = 0; i < 8; i++) {
      float wt = i < 4 ? 1.0 : 0.5;
      vec3 pk = texture(uPrev, (pP + offs[i]) / sz).rgb;
      vec3 ck = texture(uCur, (pC + offs[i]) / sz).rgb;
      ps[i + 1] = pk; cs[i + 1] = ck; wts[i + 1] = wt;
      sumP += pk * wt; sumC += ck * wt; wSum += wt;
    }
    vec3 meanP = sumP / wSum;
    vec3 meanC = sumC / wSum;
    float zmErr = 0.0;
    for (int i = 0; i < 9; i++) zmErr += wts[i] * df(ps[i] - meanP, cs[i] - meanC);
    zmErr /= wSum;
    float photoErr = max(zmErr + max(0.0, df(meanP, meanC) - 0.035) * 0.65, 0.5 * df(P, C));
    float oneSided = smoothstep(0.30, 0.85, abs(occPrev - occCur));
    float uncertain = min(occPrev, occCur);
    float badUncertain = uncertain * (0.04 + 0.14 * smoothstep(0.02, 0.08, photoErr));
    err = mix(photoErr, min(photoErr, 0.04), oneSided) + badUncertain + 0.02 * oneSided;
  }
  outColor = vec4(clamp(err, 0.0, 1.0), occPrev, occCur, 1.0);
}`;

  // Zachte ruimtelijke blur over fout- en occlusiekaart
  const FS_CONF_BLUR = HEAD + `
uniform sampler2D uConf;
uniform ivec2 uSize;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 acc = vec3(0.0);
  float wSum = 0.0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      float w = (dx == 0 && dy == 0) ? 4.0 : ((dx == 0 || dy == 0) ? 2.0 : 1.0);
      ivec2 q = clamp(p + ivec2(dx, dy), ivec2(0), uSize - 1);
      acc += texelFetch(uConf, q, 0).rgb * w;
      wSum += w;
    }
  }
  outColor = vec4(acc / wSum, 1.0);
}`;

  // Synthese: AviSynth-stijl Overlapped Block Motion Compensation (OBMC) met vloeiende flow-projectie
  const FS_SYNTH = (useFloat) => HEAD + FLOW_CODEC(useFloat) + CUT_TEST + `
uniform sampler2D uPrev;
uniform sampler2D uCur;
uniform sampler2D uFlowAlpha;
uniform sampler2D uErrAlpha;
uniform sampler2D uCut;
uniform vec2 uVideoSize;
uniform vec2 uCanvasSize;
uniform ivec2 uProjSize;
uniform float uAlpha;
uniform float uFbLo;
uniform float uFbHi;
uniform float uFbBlend;
uniform float uCutThr;

vec2 readAlphaFlow(vec2 pn) {
  vec2 p = clamp((pn / uVideoSize) * vec2(uProjSize) - 0.5, vec2(0.0), vec2(uProjSize) - 1.0);
  ivec2 i0 = ivec2(floor(p));
  vec2 f = fract(p);
  vec2 v00 = decodeFlow(texelFetch(uFlowAlpha, i0, 0));
  vec2 v10 = decodeFlow(texelFetch(uFlowAlpha, min(i0 + ivec2(1, 0), uProjSize - 1), 0));
  vec2 v01 = decodeFlow(texelFetch(uFlowAlpha, min(i0 + ivec2(0, 1), uProjSize - 1), 0));
  vec2 v11 = decodeFlow(texelFetch(uFlowAlpha, min(i0 + ivec2(1, 1), uProjSize - 1), 0));
  return mix(mix(v00, v10, f.x), mix(v01, v11, f.x), f.y);
}
float df(vec3 a, vec3 b) {
  vec3 d = abs(a - b);
  return (d.r + d.g + d.b) * (1.0 / 3.0);
}
vec3 sharpSample(sampler2D tex, vec2 p, vec2 sz) {
  vec2 uv = p / sz;
  vec3 c = texture(tex, uv).rgb;
  vec2 fp = fract(p - 0.5);
  float sub = 4.0 * (fp.x * (1.0 - fp.x) + fp.y * (1.0 - fp.y));
  if (sub < 0.05) return c;
  vec2 px = 0.75 / sz;
  vec3 n = texture(tex, uv + vec2(0.0, px.y)).rgb;
  vec3 s = texture(tex, uv - vec2(0.0, px.y)).rgb;
  vec3 e = texture(tex, uv + vec2(px.x, 0.0)).rgb;
  vec3 w = texture(tex, uv - vec2(px.x, 0.0)).rgb;
  return clamp(c + (0.045 * sub) * (4.0 * c - n - s - e - w), 0.0, 1.0);
}
vec3 obmcSample(vec2 pn, vec2 v, vec2 sz, float a, float missingPrev, float missingCur) {
  vec2 pP = pn + a * v;
  vec2 pC = pn - (1.0 - a) * v;
  bool oobP = pP.x < 0.5 || pP.y < 0.5 || pP.x > sz.x - 0.5 || pP.y > sz.y - 0.5;
  bool oobC = pC.x < 0.5 || pC.y < 0.5 || pC.x > sz.x - 0.5 || pC.y > sz.y - 0.5;
  if (oobP && !oobC) return texture(uCur, pC / sz).rgb;
  if (oobC && !oobP) return texture(uPrev, pP / sz).rgb;
  vec3 P = sharpSample(uPrev, pP, sz);
  vec3 C = sharpSample(uCur, pC, sz);
  float wP = (1.0 - a) * (1.0 - missingPrev);
  float wC = a * (1.0 - missingCur);
  float ws = wP + wC;
  return ws > 1e-4 ? (P * wP + C * wC) / ws : (a < 0.5 ? P : C);
}
float staticOverlayMask(vec2 pn, vec2 sz, float flowMag) {
  if (flowMag < 2.0) return 0.0;
  vec2 d = vec2(1.5, 1.5);
  vec2 d2 = vec2(1.5, -1.5);
  vec3 p0 = texture(uPrev, pn / sz).rgb;
  vec3 c0 = texture(uCur, pn / sz).rgb;
  vec3 c1 = texture(uCur, (pn + d) / sz).rgb;
  vec3 c2 = texture(uCur, (pn - d) / sz).rgb;
  vec3 c3 = texture(uCur, (pn + d2) / sz).rgb;
  vec3 c4 = texture(uCur, (pn - d2) / sz).rgb;
  float stErr = (
    df(p0, c0) +
    df(texture(uPrev, (pn + d) / sz).rgb, c1) +
    df(texture(uPrev, (pn - d) / sz).rgb, c2) +
    df(texture(uPrev, (pn + d2) / sz).rgb, c3) +
    df(texture(uPrev, (pn - d2) / sz).rgb, c4)
  ) * 0.2;
  float contrast = max(max(df(c0, c1), df(c0, c2)), max(df(c0, c3), df(c0, c4)));
  return (1.0 - smoothstep(0.012, 0.032, stErr)) * smoothstep(0.03, 0.08, contrast) * smoothstep(2.0, 6.0, flowMag);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uCanvasSize;
  vec3 pz = texture(uPrev, uv).rgb;
  vec3 cz = texture(uCur, uv).rgb;
  float a = uAlpha;
  if (a <= 0.0) { outColor = vec4(pz, 1.0); return; }
  if (a >= 1.0) { outColor = vec4(cz, 1.0); return; }

  vec3 cutInfo = texelFetch(uCut, ivec2(0), 0).rgb;
  if (sceneCut(cutInfo, uCutThr)) { outColor = vec4(pz, 1.0); return; }

  vec2 sz = uVideoSize;
  vec2 pn = uv * sz;
  vec2 v0 = readAlphaFlow(pn);
  vec2 vL = readAlphaFlow(pn - vec2(3.0, 0.0));
  vec2 vR = readAlphaFlow(pn + vec2(3.0, 0.0));
  vec2 vD = readAlphaFlow(pn - vec2(0.0, 3.0));
  vec2 vU = readAlphaFlow(pn + vec2(0.0, 3.0));

  vec3 confInfo = texture(uErrAlpha, uv).rgb;
  float missingPrev = confInfo.g;
  float missingCur = confInfo.b;

  vec2 pP0 = pn + a * v0;
  vec2 pC0 = pn - (1.0 - a) * v0;
  bool oobP0 = pP0.x < 0.5 || pP0.y < 0.5 || pP0.x > sz.x - 0.5 || pP0.y > sz.y - 0.5;
  bool oobC0 = pC0.x < 0.5 || pC0.y < 0.5 || pC0.x > sz.x - 0.5 || pC0.y > sz.y - 0.5;
  vec3 P0 = sharpSample(uPrev, pP0, sz);
  vec3 C0 = sharpSample(uCur, pC0, sz);
  vec3 c0Col;
  if (oobP0 && !oobC0) c0Col = texture(uCur, pC0 / sz).rgb;
  else if (oobC0 && !oobP0) c0Col = texture(uPrev, pP0 / sz).rgb;
  else {
    float wP0 = (1.0 - a) * (1.0 - missingPrev);
    float wC0 = a * (1.0 - missingCur);
    float ws0 = wP0 + wC0;
    c0Col = ws0 > 1e-4 ? (P0 * wP0 + C0 * wC0) / ws0 : (a < 0.5 ? P0 : C0);
  }
  float localErr = (!oobP0 && !oobC0) ? df(P0, C0) : confInfo.r;

  // Randbewuste Overlapped Block Motion Compensation: alleen buurvensters uit hetzelfde bewegingsvlak mengen
  float w0 = 0.64;
  float wL = 0.09 / (1.0 + 0.28 * dot(vL - v0, vL - v0));
  float wR = 0.09 / (1.0 + 0.28 * dot(vR - v0, vR - v0));
  float wD = 0.09 / (1.0 + 0.28 * dot(vD - v0, vD - v0));
  float wU = 0.09 / (1.0 + 0.28 * dot(vU - v0, vU - v0));
  vec3 bestCol = (
    c0Col * w0 +
    obmcSample(pn, vL, sz, a, missingPrev, missingCur) * wL +
    obmcSample(pn, vR, sz, a, missingPrev, missingCur) * wR +
    obmcSample(pn, vD, sz, a, missingPrev, missingCur) * wD +
    obmcSample(pn, vU, sz, a, missingPrev, missingCur) * wU
  ) / (w0 + wL + wR + wD + wU);

  vec3 blend = mix(pz, cz, a);
  vec3 nearest = a < 0.5 ? pz : cz;
  float oneSided = smoothstep(0.25, 0.70, abs(missingPrev - missingCur));
  float err = mix(max(confInfo.r, localErr * 0.58), confInfo.r, oneSided);

  float flowMag = length(v0);
  if (flowMag < 4.0) {
    float zeroErr = df(pz, cz);
    float preferStatic = smoothstep(0.035, 0.010, zeroErr) * smoothstep(zeroErr * 1.4, zeroErr * 2.4 + 0.01, localErr);
    if (preferStatic > 0.001) {
      bestCol = mix(bestCol, blend, preferStatic);
      err = mix(err, zeroErr, preferStatic);
    }
  }

  float stMask = staticOverlayMask(pn, sz, flowMag);
  if (stMask > 0.001) {
    bestCol = mix(bestCol, blend, stMask);
    err *= (1.0 - stMask);
  }

  float conf = smoothstep(uFbLo, uFbHi, err);
  float blendAllowed = 1.0 - smoothstep(0.04, 0.15, df(pz, cz));
  vec3 fallback = mix(nearest, blend, uFbBlend * blendAllowed);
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
        flowSplat: this._link(FS_FLOW_SPLAT, VS_FLOW_SPLAT(this.useFloatFlow)),
        alphaInpaint: this._link(FS_ALPHA_INPAINT(this.useFloatFlow)),
        alphaSmooth: this._link(FS_ALPHA_SMOOTH(this.useFloatFlow)),
        alphaConf: this._link(FS_ALPHA_CONF(this.useFloatFlow)),
        confBlur: this._link(FS_CONF_BLUR),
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
    _link(fsSrc, vsSrc = null) {
      const gl = this.gl;
      const vs = vsSrc ? this._compile(gl.VERTEX_SHADER, vsSrc) : this.vsQuad;
      const fs = this._compile(gl.FRAGMENT_SHADER, fsSrc);
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error('Link-fout: ' + gl.getProgramInfoLog(p));
      }
      if (vsSrc) gl.deleteShader(vs);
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
