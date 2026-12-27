/*
 * SmoothFrames – shared.js
 * Standaardwaarden, presets en vertaling van instellingen naar engine-parameters.
 * Wordt gebruikt door content.js, popup.js en options.js.
 */
(() => {
  'use strict';

  // Alle waarden die je in de optiepagina kunt aanpassen.
  const BASE = {
    maxMotion: 512,     // max. beweging per frame in px (grove stap)
    midRange: 80,       // ± px verfijning in de middenstappen
    fineRange: 16,      // ± px verfijning in de fijne stap
    blockSize: 16,      // blokgrootte in px van het vectorgrid vóór dichte upsampling (8 | 16 | 32)
    bidir: true,        // vectoren in beide richtingen (nodig voor echte occlusie-detectie)
    temporal: true,     // vectoren van het vorige frame als kandidaat gebruiken
    lookahead: true,    // +1 frame vooruitkijken voor vloeiendere timing en betere trajectvalidatie
    smooth: 3.0,        // voorkeur voor vloeiende, gelijke beweging (0 = geen)
    fbLo: 0.022,        // vanaf deze matchfout begint de terugval op het originele frame
    fbHi: 0.065,        // vanaf deze matchfout is het volledig het originele frame
    fbBlend: 0.15,      // terugval: 0 = frame herhalen, 1 = beide frames mengen
    cutThr: 0.07,       // scènewissel-drempel (0 = uit)
    flowResolution: 'auto',
    maxCanvas: 2560,    // max. breedte van het getekende beeld in px
  };

  const PRESETS = {
    fast: {
      ...BASE, maxMotion: 256, midRange: 48, fineRange: 8, blockSize: 32, smooth: 2.5,
      bidir: false, temporal: false, lookahead: false, flowResolution: 'half', maxCanvas: 1920,
    },
    balanced: { ...BASE },
    max: {
      ...BASE, maxMotion: 768, midRange: 128, fineRange: 32, blockSize: 8, smooth: 2.6,
      flowResolution: 'full', maxCanvas: 3840,
    },
  };

  const PROFILE_LABELS = {
    fast: 'Snel',
    balanced: 'Gebalanceerd',
    max: 'Maximaal',
    custom: 'Eigen profiel',
  };

  const DEFAULTS = {
    enabled: true,
    mode: 'auto',         // '2' | '3' | '4' | 'auto'
    preset: 'balanced',   // 'fast' | 'balanced' | 'max' | 'custom'
    adv: null,           // opgeslagen eigen profiel
    showBadge: true,
    disabledHosts: [],
  };

  /**
   * Resolves active interpolation settings by merging custom overrides or selecting a preset.
   * Reads preset selection and custom overrides from the stored settings object.
   */
  function effective(s) {
    if (s.preset === 'custom') return { ...BASE, ...(s.adv || {}) };
    return Object.hasOwn(PRESETS, s.preset) ? PRESETS[s.preset] : PRESETS.balanced;
  }

  function settingsForPreset(s, preset) {
    if (preset === 'custom' && !s.adv) return { preset, adv: { ...effective(s) } };
    return { preset };
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /**
   * Converts user-facing pixel/threshold settings into clamped shader parameters for SFEngine.
   * Ensures search ranges across all five pyramid levels stay within shader bounds.
   */
  function toEngineParams(e) {
    const fbLo = clamp(+e.fbLo, 0, 1);
    return {
      Rc: clamp(Math.ceil(e.maxMotion / 32), 1, 24),
      Rm16: clamp(Math.round(e.midRange / 16), 2, 8),
      Rm8: clamp(Math.round(e.midRange / 8), 2, 16),
      Rm4: clamp(Math.round(e.midRange / 8), 2, 12),
      Rf: clamp(Math.round(e.fineRange / 2), 1, 16),
      blockSize: [8, 16, 32].includes(+e.blockSize) ? +e.blockSize : 16,
      flowResolution: ['half', 'full'].includes(e.flowResolution) ? e.flowResolution : 'auto',
      bidir: !!e.bidir,
      temporal: !!e.temporal,
      lookahead: e.lookahead !== false,
      smooth: clamp(+e.smooth, 0, 5),
      fbLo,
      fbHi: Math.max(clamp(+e.fbHi, 0, 2), fbLo + 0.01),
      fbBlend: clamp(+e.fbBlend, 0, 1),
      cutThr: clamp(+e.cutThr, 0, 1),
    };
  }

  (typeof self !== 'undefined' ? self : window).SF = {
    BASE, PRESETS, PROFILE_LABELS, DEFAULTS, effective, settingsForPreset, toEngineParams,
  };
})();
