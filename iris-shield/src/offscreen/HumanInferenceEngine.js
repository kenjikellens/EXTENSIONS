import Human from '@vladmandic/human';

/**
 * Wraps the @vladmandic/human neural network pipeline for local face, gender, and iris detection.
 */
export class HumanInferenceEngine {
  static EXPECTED_MODEL_COUNT = 4;

  /**
   * Initializes engine state and holds the lazy singleton Human initialization promise.
   * Defers loading model weights until gender classification or fallback inference is requested.
   */
  constructor(modelBaseUrl = chrome.runtime.getURL('models/')) {
    this.modelBaseUrl = modelBaseUrl;
    this.human = null;
    this.initPromise = null;
    this.genderHuman = null;
    this.genderInitPromise = null;
    this.requestedBackend = 'auto';
    this.activeBackend = 'stand-by';
    this.cropCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (this.cropCanvas) {
      this.cropCanvas.width = 192;
      this.cropCanvas.height = 192;
      this.cropContext = this.cropCanvas.getContext('2d');
    } else {
      this.cropContext = null;
    }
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

  /**
   * Lazily initializes a lightweight Human instance with only faceres enabled for gender classification.
   * Falls back from WebGL to CPU when hardware acceleration is unavailable.
   */
  async ensureGenderClassifier(preferredBackend = 'auto') {
    if (this.genderHuman?.models?.models?.faceres) return this.genderHuman;
    if (this.genderInitPromise) return this.genderInitPromise;

    this.genderInitPromise = (async () => {
      const cfg = this.buildConfig(preferredBackend === 'cpu' ? 'cpu' : 'webgl', true);
      cfg.face.mesh.enabled = false;
      cfg.face.iris.enabled = false;
      try {
        const instance = new Human(cfg);
        await instance.load();
        return instance;
      } catch {
        const cpuCfg = this.buildConfig('cpu', true);
        cpuCfg.face.mesh.enabled = false;
        cpuCfg.face.iris.enabled = false;
        const cpuInstance = new Human(cpuCfg);
        await cpuInstance.load();
        return cpuInstance;
      }
    })();

    try {
      this.genderHuman = await this.genderInitPromise;
      return this.genderHuman;
    } catch (error) {
      this.genderInitPromise = null;
      throw error;
    }
  }

  /**
   * Classifies gender on upright-rotated crops for faces detected by MediaPipe FaceLandmarker.
   * Straightens tilted heads before executing faceres so angled faces keep reliable female confidence scores.
   */
  async classifyFacesGender(sourceCanvas, faces, preferredBackend = 'auto') {
    if (!this.cropContext || !sourceCanvas || !Array.isArray(faces) || !faces.length) return faces;
    const engine = await this.ensureGenderClassifier(preferredBackend);
    const faceresModel = engine.models?.models?.faceres;
    const tf = engine.tf;
    if (!faceresModel?.executor || !tf) return faces;

    const shape = faceresModel.inputs?.[0]?.shape;
    const targetH = shape?.[1] || 192;
    const targetW = shape?.[2] || 192;

    for (const face of faces) {
      const [bx = 0, by = 0, bw = 0, bh = 0] = face.box ?? [];
      if (bw < 8 || bh < 8) continue;

      const cx = bx + bw * 0.5;
      const cy = by + bh * 0.5;
      const cropSide = Math.max(bw, bh) * 1.4;
      const rollRad = Number(face.rotation?.angle?.roll ?? 0);

      this.cropContext.save();
      this.cropContext.clearRect(0, 0, 192, 192);
      this.cropContext.translate(96, 96);
      this.cropContext.rotate(-rollRad);
      this.cropContext.drawImage(
        sourceCanvas,
        cx - cropSide * 0.5,
        cy - cropSide * 0.5,
        cropSide,
        cropSide,
        -96,
        -96,
        192,
        192,
      );
      this.cropContext.restore();

      const inputTensor = tf.tidy(() => {
        const pixels = tf.cast(tf.browser.fromPixels(this.cropCanvas), 'float32');
        const batched = tf.expandDims(pixels, 0);
        return tf.image.resizeBilinear(batched, [targetH, targetW], false);
      });

      let outputs = null;
      try {
        outputs = faceresModel.execute(inputTensor);
        const list = Array.isArray(outputs) ? outputs : [outputs];
        const genderT = list.find((t) => t?.shape?.[1] === 1);
        if (genderT) {
          const val = (await genderT.data())[0];
          const confidence = Math.trunc(200 * Math.abs(val - 0.5)) / 100;
          if (confidence > 0.05) {
            face.gender = val <= 0.5 ? 'female' : 'male';
            face.genderScore = Math.min(0.99, confidence);
          }
        }
      } finally {
        tf.dispose(inputTensor);
        if (outputs) {
          const list = Array.isArray(outputs) ? outputs : [outputs];
          list.forEach((t) => tf.dispose(t));
        }
      }
    }

    return faces;
  }
}
