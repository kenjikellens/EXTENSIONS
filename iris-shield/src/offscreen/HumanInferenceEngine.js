import Human from '@vladmandic/human';

/**
 * Wraps the @vladmandic/human neural network pipeline for local face, gender, and iris detection.
 */
export class HumanInferenceEngine {
  static EXPECTED_MODEL_COUNT = 4;

  /**
   * Initializes engine state and holds the lazy singleton Human initialization promise.
   * Defers loading model weights until the first detection request arrives.
   */
  constructor(modelBaseUrl = chrome.runtime.getURL('models/')) {
    this.modelBaseUrl = modelBaseUrl;
    this.human = null;
    this.initPromise = null;
    this.requestedBackend = 'auto';
    this.activeBackend = 'stand-by';
  }

  /**
   * Loads and warms up local face, mesh, iris, and gender models using the requested backend.
   * Automatically falls back from WebGL to CPU when hardware acceleration or model loading fails.
   */
  async initialize(preferredBackend = 'auto') {
    const normalizedBackend = ['auto', 'webgl', 'cpu'].includes(preferredBackend) ? preferredBackend : 'auto';
    if (this.human && this.requestedBackend === normalizedBackend) return this.human;
    if (this.initPromise && this.requestedBackend === normalizedBackend) return this.initPromise;

    this.requestedBackend = normalizedBackend;
    this.human = null;
    this.initPromise = (async () => {
      if (normalizedBackend === 'cpu') {
        return this.bootBackend('cpu');
      }
      try {
        return await this.bootBackend('webgl');
      } catch {
        return await this.bootBackend('cpu');
      }
    })();

    try {
      this.human = await this.initPromise;
      this.activeBackend = this.human.tf?.getBackend?.() ?? this.human.config?.backend ?? normalizedBackend;
      return this.human;
    } catch (error) {
      this.initPromise = null;
      throw error;
    }
  }

  /**
   * Instantiates Human on a specific TensorFlow backend, verifies all 4 models loaded, and warms up.
   * Retries once without IndexedDB cache if cached model weights appear incomplete.
   */
  async bootBackend(backend, cacheModels = true) {
    const instance = new Human(this.buildConfig(backend, cacheModels));
    await instance.load();
    const stats = instance.models?.stats?.();
    const loadedCount = stats?.numLoadedModels ?? 0;

    if (loadedCount < HumanInferenceEngine.EXPECTED_MODEL_COUNT) {
      if (cacheModels) {
        return this.bootBackend(backend, false);
      }
      throw new Error(`Slechts ${loadedCount}/${HumanInferenceEngine.EXPECTED_MODEL_COUNT} AI-modellen geladen`);
    }

    await instance.warmup();
    return instance;
  }

  /**
   * Builds the minimal Human configuration enabling face detection, mesh, iris landmarks, and gender.
   * Disables body, hand, object, emotion, and caching so every frame is evaluated independently.
   */
  buildConfig(backend, cacheModels = true) {
    return {
      backend,
      modelBasePath: this.modelBaseUrl,
      wasmPath: this.modelBaseUrl,
      cacheModels,
      validateModels: false,
      debug: false,
      async: false,
      warmup: 'none',
      cacheSensitivity: 0,
      skipAllowed: false,
      softwareKernels: true,
      filter: { enabled: false, return: false },
      gesture: { enabled: false },
      body: { enabled: false },
      hand: { enabled: false },
      object: { enabled: false },
      segmentation: { enabled: false },
      face: {
        enabled: true,
        detector: {
          enabled: true,
          modelPath: 'blazeface.json',
          rotation: true,
          maxDetected: 12,
          skipFrames: 0,
          skipTime: 0,
          minConfidence: 0.25,
          iouThreshold: 0.3,
          scale: 1.4,
        },
        mesh: {
          enabled: true,
          modelPath: 'facemesh.json',
          keepInvalid: false,
        },
        iris: {
          enabled: true,
          modelPath: 'iris.json',
          scale: 2.3,
        },
        description: {
          enabled: true,
          modelPath: 'faceres.json',
          skipFrames: 0,
          skipTime: 0,
          minConfidence: 0.05,
        },
        emotion: { enabled: false },
        antispoof: { enabled: false },
        liveness: { enabled: false },
      },
    };
  }

  /**
   * Runs face, mesh, iris, and optional gender inference on a decoded HTMLCanvasElement.
   * Allows toggling description (faceres) per frame so video tracking skips redundant 7MB ResNet runs.
   */
  async detect(canvas, { backend = 'auto', faceDetectorConfidence = 0.25, enableGender = true } = {}) {
    const engine = await this.initialize(backend);
    if (engine.config?.face?.detector) {
      engine.config.face.detector.minConfidence = faceDetectorConfidence;
    }
    if (engine.config?.face?.description) {
      engine.config.face.description.enabled = Boolean(enableGender);
    }
    return engine.detect(canvas);
  }
}
