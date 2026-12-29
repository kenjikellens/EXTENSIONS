import { ExtensionSettings } from '../shared/ExtensionSettings.js';
import { MessageProtocol } from '../shared/MessageProtocol.js';

/**
 * Manages the Advanced Options page, binding sliders, selects, switches, and engine diagnostics.
 */
export class OptionsController {
  static DEBUG_PRESETS = {
    all: {
      label: 'Volledig (detectiesysteem + alle AI-punten)',
      layers: { debugShowBoxes: true, debugShowFaceMesh: true, debugShowEyes: true, debugShowIrises: true },
    },
    eyes: {
      label: 'Alleen ogen (oogleden + irispunten)',
      layers: { debugShowBoxes: false, debugShowFaceMesh: false, debugShowEyes: true, debugShowIrises: true },
    },
    face: {
      label: 'Alleen gezicht (detectiekader + 468 mesh-punten)',
      layers: { debugShowBoxes: true, debugShowFaceMesh: true, debugShowEyes: false, debugShowIrises: false },
    },
    irises: {
      label: 'Alleen pupillen (10 ruwe iris-/pupilpunten)',
      layers: { debugShowBoxes: false, debugShowFaceMesh: false, debugShowEyes: false, debugShowIrises: true },
    },
    detection: {
      label: 'Detectie (alleen gezichtskaders en geslachtsscore)',
      layers: { debugShowBoxes: true, debugShowFaceMesh: false, debugShowEyes: false, debugShowIrises: false },
    },
  };

  /**
   * Captures all DOM control references on options.html.
   * Defers loading persisted values until init() runs after DOMContentLoaded.
   */
  constructor() {
    this.settings = new ExtensionSettings();
    this.elements = {
      maskMode: document.getElementById('mask-mode'),
      femaleConfidence: document.getElementById('female-confidence'),
      femaleConfidenceOut: document.getElementById('female-confidence-out'),
      detectorConfidence: document.getElementById('detector-confidence'),
      detectorConfidenceOut: document.getElementById('detector-confidence-out'),
      inferenceDimension: document.getElementById('inference-dimension'),
      irisScale: document.getElementById('iris-scale'),
      irisScaleOut: document.getElementById('iris-scale-out'),
      maskOpacity: document.getElementById('mask-opacity'),
      maskOpacityOut: document.getElementById('mask-opacity-out'),
      clipEyelids: document.getElementById('clip-eyelids'),
      videoInterval: document.getElementById('video-interval'),
      videoIntervalOut: document.getElementById('video-interval-out'),
      videoInferenceDimension: document.getElementById('video-inference-dimension'),
      videoRenderDimension: document.getElementById('video-render-dimension'),
      videoBufferSync: document.getElementById('video-buffer-sync'),
      videoBufferDelay: document.getElementById('video-buffer-delay'),
      videoBufferDelayOut: document.getElementById('video-buffer-delay-out'),
      fastVideoTracking: document.getElementById('fast-video-tracking'),
      motionCompensation: document.getElementById('motion-compensation'),
      minElementSize: document.getElementById('min-element-size'),
      minElementSizeOut: document.getElementById('min-element-size-out'),
      backendSelect: document.getElementById('backend-select'),
      debugOverlay: document.getElementById('debug-overlay'),
      debugPresetTabs: Array.from(document.querySelectorAll('#debug-preset-tabs [role="tab"]')),
      debugPresetStatus: document.getElementById('debug-preset-status'),
      debugShowBoxes: document.getElementById('debug-show-boxes'),
      debugShowFaceMesh: document.getElementById('debug-show-facemesh'),
      debugShowEyes: document.getElementById('debug-show-eyes'),
      debugShowIrises: document.getElementById('debug-show-irises'),
      debugHideMasks: document.getElementById('debug-hide-masks'),
      pausedSites: document.getElementById('paused-sites'),
      engineStatusText: document.getElementById('engine-status-text'),
      resetDefaults: document.getElementById('reset-defaults'),
    };
  }

  /**
   * Applies switch fallbacks, loads persisted settings, attaches input listeners, and polls engine status.
   * Synchronizes external storage changes from the popup immediately into the options UI.
   */
  async init() {
    this.applySwitchFallbackIfNeeded();
    this.settings = await ExtensionSettings.loadFromStorage();
    this.render();
    this.bindEvents();
    await this.refreshEngineStatus();

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local' || !changes[ExtensionSettings.STORAGE_KEY]) return;
      this.settings = new ExtensionSettings(changes[ExtensionSettings.STORAGE_KEY].newValue ?? {});
      this.render();
    });
  }

  /**
   * Applies role="switch" and fallback styling when native HTMLInputElement switch is unsupported.
   * Preserves native switch semantics on browsers that already implement the attribute.
   */
  applySwitchFallbackIfNeeded() {
    if ('switch' in HTMLInputElement.prototype) return;
    const switches = [
      this.elements.clipEyelids,
      this.elements.videoBufferSync,
      this.elements.fastVideoTracking,
      this.elements.motionCompensation,
      this.elements.debugOverlay,
      this.elements.debugShowBoxes,
      this.elements.debugShowFaceMesh,
      this.elements.debugShowEyes,
      this.elements.debugShowIrises,
      this.elements.debugHideMasks,
    ];
    for (const input of switches) {
      input.setAttribute('role', 'switch');
      input.classList.add('switch-fallback');
    }
  }

  /**
   * Binds live input and change listeners so every tweak persists immediately to chrome.storage.local.
   * Also connects the reset-defaults action button.
   */
  bindEvents() {
    const saveFromInputs = async () => {
      this.readInputsIntoSettings();
      this.renderOutputs();
      await this.settings.saveToStorage();
    };

    const liveControls = [
      this.elements.maskMode,
      this.elements.femaleConfidence,
      this.elements.detectorConfidence,
      this.elements.inferenceDimension,
      this.elements.irisScale,
      this.elements.maskOpacity,
      this.elements.clipEyelids,
      this.elements.videoInterval,
      this.elements.videoInferenceDimension,
      this.elements.videoRenderDimension,
      this.elements.videoBufferSync,
      this.elements.videoBufferDelay,
      this.elements.fastVideoTracking,
      this.elements.motionCompensation,
      this.elements.minElementSize,
      this.elements.backendSelect,
      this.elements.debugOverlay,
      this.elements.debugShowBoxes,
      this.elements.debugShowFaceMesh,
      this.elements.debugShowEyes,
      this.elements.debugShowIrises,
      this.elements.debugHideMasks,
    ];

    for (const control of liveControls) {
      control.addEventListener('input', () => {
        saveFromInputs();
      });
      control.addEventListener('change', () => {
        saveFromInputs();
      });
    }

    this.bindDebugPresetTabs();

    this.elements.resetDefaults.addEventListener('click', async () => {
      const preservedEnabled = this.settings.enabled;
      const preservedPaused = [...this.settings.pausedHosts];
      this.settings = new ExtensionSettings({
        ...ExtensionSettings.createDefaults(),
        enabled: preservedEnabled,
        pausedHosts: preservedPaused,
      });
      this.render();
      await this.settings.saveToStorage();
    });
  }

  /**
   * Binds click and keyboard arrow navigation for diagnostic layer sub-tabs.
   * Applying a preset updates all individual AI/detection switches and persists immediately.
   */
  bindDebugPresetTabs() {
    const tabs = this.elements.debugPresetTabs;
    if (!tabs.length) return;

    const activateTab = async (tab) => {
      const presetKey = tab.dataset.preset;
      const spec = OptionsController.DEBUG_PRESETS[presetKey];
      if (!spec) return;

      this.settings = new ExtensionSettings({
        ...this.settings.toPlainObject(),
        debugPreset: presetKey,
        ...spec.layers,
      });
      this.render();
      await this.settings.saveToStorage();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(tab));
      tab.addEventListener('keydown', (event) => {
        let nextIndex = -1;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex < 0) return;

        event.preventDefault();
        tabs[nextIndex].focus();
        activateTab(tabs[nextIndex]);
      });
    });
  }

  /**
   * Determines which diagnostic preset matches the currently enabled AI and detection switches.
   * Returns 'custom' when an arbitrary combination is active.
   */
  resolveMatchingPreset(settings) {
    for (const [key, spec] of Object.entries(OptionsController.DEBUG_PRESETS)) {
      const matches = Object.entries(spec.layers).every(([field, val]) => settings[field] === val);
      if (matches) return key;
    }
    return 'custom';
  }

  /**
   * Reads current form control values into this.settings with numeric validation via ExtensionSettings.
   * Resolves matching preset automatically when individual debug switches change.
   */
  readInputsIntoSettings() {
    const candidate = {
      ...this.settings.toPlainObject(),
      maskMode: this.elements.maskMode.value,
      minFemaleConfidence: Number(this.elements.femaleConfidence.value) / 100,
      faceDetectorConfidence: Number(this.elements.detectorConfidence.value) / 100,
      maxInferenceDimension: Number(this.elements.inferenceDimension.value),
      irisScale: Number(this.elements.irisScale.value),
      maskOpacity: Number(this.elements.maskOpacity.value) / 100,
      clipToEyelids: this.elements.clipEyelids.checked,
      videoIntervalMs: Number(this.elements.videoInterval.value),
      videoInferenceDimension: Number(this.elements.videoInferenceDimension.value),
      videoRenderDimension: Number(this.elements.videoRenderDimension.value),
      videoBufferSync: this.elements.videoBufferSync.checked,
      videoBufferDelayMs: Number(this.elements.videoBufferDelay.value),
      fastVideoTracking: this.elements.fastVideoTracking.checked,
      motionCompensation: this.elements.motionCompensation.checked,
      minElementSizePx: Number(this.elements.minElementSize.value),
      backend: this.elements.backendSelect.value,
      debugOverlay: this.elements.debugOverlay.checked,
      debugShowBoxes: this.elements.debugShowBoxes.checked,
      debugShowFaceMesh: this.elements.debugShowFaceMesh.checked,
      debugShowEyes: this.elements.debugShowEyes.checked,
      debugShowIrises: this.elements.debugShowIrises.checked,
      debugHideMasks: this.elements.debugHideMasks.checked,
    };
    candidate.debugPreset = this.resolveMatchingPreset(candidate);
    this.settings = new ExtensionSettings(candidate);
    this.renderDebugPresetTabs();
  }

  /**
   * Populates every form control, switch aria state, and paused-host list from this.settings.
   * Calls renderOutputs() so slider percentage/scale labels stay synchronized.
   */
  render() {
    this.elements.maskMode.value = this.settings.maskMode;
    this.elements.femaleConfidence.value = String(Math.round(this.settings.minFemaleConfidence * 100));
    this.elements.detectorConfidence.value = String(Math.round(this.settings.faceDetectorConfidence * 100));
    this.elements.inferenceDimension.value = String(this.settings.maxInferenceDimension);
    this.elements.irisScale.value = this.settings.irisScale.toFixed(2);
    this.elements.maskOpacity.value = String(Math.round(this.settings.maskOpacity * 100));
    this.elements.clipEyelids.checked = this.settings.clipToEyelids;
    this.elements.clipEyelids.setAttribute('aria-checked', String(this.settings.clipToEyelids));
    this.elements.videoInterval.value = String(this.settings.videoIntervalMs);
    this.elements.videoInferenceDimension.value = String(this.settings.videoInferenceDimension);
    this.elements.videoRenderDimension.value = String(this.settings.videoRenderDimension);
    this.elements.videoBufferSync.checked = this.settings.videoBufferSync;
    this.elements.videoBufferSync.setAttribute('aria-checked', String(this.settings.videoBufferSync));
    this.elements.videoBufferDelay.value = String(this.settings.videoBufferDelayMs);
    this.elements.videoBufferDelay.disabled = !this.settings.videoBufferSync;
    this.elements.fastVideoTracking.checked = this.settings.fastVideoTracking;
    this.elements.fastVideoTracking.setAttribute('aria-checked', String(this.settings.fastVideoTracking));
    this.elements.motionCompensation.checked = this.settings.motionCompensation;
    this.elements.motionCompensation.setAttribute('aria-checked', String(this.settings.motionCompensation));
    this.elements.minElementSize.value = String(this.settings.minElementSizePx);
    this.elements.backendSelect.value = this.settings.backend;
    this.elements.debugOverlay.checked = this.settings.debugOverlay;
    this.elements.debugOverlay.setAttribute('aria-checked', String(this.settings.debugOverlay));

    const switchFields = [
      ['debugShowBoxes', this.elements.debugShowBoxes],
      ['debugShowFaceMesh', this.elements.debugShowFaceMesh],
      ['debugShowEyes', this.elements.debugShowEyes],
      ['debugShowIrises', this.elements.debugShowIrises],
      ['debugHideMasks', this.elements.debugHideMasks],
    ];
    for (const [key, input] of switchFields) {
      input.checked = this.settings[key];
      input.setAttribute('aria-checked', String(this.settings[key]));
    }
    this.renderDebugPresetTabs();

    this.elements.pausedSites.textContent = this.settings.pausedHosts.length > 0
      ? this.settings.pausedHosts.join(', ')
      : 'Geen gepauzeerde websites.';

    this.renderOutputs();
  }

  /**
   * Synchronizes diagnostic sub-tab ARIA states, roving tabindex, and status description.
   * Highlights the matching preset tab or reports a custom combination.
   */
  renderDebugPresetTabs() {
    const activePreset = this.resolveMatchingPreset(this.settings);
    const tabs = this.elements.debugPresetTabs;
    tabs.forEach((tab, index) => {
      const selected = tab.dataset.preset === activePreset;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected || (activePreset === 'custom' && index === 0) ? 0 : -1;
    });

    if (this.elements.debugPresetStatus) {
      const presetInfo = OptionsController.DEBUG_PRESETS[activePreset];
      this.elements.debugPresetStatus.textContent = presetInfo
        ? `Actief: ${presetInfo.label}.`
        : 'Actief: Aangepaste laagcombinatie.';
    }
  }

  /**
   * Updates all live numeric <output> elements next to range sliders.
   * Pure DOM presentation update derived from current this.settings values.
   */
  renderOutputs() {
    this.elements.femaleConfidenceOut.textContent = `${Math.round(this.settings.minFemaleConfidence * 100)}%`;
    this.elements.detectorConfidenceOut.textContent = `${Math.round(this.settings.faceDetectorConfidence * 100)}%`;
    this.elements.irisScaleOut.textContent = `${this.settings.irisScale.toFixed(2)}x`;
    this.elements.maskOpacityOut.textContent = `${Math.round(this.settings.maskOpacity * 100)}%`;
    this.elements.videoIntervalOut.textContent = this.settings.videoIntervalMs === 0 ? '0 ms (direct)' : `${this.settings.videoIntervalMs} ms`;
    this.elements.videoBufferDelayOut.textContent = `${this.settings.videoBufferDelayMs} ms`;
    this.elements.minElementSizeOut.textContent = `${this.settings.minElementSizePx} px`;
  }

  /**
   * Queries BackgroundService for active inference backend, timing, and error diagnostics.
   * Updates the status banner at the top of the Advanced Options page.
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
        this.elements.engineStatusText.textContent = `Engine-fout (${status.activeBackend}): ${status.lastError}`;
        return;
      }
      const timing = status.inferenceMs > 0 ? ` · Laatste frame: ${status.inferenceMs} ms` : ' · Wacht op eerste media-analyse';
      this.elements.engineStatusText.textContent = `Actieve backend: ${status.activeBackend}${timing}`;
    } catch {
      this.elements.engineStatusText.textContent = 'Engine-status kon niet worden opgehaald.';
    }
  }
}
