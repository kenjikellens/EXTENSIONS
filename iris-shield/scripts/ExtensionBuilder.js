import fs from 'node:fs/promises';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { configureMediaPipeLogging } from './MediaPipeLogging.js';
import { IconGenerator } from './IconGenerator.js';

/**
 * Bundles extension entrypoints and emits manifest, UI assets, icons, and ML models to project root.
 */
export class ExtensionBuilder {
  static REQUIRED_MODELS = [
    'blazeface.json',
    'blazeface.bin',
    'facemesh.json',
    'facemesh.bin',
    'iris.json',
    'iris.bin',
    'faceres.json',
    'faceres.bin',
  ];

  static OUTPUT_DIRS = ['icons', 'models', 'offscreen', 'options', 'popup'];
  static OUTPUT_FILES = ['manifest.json', 'background.js', 'content.js'];

  /**
   * Initializes root and output directories for building the unpacked Chrome/Edge extension.
   * Outputs directly to projectRoot so both the project folder and %LOCALAPPDATA%\IrisShield are loadable.
   */
  constructor(projectRoot) {
    this.projectRoot = projectRoot;
    this.distDir = projectRoot;
    this.iconGenerator = new IconGenerator();
  }

  /**
   * Executes a build into projectRoot ready to load unpacked in chrome://extensions.
   * Bundles JS modules, copies static HTML/CSS/manifest, generates icons, and copies selected ML weights.
   */
  async build() {
    await fs.rm(path.join(this.projectRoot, 'dist'), { recursive: true, force: true });

    await Promise.all([
      this.bundleScripts(),
      this.copyStaticAssets(),
      this.copyRequiredModels(),
      this.iconGenerator.generateIcons(path.join(this.distDir, 'icons')),
    ]);

    await this.syncInstalledCopy();
  }

  /**
   * Bundles background, content, offscreen, and popup entrypoints with esbuild for browser execution.
   * Keeps background/offscreen/popup as ES modules and content script as a classic IIFE bundle.
   */
  /**
   * Creates an esbuild plugin that fixes @vladmandic/human's mirrored rightEyeBox crop orientation.
   * Ensures the viewer's left eye crop is not horizontally flipped without unflipping its output coords.
   */
  createHumanIrisPatchPlugin() {
    return {
      name: 'human-iris-right-eye-flip-fix',
      setup: (build) => {
        build.onLoad({ filter: /@vladmandic[\\/]human[\\/]dist[\\/]human\.esm\.js$/ }, async (args) => {
          const source = await fs.readFile(args.path, 'utf8');
          const buggyCall = 'getEyeBox(rawCoords, face4, eyeLandmarks.rightBounds[0], eyeLandmarks.rightBounds[1], meshSize, true,';
          const fixedCall = 'getEyeBox(rawCoords, face4, eyeLandmarks.rightBounds[0], eyeLandmarks.rightBounds[1], meshSize, false,';
          if (!source.includes(buggyCall)) {
            throw new Error('Expected Human rightEyeBox flip call not found for patching');
          }
          return {
            contents: source.replace(buggyCall, fixedCall),
            loader: 'js',
          };
        });
      },
    };
  }

  /**
   * Bundles background, content, offscreen, options, and popup entrypoints with esbuild.
   * Applies the Human right-eye orientation patch when bundling offscreen/offscreen.js.
   */
  async bundleScripts() {
    const common = {
      bundle: true,
      platform: 'browser',
      target: ['chrome120'],
      minify: false,
      sourcemap: false,
    };

    const humanIrisFixPlugin = this.createHumanIrisPatchPlugin();

    await fs.mkdir(path.join(this.distDir, 'offscreen'), { recursive: true });
    await fs.mkdir(path.join(this.distDir, 'options'), { recursive: true });
    await fs.mkdir(path.join(this.distDir, 'popup'), { recursive: true });

    await Promise.all([
      esbuild.build({
        ...common,
        format: 'esm',
        entryPoints: [path.join(this.projectRoot, 'src/background/index.js')],
        outfile: path.join(this.distDir, 'background.js'),
      }),
      esbuild.build({
        ...common,
        format: 'iife',
        entryPoints: [path.join(this.projectRoot, 'src/content/index.js')],
        outfile: path.join(this.distDir, 'content.js'),
      }),
      esbuild.build({
        ...common,
        format: 'esm',
        plugins: [humanIrisFixPlugin],
        entryPoints: [path.join(this.projectRoot, 'src/offscreen/index.js')],
        outfile: path.join(this.distDir, 'offscreen/offscreen.js'),
      }),
      esbuild.build({
        ...common,
        format: 'iife',
        entryPoints: [path.join(this.projectRoot, 'src/offscreen/hand-worker.js')],
        outfile: path.join(this.distDir, 'offscreen/hand-worker.js'),
      }),
      esbuild.build({
        ...common,
        format: 'esm',
        entryPoints: [path.join(this.projectRoot, 'src/options/index.js')],
        outfile: path.join(this.distDir, 'options/options.js'),
      }),
      esbuild.build({
        ...common,
        format: 'esm',
        entryPoints: [path.join(this.projectRoot, 'src/popup/index.js')],
        outfile: path.join(this.distDir, 'popup/popup.js'),
      }),
    ]);
  }

  /**
   * Copies src/manifest.json and HTML/CSS UI files into the runnable extension layout.
   * Ensures target subdirectories exist before copying.
   */
  async copyStaticAssets() {
    await fs.mkdir(path.join(this.distDir, 'popup'), { recursive: true });
    await fs.mkdir(path.join(this.distDir, 'options'), { recursive: true });
    await fs.mkdir(path.join(this.distDir, 'offscreen'), { recursive: true });

    await Promise.all([
      fs.copyFile(path.join(this.projectRoot, 'src/manifest.json'), path.join(this.distDir, 'manifest.json')),
      fs.copyFile(path.join(this.projectRoot, 'src/popup/popup.html'), path.join(this.distDir, 'popup/popup.html')),
      fs.copyFile(path.join(this.projectRoot, 'src/popup/popup.css'), path.join(this.distDir, 'popup/popup.css')),
      fs.copyFile(path.join(this.projectRoot, 'src/options/options.html'), path.join(this.distDir, 'options/options.html')),
      fs.copyFile(path.join(this.projectRoot, 'src/options/options.css'), path.join(this.distDir, 'options/options.css')),
      fs.copyFile(path.join(this.projectRoot, 'src/options/portraits.webp'), path.join(this.distDir, 'options/portraits.webp')),
      fs.copyFile(path.join(this.projectRoot, 'src/offscreen/offscreen.html'), path.join(this.distDir, 'offscreen/offscreen.html')),
    ]);
  }

  /**
   * Copies required Human and MediaPipe WASM/model files into models/ for offline execution.
   * Ensures both FaceLandmarker v2 assets and fallback/gender weights exist in the bundle.
   */
  async copyRequiredModels() {
    const sourceModelsDir = path.join(this.projectRoot, 'node_modules/@vladmandic/human/models');
    const targetModelsDir = path.join(this.distDir, 'models');
    await fs.mkdir(targetModelsDir, { recursive: true });

    const mediapipeSource = path.join(this.projectRoot, 'node_modules/@mediapipe/tasks-vision/wasm');
    const mediapipeTarget = path.join(targetModelsDir, 'mediapipe');
    await fs.mkdir(mediapipeTarget, { recursive: true });
    const loader = await fs.readFile(path.join(mediapipeSource, 'vision_wasm_internal.js'), 'utf8');

    await Promise.all([
      ...ExtensionBuilder.REQUIRED_MODELS.map((filename) =>
        fs.copyFile(path.join(sourceModelsDir, filename), path.join(targetModelsDir, filename)),
      ),
      fs.writeFile(path.join(mediapipeTarget, 'vision_wasm_internal.js'), configureMediaPipeLogging(loader)),
      fs.copyFile(path.join(mediapipeSource, 'vision_wasm_internal.wasm'), path.join(mediapipeTarget, 'vision_wasm_internal.wasm')),
    ]);
  }

  /**
   * Mirrors runnable extension artifacts into LocalAppData\IrisShield when already installed.
   * Allows Chrome's AutoReloader to pick up newly built versions automatically without manual copying.
   */
  async syncInstalledCopy() {
    const localAppData = process.env.LOCALAPPDATA;
    if (!localAppData) return;

    const installedDir = path.join(localAppData, 'IrisShield');
    try {
      await fs.access(path.join(installedDir, 'manifest.json'));
    } catch {
      return;
    }

    await Promise.all([
      ...ExtensionBuilder.OUTPUT_FILES.map((file) =>
        fs.copyFile(path.join(this.distDir, file), path.join(installedDir, file)),
      ),
      ...ExtensionBuilder.OUTPUT_DIRS.map((dir) =>
        fs.cp(path.join(this.distDir, dir), path.join(installedDir, dir), { recursive: true, force: true }),
      ),
    ]);
  }
}
