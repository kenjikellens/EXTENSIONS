import { ExtensionSettings } from '../shared/ExtensionSettings.js';
import { MessageProtocol } from '../shared/MessageProtocol.js';
import { PortraitPreview } from './PortraitPreview.js';

const byId = (id) => document.getElementById(id);
const settingKeys = {
  'female-confidence': 'minFemaleConfidence',
  'detector-confidence': 'faceDetectorConfidence',
  'inference-dimension': 'maxInferenceDimension',
  'clip-eyelids': 'clipToEyelids',
  'video-interval': 'videoIntervalMs',
  'video-buffer-delay': 'videoBufferDelayMs',
  'min-element-size': 'minElementSizePx',
  'backend-select': 'backend',
  'debug-show-facemesh': 'debugShowFaceMesh',
};
const percentages = new Set([
  'minFemaleConfidence', 'faceDetectorConfidence', 'irisRoundness', 'irisEdgeFade',
  'eyelidMargin', 'maskOpacity', 'whiskerOpacity',
]);
const position = ['whiskerOffsetX', 'whiskerOffsetY', 'whiskerAngle'];

function formatValue(key, value) {
  if (key.endsWith('Scale')) return value.toFixed(2).replace('.', ',') + '×';
  if (key.endsWith('Color')) return value.toUpperCase();
  if (key.endsWith('Ms')) return value + ' ms';
  if (key.endsWith('Px')) return value + ' px';
  const sign = (position.includes(key) || key === 'eyelidMargin') && value > 0 ? '+' : '';
  return sign + value + (key === 'whiskerAngle' ? '°' : '%');
}

export class OptionsController {
  constructor() {
    this.fields = Array.from(document.querySelectorAll('input, select'), (input) => {
      const key = settingKeys[input.id] ?? input.id.replace(/-(\w)/g, (_, c) => c.toUpperCase());
      if (input.type === 'checkbox') input.setAttribute('role', 'switch');
      return { input, key, output: byId(input.id + '-out') };
    });
    this.preview = new PortraitPreview((offsets, commit) => this.update(offsets, commit));
    this.pending = null;
    this.saving = false;
  }

  async init() {
    this.settings = await ExtensionSettings.loadFromStorage();
    this.bindEvents();
    this.selectPage();
    byId('version').textContent = 'Iris Shield  ' + chrome.runtime.getManifest().version;
    chrome.storage.onChanged.addListener((changes, area) => {
      const change = changes[ExtensionSettings.STORAGE_KEY];
      if (!change || area !== 'local') return;
      const incoming = new ExtensionSettings(change.newValue);
      // A storage event can arrive while a newer drag position is on screen.
      if (this.pending || this.saving) {
        this.settings.enabled = incoming.enabled;
        this.settings.pausedHosts = incoming.pausedHosts;
        return;
      }
      this.settings = incoming;
      this.render();
    });
  }

  selectPage() {
    const panels = [...document.querySelectorAll('.panel')];
    const page = panels.find((p) => '#' + p.id === location.hash) ?? panels[0];
    for (const panel of panels) panel.hidden = panel !== page;
    for (const link of document.querySelectorAll('nav a')) {
      if (link.hash === '#' + page.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    document.querySelector('h1').textContent = page.dataset.title;
    document.title = page.dataset.title + ' · Iris Shield';
    byId('enable-paint').hidden = page.id !== 'paint';
    this.preview.select(page.id);
    if (page.id === 'debug') this.refreshEngineStatus();
    this.render();
    window.scrollTo(0, 0);
  }

  bindEvents() {
    for (const link of document.querySelectorAll('nav a')) {
      link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
        this.selectPage();
      });
    }
    window.addEventListener('hashchange', () => this.selectPage());
    window.addEventListener('pagehide', () => this.flush());
    for (const { input, key } of this.fields) {
      const read = () => {
        if (input.type === 'checkbox') return input.checked;
        if (typeof this.settings[key] !== 'number') return input.value;
        return Number(input.value) / (percentages.has(key) ? 100 : 1);
      };
      input.addEventListener('input', () => this.update({ [key]: read() }, false));
      input.addEventListener('change', () => this.update({ [key]: read() }, true));
    }
    for (const button of document.querySelectorAll('[data-color]')) {
      button.addEventListener('click', () => this.update({ whiskerColor: button.dataset.color }));
    }
    byId('reset-position').addEventListener('click', () => {
      const defaults = ExtensionSettings.createDefaults();
      this.update(Object.fromEntries(position.map((key) => [key, defaults[key]])));
    });
    byId('reset-defaults').addEventListener('click', () => {
      if (!confirm('Alle instellingen herstellen? Gepauzeerde websites blijven behouden.')) return;
      const { enabled, pausedHosts } = this.settings;
      this.update({ ...ExtensionSettings.createDefaults(), enabled, pausedHosts });
    });
  }

  update(patch, commit = true) {
    this.preview.original = false;
    this.settings = new ExtensionSettings({ ...this.settings.toPlainObject(), ...patch });
    this.render();
    byId('save-status').textContent = 'Opslaan…';
    clearTimeout(this.pending);
    // Keep continuous pointer motion local to the preview, then commit the last value.
    this.pending = setTimeout(() => this.flush(), 150);
    if (commit) this.flush();
  }

  async flush() {
    if (!this.pending || this.saving) return;
    clearTimeout(this.pending);
    this.pending = null;
    this.saving = true;
    try {
      await this.settings.saveToStorage();
      if (!this.pending) byId('save-status').textContent = 'Lokaal opgeslagen';
    } catch {
      byId('save-status').textContent = 'Opslaan mislukt';
    } finally {
      this.saving = false;
      if (this.pending) this.flush();
    }
  }

  render() {
    for (const { input, key, output } of this.fields) {
      const setting = this.settings[key];
      const value = percentages.has(key) ? Math.round(setting * 100) : setting;
      if (input.type === 'checkbox') input.checked = value;
      else if (input.value !== String(value)) input.value = value;
      if (output) output.value = formatValue(key, value);
      if (input.type === 'range') {
        const pct = 100 * (value - input.min) / (input.max - input.min);
        input.style.setProperty('--progress', pct + '%');
        input.setAttribute('aria-valuetext', output.value);
      }
    }
    byId('video-buffer-delay').disabled = !this.settings.videoBufferSync;
    byId('female-confidence').disabled = this.settings.maskMode === 'all';
    byId('iris-heart-color-field').hidden = this.settings.irisStyle !== 'black-heart';
    byId('paused-sites').textContent = this.settings.pausedHosts.join(', ') || 'Geen gepauzeerde websites.';
    for (const button of document.querySelectorAll('[data-color]')) {
      button.setAttribute('aria-pressed', String(button.dataset.color === this.settings.whiskerColor));
    }
    this.preview.render(this.settings);
  }

  async refreshEngineStatus() {
    const label = byId('engine-status-text');
    try {
      const { status } = await chrome.runtime.sendMessage(MessageProtocol.createMessage(
        MessageProtocol.TARGETS.BACKGROUND, MessageProtocol.TYPES.GET_ENGINE_STATUS,
      ));
      const timing = status.inferenceMs > 0 ? status.inferenceMs + ' ms per beeld' : 'Wacht op de eerste analyse';
      label.textContent = status.activeBackend + ' · ' + (status.lastError || timing);
    } catch {
      label.textContent = 'Status kon niet worden opgehaald.';
    }
  }
}
