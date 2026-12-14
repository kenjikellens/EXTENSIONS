/*
 * SmoothFrames – shared.js
 * Standaardwaarden, presets en vertaling van instellingen naar engine-parameters.
 * Wordt gebruikt door content.js, popup.js en options.js.
 */
(() => {
  'use strict';

  // Alle waarden die je in de optiepagina kunt aanpassen.
  const BASE = {
    maxMotion: 192,     // max. beweging per frame in px (grove stap)
    midRange: 24,       // ± px verfijning in de middenstap
    fineRange: 6,       // ± px verfijning in de fijne stap
    blockSize: 16,      // blokgrootte in px van het uiteindelijke vectorveld (8 | 16 | 32)
    bidir: true,        // vectoren in beide richtingen (minder ghosting bij occlusie)
    temporal: true,     // vectoren van het vorige frame als kandidaat gebruiken
    smooth: 1.0,        // voorkeur voor vloeiende, gelijke beweging (0 = geen)
    fbLo: 0.08,         // vanaf deze matchfout begint de terugval op het originele frame
    fbHi: 0.25,         // vanaf deze matchfout is het volledig het originele frame
    fbBlend: 0.25,      // terugval: 0 = frame herhalen, 1 = beide frames mengen
    cutThr: 0.09,       // scènewissel-drempel (0 = uit)
    maxCanvas: 2560,    // max. breedte van het getekende beeld in px
  };

  const PRESETS = {
    fast: {
      ...BASE, maxMotion: 128, midRange: 16, fineRange: 4, blockSize: 32,
      bidir: false, temporal: false, maxCanvas: 1920,
    },
    balanced: { ...BASE },
    max: {
      ...BASE, maxMotion: 320, midRange: 32, fineRange: 8, blockSize: 8,
      fbLo: 0.07, fbHi: 0.22, maxCanvas: 3840,
    },
  };

  const DEFAULTS = {
    enabled: true,
    mode: '2',            // '2' | '3' | '4' | 'auto'
    preset: 'balanced',   // 'fast' | 'balanced' | 'max' | 'custom'
    adv: { ...BASE },     // waarden die gelden bij preset 'custom'
    showBadge: true,
    disabledHosts: [],
  };

  function effective(s) {
    if (s.preset === 'custom') return { ...BASE, ...(s.adv || {}) };
    return PRESETS[s.preset] || PRESETS.balanced;
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function toEngineParams(e) {
    const fbLo = clamp(+e.fbLo, 0, 1);
    return {
      Rc: clamp(Math.ceil(e.maxMotion / 32), 1, 16),
      Rm: clamp(Math.round(e.midRange / 8), 1, 6),
      Rf: clamp(Math.round(e.fineRange / 2), 1, 6),
      blockSize: [8, 16, 32].includes(+e.blockSize) ? +e.blockSize : 16,
      bidir: !!e.bidir,
      temporal: !!e.temporal,
      smooth: clamp(+e.smooth, 0, 5),
      fbLo,
      fbHi: Math.max(clamp(+e.fbHi, 0, 2), fbLo + 0.01),
      fbBlend: clamp(+e.fbBlend, 0, 1),
      cutThr: clamp(+e.cutThr, 0, 1),
    };
  }

  (typeof self !== 'undefined' ? self : window).SF = { BASE, PRESETS, DEFAULTS, effective, toEngineParams };
})();
