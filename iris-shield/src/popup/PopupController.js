import { ExtensionSettings } from '../shared/ExtensionSettings.js';
import { MessageProtocol } from '../shared/MessageProtocol.js';

/**
 * Controls the extension popup UI, synchronizing toggles, switch polyfills, and live tab stats.
 */
export class PopupController {
  /**
   * Binds DOM element references and initializes runtime state placeholders.
   * Does not access chrome.* APIs until init() runs on DOMContentLoaded.
   */
  constructor() {
    this.settings = new ExtensionSettings();
    this.activeTabId = null;
    this.currentHost = '';
    this.elements = {
      globalToggle: document.getElementById('global-toggle'),
      siteToggle: document.getElementById('site-toggle'),
      whiskerToggle: document.getElementById('whisker-toggle'),
      currentHost: document.getElementById('current-host'),
      statusBadge: document.getElementById('status-badge'),
      statFaces: document.getElementById('stat-faces'),
      statIrises: document.getElementById('stat-irises'),
      mediaMeta: document.getElementById('media-meta'),
      engineMeta: document.getElementById('engine-meta'),
      protectedNote: document.getElementById('protected-note'),
      openOptions: document.getElementById('open-options'),
    };
  }

  /**
   * Enhances switch inputs for browsers lacking native switch support, loads state, and binds listeners.
   * Queries the active tab and requests current detection counts and engine telemetry.
   */
  async init() {
    this.applySwitchFallbackIfNeeded();
    this.settings = await ExtensionSettings.loadFromStorage();

    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    this.activeTabId = activeTab?.id ?? null;
    this.currentHost = this.extractHostname(activeTab?.url);

    this.renderSettings();
    await this.refreshEngineStatus();
    await this.refreshStats();

    this.elements.globalToggle.addEventListener('change', async () => {
      await this.handleGlobalToggle();
    });
    this.elements.siteToggle.addEventListener('change', async () => {
      await this.handleSiteToggle();
    });
    this.elements.whiskerToggle.addEventListener('change', async () => {
      await this.handleWhiskerToggle();
    });
    this.elements.openOptions.addEventListener('click', async () => {
      await chrome.runtime.openOptionsPage();
    });
  }

  /**
   * Applies role="switch" and fallback styling only when native HTMLInputElement switch is unsupported.
   * Keeps native behavior intact on browsers that already implement <input type="checkbox" switch>.
   */
  applySwitchFallbackIfNeeded() {
    if ('switch' in HTMLInputElement.prototype) return;
    for (const input of [this.elements.globalToggle, this.elements.siteToggle, this.elements.whiskerToggle]) {
      input.setAttribute('role', 'switch');
      input.classList.add('switch-fallback');
    }
  }

  /**
   * Extracts a lowercase hostname from an HTTP/HTTPS tab URL, or returns empty string otherwise.
   * Prevents per-site pause entries from being stored for internal browser pages.
   */
  extractHostname(rawUrl) {
    if (!rawUrl) return '';
    try {
      const parsed = new URL(rawUrl);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.hostname.toLowerCase() : '';
    } catch {
      return '';
    }
  }

  /**
   * Persists the global enabled toggle state and refreshes popup visual indicators.
   * Writes updated settings to chrome.storage.local so active tabs react immediately.
   */
  async handleGlobalToggle() {
    this.settings.enabled = this.elements.globalToggle.checked;
    await this.settings.saveToStorage();
    this.renderSettings();
  }

  /**
   * Toggles the per-site pause state for the active tab's hostname and persists settings.
   * Updates aria-checked and the status badge immediately after saving.
   */
  async handleSiteToggle() {
    if (!this.currentHost) return;
    this.settings.toggleHostPaused(this.currentHost);
    await this.settings.saveToStorage();
    this.renderSettings();
  }

  /**
   * Persists the whisker paint toggle state and updates popup switch accessibility state.
   * Writes updated settings to chrome.storage.local so active tabs show or hide whiskers immediately.
   */
  async handleWhiskerToggle() {
    this.settings.whiskerEnabled = this.elements.whiskerToggle.checked;
    await this.settings.saveToStorage();
    this.renderSettings();
  }

  /**
   * Updates switch values, accessibility attributes, host label, and status badge in the popup DOM.
   * Disables the per-site switch when the global switch is off or on non-web tabs.
   */
  renderSettings() {
    const isHostActive = this.settings.isActiveForHost(this.currentHost);
    this.elements.globalToggle.checked = this.settings.enabled;
    this.elements.globalToggle.setAttribute('aria-checked', String(this.settings.enabled));

    this.elements.siteToggle.disabled = !this.settings.enabled || !this.currentHost;
    this.elements.siteToggle.checked = isHostActive && Boolean(this.currentHost);
    this.elements.siteToggle.setAttribute('aria-checked', String(this.elements.siteToggle.checked));

    this.elements.whiskerToggle.disabled = !this.settings.enabled;
    this.elements.whiskerToggle.checked = this.settings.whiskerEnabled;
    this.elements.whiskerToggle.setAttribute('aria-checked', String(this.settings.whiskerEnabled));

    this.elements.currentHost.textContent = this.currentHost || 'Niet beschikbaar op deze pagina';
    this.elements.statusBadge.textContent = isHostActive ? 'Actief' : 'Gepauzeerd';
    this.elements.statusBadge.classList.toggle('is-paused', !isHostActive);
  }

  /**
   * Fetches detection statistics for the active tab from BackgroundService and updates counters.
   * Shows the protected-media notice when at least one video stream could not be sampled.
   */
  async refreshStats() {
    if (typeof this.activeTabId !== 'number') return;
    try {
      const response = await chrome.runtime.sendMessage(
        MessageProtocol.createMessage(
          MessageProtocol.TARGETS.BACKGROUND,
          MessageProtocol.TYPES.GET_TAB_STATS,
          { tabId: this.activeTabId },
        ),
      );
      const stats = response?.stats ?? {};
      this.elements.statFaces.textContent = String(stats.femaleFaces ?? 0);
      this.elements.statIrises.textContent = String(stats.maskedIrises ?? 0);
      const imgCount = Number(stats.discoveredImages ?? 0);
      const vidCount = Number(stats.discoveredVideos ?? 0);
      this.elements.mediaMeta.textContent = `Gevonden media: ${imgCount} foto's · ${vidCount} video's`;
      if (stats.lastError) {
        this.elements.engineMeta.textContent = `Fout: ${stats.lastError}`;
      }
      this.elements.protectedNote.hidden = !(Number(stats.protectedMedia ?? 0) > 0);
    } catch {
      // Leave default zeroed counters if background stats are unavailable.
    }
  }

  /**
   * Fetches active backend and latency telemetry from BackgroundService for display in the popup.
   * Surfaces any model initialization error concisely if offscreen inference failed.
   */
  async refreshEngineStatus() {
    try {
      const response = await chrome.runtime.sendMessage(
        MessageProtocol.createMessage(
          MessageProtocol.TARGETS.BACKGROUND,
          MessageProtocol.TYPES.GET_ENGINE_STATUS,
        ),
      );
      const status = response?.status;
      if (!status) return;
      if (status.lastError) {
        this.elements.engineMeta.textContent = `Fout: ${status.lastError}`;
        return;
      }
      const timing = status.inferenceMs > 0 ? ` (${status.inferenceMs} ms)` : '';
      const modeText = this.settings.maskMode === 'all' ? 'alle gezichten' : `vrouw >= ${Math.round(this.settings.minFemaleConfidence * 100)}%`;
      this.elements.engineMeta.textContent = `Engine: ${status.activeBackend}${timing} · ${modeText}`;
    } catch {
      // Ignore transient status lookup failures.
    }
  }
}
