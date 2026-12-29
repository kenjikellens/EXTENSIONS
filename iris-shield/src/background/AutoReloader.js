/**
 * Periodically checks manifest.json on disk and reloads the extension when the version changes.
 */
export class AutoReloader {
  static CHECK_ALARM_NAME = 'iris-shield-update-check';
  static CHECK_PERIOD_MINUTES = 0.5;

  /**
   * Initializes the AutoReloader with injectable runtime and fetch dependencies for testability.
   * Uses chrome.runtime and global fetch by default inside the MV3 service worker.
   */
  constructor(runtime = chrome?.runtime, alarms = chrome?.alarms, fetchFn = globalThis.fetch) {
    this.runtime = runtime;
    this.alarms = alarms;
    this.fetchFn = fetchFn;
  }

  /**
   * Registers the periodic update alarm along with startup and install checks.
   * Schedules a 30-second chrome.alarms interval so disk updates from install.bat apply automatically.
   */
  register() {
    this.alarms.create(AutoReloader.CHECK_ALARM_NAME, {
      periodInMinutes: AutoReloader.CHECK_PERIOD_MINUTES,
    });

    this.alarms.onAlarm.addListener(async (alarm) => {
      if (alarm.name === AutoReloader.CHECK_ALARM_NAME) {
        await this.checkForUpdate();
      }
    });

    this.runtime.onStartup.addListener(async () => {
      await this.checkForUpdate();
    });

    this.runtime.onInstalled.addListener(async () => {
      await this.checkForUpdate();
    });
  }

  /**
   * Fetches the uncached manifest.json from disk and reloads the extension if its version changed.
   * Silently ignores transient read errors so the next alarm cycle can retry cleanly.
   */
  async checkForUpdate() {
    try {
      const response = await this.fetchFn(this.runtime.getURL('manifest.json'), { cache: 'no-store' });
      const diskManifest = await response.json();
      const runningVersion = this.runtime.getManifest()?.version;
      if (diskManifest?.version && diskManifest.version !== runningVersion) {
        this.runtime.reload();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }
}
