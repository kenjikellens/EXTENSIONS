(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  document.getElementById('ver').textContent = 'v' + chrome.runtime.getManifest().version;

  const fmtPx = (v) => `± ${v} px`;
  const fmtNum = (d) => (v) => (+v).toFixed(d);
  const presetDetails = {
    fast: 'Halve resolutie voor beweging, blokken van 32 px en een korte framebuffer. Dit vraagt het minst van de GPU.',
    balanced: 'Automatische resolutie voor beweging, blokken van 16 px en schatting in beide richtingen.',
    max: 'Volledige resolutie voor beweging tot 4K, blokken van 8 px en de grootste zoekbereiken. Dit vraagt het meest van de GPU.',
    custom: 'Pas de waarden hieronder aan. Je eigen profiel blijft bewaard als je naar een ander profiel wisselt.',
  };

  // type: range | select | check ; key = naam in presets/adv (of top-level voor 'top')
  const CONTROLS = [
    { group: 'g-general', top: true, key: 'mode', label: 'Aantal frames', type: 'select',
      options: [['2', '2x'], ['3', '3x'], ['4', '4x'], ['auto', 'Auto (schermfrequentie)']],
      hint: 'Stel het doel voor het aantal beelden per bronframe in. Je schermfrequentie begrenst de weergave.' },
    { group: 'g-profiles', top: true, key: 'preset', label: 'Actief profiel', type: 'select',
      options: Object.entries(SF.PROFILE_LABELS),
      hint: 'Kies Eigen profiel om de waarden hieronder aan te passen.' },
    { group: 'g-general', top: true, key: 'showBadge', label: 'Melding op de video', type: 'check',
      hint: 'Toont enkele seconden de geschatte bron-fps en het doel linksboven de video.' },

    { group: 'g-motion', key: 'maxMotion', label: 'Max. beweging per frame', type: 'range', min: 64, max: 768, step: 16, fmt: (v) => v + ' px',
      hint: 'Hoe ver iets tussen twee frames mag verplaatsen om nog gevonden te worden. Verhoog dit bij snelle camerabewegingen en sport.' },
    { group: 'g-motion', key: 'midRange', label: 'Verfijning midden', type: 'range', min: 16, max: 128, step: 8, fmt: fmtPx,
      hint: 'Zoekafstand van de middenstappen rond de grove schatting. Hoger = robuuster, maar trager.' },
    { group: 'g-motion', key: 'fineRange', label: 'Verfijning fijn', type: 'range', min: 2, max: 32, step: 2, fmt: fmtPx,
      hint: 'Zoekafstand van de fijnste stap. Bepaalt hoe precies randen worden gevolgd.' },
    { group: 'g-motion', key: 'blockSize', label: 'Blokgrootte', type: 'select', num: true,
      options: [[8, '8 px (scherpste randen, zwaarst)'], [16, '16 px'], [32, '32 px (lichtst)']],
      hint: 'Kleine blokken volgen objectranden nauwkeuriger. Bij 8 px en een automatisch bewegingsveld blijft de resolutie tot 2560 px breedte volledig.' },
    { group: 'g-motion', key: 'bidir', label: 'Beide richtingen', type: 'check',
      hint: 'Schat de beweging vooruit én achteruit. Vermindert ghosting als iets voor/achter iets anders schuift. Kost extra GPU.' },
    { group: 'g-motion', key: 'temporal', label: 'Vorig frame meenemen', type: 'check',
      hint: 'Gebruikt de bewegingen van het vorige frame als startpunt. Maakt beweging stabieler.' },
    { group: 'g-motion', key: 'lookahead', label: 'Extra frame-buffer (lookahead)', type: 'check',
      hint: 'Buffert 1 extra frame vooruit (~30 ms extra vertraging) om snelle bewegingen te controleren en decoder-haperingen op te vangen.' },
    { group: 'g-motion', key: 'smooth', label: 'Gladheid', type: 'range', min: 0, max: 3, step: 0.1, fmt: fmtNum(1),
      hint: 'Voorkeur voor gelijkmatige beweging in naburige blokken. 0 = geen voorkeur (meer ruis), hoger = rustiger beeld.' },

    { group: 'g-fallback', key: 'fbLo', label: 'Terugval begint bij', type: 'range', min: 0.02, max: 0.30, step: 0.01, fmt: fmtNum(2),
      hint: 'Matchfout vanaf waar hij langzaam terugvalt op het originele frame. Lager = voorzichtiger (minder artefacten, soms meer judder).' },
    { group: 'g-fallback', key: 'fbHi', label: 'Volledige terugval bij', type: 'range', min: 0.05, max: 0.50, step: 0.01, fmt: fmtNum(2),
      hint: 'Matchfout vanaf waar het volledig het originele frame is. Moet hoger zijn dan de waarde hierboven.' },
    { group: 'g-fallback', key: 'fbBlend', label: 'Maximale menging bij terugval', type: 'range', min: 0, max: 1, step: 0.05, fmt: (v) => Math.round(v * 100) + '%',
      hint: 'Bij 0% wordt het dichtstbijzijnde originele beeld herhaald. Een hogere waarde mengt vergelijkbare beelden om schokken te verminderen.' },
    { group: 'g-fallback', key: 'cutThr', label: 'Scènewissel-drempel', type: 'range', min: 0, max: 0.30, step: 0.01, fmt: (v) => (+v === 0 ? 'uit' : (+v).toFixed(2)),
      hint: 'Bij een harde cut wordt niet geïnterpoleerd. Lager = gevoeliger. Smeert het beeld bij een cut, zet dit lager; flikkert het bij snelle beweging, zet het hoger of uit.' },

    { group: 'g-perf', key: 'maxCanvas', label: 'Max. beeldbreedte', type: 'select', num: true,
      options: [[1280, '1280 px'], [1920, '1920 px'], [2560, '2560 px'], [3840, '3840 px (4K)']],
      hint: 'Resolutie waarin het nieuwe beeld wordt getekend. Lager = lichter voor de GPU bij 4K-video.' },
    { group: 'g-perf', key: 'flowResolution', label: 'Resolutie bewegingsveld', type: 'select',
      options: [['auto', 'Automatisch'], ['half', 'Halve resolutie'], ['full', 'Volledige resolutie (tot 4K)']],
      hint: 'Volledig kan fijne bewegende randen beter volgen. Half maakt de bewegingsberekening lichter. De beeldbreedte stel je apart in.' },
  ];

  let st = { ...SF.DEFAULTS };
  const els = {};

  function build() {
    for (const c of CONTROLS) {
      const row = document.createElement('div');
      row.className = 'item';
      const lab = document.createElement('label');
      lab.textContent = c.label;
      const ctl = document.createElement('div');
      ctl.className = 'ctl';
      let input;
      let val;
      if (c.type === 'range') {
        input = document.createElement('input');
        input.type = 'range'; input.min = c.min; input.max = c.max; input.step = c.step;
        val = document.createElement('span'); val.className = 'val';
        input.addEventListener('input', () => { val.textContent = c.fmt(input.value); });
        input.addEventListener('change', () => commit(c, +input.value));
        ctl.append(input, val);
      } else if (c.type === 'select') {
        input = document.createElement('select');
        for (const [v, t] of c.options) { const o = document.createElement('option'); o.value = v; o.textContent = t; input.append(o); }
        input.addEventListener('change', () => commit(c, c.num ? +input.value : input.value));
        ctl.append(input);
      } else {
        input = document.createElement('input');
        input.type = 'checkbox';
        input.addEventListener('change', () => commit(c, input.checked));
        ctl.append(input);
      }
      lab.htmlFor = (input.id = 'c-' + c.key);
      const hint = document.createElement('div');
      hint.className = 'hint';
      hint.textContent = c.hint;
      row.append(lab, ctl, hint);
      $(c.group).append(row);
      els[c.key] = { c, input, val };
    }
  }

  function render() {
    const eff = SF.effective(st);
    const custom = st.preset === 'custom';
    const activePreset = Object.hasOwn(SF.PROFILE_LABELS, st.preset) ? st.preset : 'balanced';
    for (const key in els) {
      const { c, input, val } = els[key];
      const v = c.key === 'preset' ? activePreset : (c.top ? st[key] : eff[key]);
      if (c.type === 'check') input.checked = !!v;
      else input.value = v;
      if (val) val.textContent = c.fmt(v);
      input.disabled = !c.top && !custom;
    }
    $('preset-detail').textContent = presetDetails[st.preset] ?? presetDetails.balanced;
    $('edit-custom').hidden = custom;
    $('edit-custom').textContent = st.adv ? 'Bewerk eigen profiel' : 'Maak eigen profiel';
    $('reset').disabled = st.preset === 'balanced';
  }

  let savedTimer = 0;
  function showStatus(message) {
    const s = $('saved');
    s.textContent = message;
    s.classList.add('on');
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => s.classList.remove('on'), 1200);
  }

  function apply(update) {
    Object.assign(st, update);
    render();
    chrome.storage.sync.set(update, () => {
      if (chrome.runtime.lastError) {
        showStatus('Opslaan mislukt');
        chrome.storage.sync.get(SF.DEFAULTS, load);
        return;
      }
      showStatus('Opgeslagen');
    });
  }

  function commit(c, value) {
    if (c.key === 'preset') apply(SF.settingsForPreset(st, value));
    else if (c.top) apply({ [c.key]: value });
    else apply({ adv: { ...SF.effective(st), [c.key]: value } });
  }

  function load(stored) {
    st = { ...SF.DEFAULTS, ...stored };
    render();
  }

  $('edit-custom').addEventListener('click', () => {
    apply(SF.settingsForPreset(st, 'custom'));
    els.preset.input.focus();
  });
  $('reset').addEventListener('click', () => apply({ preset: 'balanced' }));

  build();
  chrome.storage.sync.get(SF.DEFAULTS, load);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const k in changes) st[k] = changes[k].newValue ?? SF.DEFAULTS[k];
    render();
  });
})();
