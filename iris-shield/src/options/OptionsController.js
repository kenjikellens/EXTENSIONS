import { ExtensionSettings } from '../shared/ExtensionSettings.js';
import { MessageProtocol } from '../shared/MessageProtocol.js';

/**
 * Manages the Advanced Options page, binding sliders, selects, switches, and engine diagnostics.
 */
export class OptionsController {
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
      irisStyle: document.getElementById('iris-style'),
      irisHeartColorField: document.getElementById('iris-heart-color-field'),
      irisHeartColor: document.getElementById('iris-heart-color'),
      irisHeartColorOut: document.getElementById('iris-heart-color-out'),
      irisScale: document.getElementById('iris-scale'),
      irisScaleOut: document.getElementById('iris-scale-out'),
      irisRoundness: document.getElementById('iris-roundness'),
      irisRoundnessOut: document.getElementById('iris-roundness-out'),
      irisEdgeFade: document.getElementById('iris-edge-fade'),
      irisEdgeFadeOut: document.getElementById('iris-edge-fade-out'),
      eyelidMargin: document.getElementById('eyelid-margin'),
      eyelidMarginOut: document.getElementById('eyelid-margin-out'),
      maskOpacity: document.getElementById('mask-opacity'),
      maskOpacityOut: document.getElementById('mask-opacity-out'),
      clipEyelids: document.getElementById('clip-eyelids'),
      whiskerEnabled: document.getElementById('whisker-enabled'),
      whiskerColor: document.getElementById('whisker-color'),
      whiskerColorOut: document.getElementById('whisker-color-out'),
      whiskerOpacity: document.getElementById('whisker-opacity'),
      whiskerOpacityOut: document.getElementById('whisker-opacity-out'),
      whiskerScale: document.getElementById('whisker-scale'),
      whiskerScaleOut: document.getElementById('whisker-scale-out'),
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
      this.elements.whiskerEnabled,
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
      this.elements.irisStyle,
      this.elements.irisHeartColor,
      this.elements.irisScale,
      this.elements.irisRoundness,
      this.elements.irisEdgeFade,
      this.elements.eyelidMargin,
      this.elements.maskOpacity,
      this.elements.clipEyelids,
      this.elements.whiskerEnabled,
      this.elements.whiskerColor,
      this.elements.whiskerOpacity,
      this.elements.whiskerScale,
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
   * Reads current form control values into this.settings with numeric validation via ExtensionSettings.
   * Updates only in-memory settings fields before persistence.
   */
  readInputsIntoSettings() {
    this.settings = new ExtensionSettings({
      ...this.settings.toPlainObject(),
      maskMode: this.elements.maskMode.value,
      minFemaleConfidence: Number(this.elements.femaleConfidence.value) / 100,
      faceDetectorConfidence: Number(this.elements.detectorConfidence.value) / 100,
      maxInferenceDimension: Number(this.elements.inferenceDimension.value),
      irisStyle: this.elements.irisStyle.value,
      irisHeartColor: this.elements.irisHeartColor.value,
      irisScale: Number(this.elements.irisScale.value),
      irisRoundness: Number(this.elements.irisRoundness.value) / 100,
      irisEdgeFade: Number(this.elements.irisEdgeFade.value) / 100,
      eyelidMargin: Number(this.elements.eyelidMargin.value) / 100,
      maskOpacity: Number(this.elements.maskOpacity.value) / 100,
      clipToEyelids: this.elements.clipEyelids.checked,
      whiskerEnabled: this.elements.whiskerEnabled.checked,
      whiskerColor: this.elements.whiskerColor.value,
      whiskerOpacity: Number(this.elements.whiskerOpacity.value) / 100,
      whiskerScale: Number(this.elements.whiskerScale.value),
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
    });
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
    this.elements.irisStyle.value = this.settings.irisStyle;
    this.elements.irisHeartColor.value = this.settings.irisHeartColor;
    this.elements.irisScale.value = this.settings.irisScale.toFixed(2);
    this.elements.irisRoundness.value = String(Math.round(this.settings.irisRoundness * 100));
    this.elements.irisEdgeFade.value = String(Math.round(this.settings.irisEdgeFade * 100));
    this.elements.eyelidMargin.value = String(Math.round(this.settings.eyelidMargin * 100));
    this.elements.maskOpacity.value = String(Math.round(this.settings.maskOpacity * 100));
    this.elements.clipEyelids.checked = this.settings.clipToEyelids;
    this.elements.clipEyelids.setAttribute('aria-checked', String(this.settings.clipToEyelids));
    this.elements.whiskerEnabled.checked = this.settings.whiskerEnabled;
    this.elements.whiskerEnabled.setAttribute('aria-checked', String(this.settings.whiskerEnabled));
    this.elements.whiskerColor.value = this.settings.whiskerColor;
    this.elements.whiskerOpacity.value = String(Math.round(this.settings.whiskerOpacity * 100));
    this.elements.whiskerScale.value = this.settings.whiskerScale.toFixed(2);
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

    this.elements.pausedSites.textContent = this.settings.pausedHosts.length > 0
      ? this.settings.pausedHosts.join(', ')
      : 'Geen gepauzeerde websites.';

    this.renderOutputs();
  }

  /**
   * Updates all live numeric <output> elements next to range sliders.
   * Pure DOM presentation update derived from current this.settings values.
   */
  renderOutputs() {
    const marginPct = Math.round(this.settings.eyelidMargin * 100);
    this.elements.femaleConfidenceOut.textContent = `${Math.round(this.settings.minFemaleConfidence * 100)}%`;
    this.elements.detectorConfidenceOut.textContent = `${Math.round(this.settings.faceDetectorConfidence * 100)}%`;
    this.elements.irisHeartColorField.hidden = this.settings.irisStyle !== 'black-heart';
    this.elements.irisHeartColorOut.textContent = this.settings.irisHeartColor.toUpperCase();
    this.elements.irisScaleOut.textContent = `${this.settings.irisScale.toFixed(2)}x`;
    this.elements.irisRoundnessOut.textContent = `${Math.round(this.settings.irisRoundness * 100)}%`;
    this.elements.irisEdgeFadeOut.textContent = `${Math.round(this.settings.irisEdgeFade * 100)}%`;
    this.elements.eyelidMarginOut.textContent = marginPct > 0 ? `+${marginPct}%` : `${marginPct}%`;
    this.elements.maskOpacityOut.textContent = `${Math.round(this.settings.maskOpacity * 100)}%`;
    this.elements.whiskerColorOut.textContent = this.settings.whiskerColor.toUpperCase();
    this.elements.whiskerOpacityOut.textContent = `${Math.round(this.settings.whiskerOpacity * 100)}%`;
    this.elements.whiskerScaleOut.textContent = `${this.settings.whiskerScale.toFixed(2)}x`;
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
