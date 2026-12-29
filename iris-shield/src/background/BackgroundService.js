import { MessageProtocol } from '../shared/MessageProtocol.js';
import { OffscreenCoordinator } from './OffscreenCoordinator.js';
import { CrossOriginImageFetcher } from './CrossOriginImageFetcher.js';
import { AutoReloader } from './AutoReloader.js';

/**
 * Coordinates service worker IPC, offscreen lifecycle, tab injection, cross-origin image fetches, and badges.
 */
export class BackgroundService {
  static STATS_SESSION_KEY = 'irisShieldTabStats';
  static ENGINE_STATUS_SESSION_KEY = 'irisShieldEngineStatus';

  /**
   * Initializes the BackgroundService with offscreen, image-fetch, and auto-reload collaborators.
   * Stores no volatile state in memory; per-tab stats persist in chrome.storage.session.
   */
  constructor(
    offscreenCoordinator = new OffscreenCoordinator(),
    imageFetcher = new CrossOriginImageFetcher(),
    autoReloader = new AutoReloader(),
  ) {
    this.offscreenCoordinator = offscreenCoordinator;
    this.imageFetcher = imageFetcher;
    this.autoReloader = autoReloader;
  }

  /**
   * Registers Chrome runtime and tab event listeners for the MV3 service worker.
   * Injects content.js into already-open tabs on install/update so pages work without manual refresh.
   */
  register() {
    this.autoReloader.register();

    chrome.runtime.onInstalled.addListener(async () => {
      await this.injectOpenTabs();
    });

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!MessageProtocol.isTarget(message, MessageProtocol.TARGETS.BACKGROUND)) return false;
      this.dispatchAsyncMessage(message, sender, sendResponse);
      return true;
    });

    chrome.tabs.onRemoved.addListener(async (tabId) => {
      await this.clearTabStats(tabId);
    });

    chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
      if (changeInfo.status === 'loading') {
        await this.clearTabStats(tabId);
      }
    });
  }

  /**
   * Injects content.js into all currently open HTTP/HTTPS tabs after install or extension reload.
   * Silently skips restricted browser pages or frames where scripting is not permitted.
   */
  async injectOpenTabs() {
    try {
      const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
      await Promise.all(
        tabs
          .filter((tab) => typeof tab.id === 'number')
          .map(async (tab) => {
            try {
              await chrome.scripting.executeScript({
                target: { tabId: tab.id, allFrames: true },
                files: ['content.js'],
              });
            } catch {
              // Ignore restricted tabs (Chrome Web Store, discarded tabs, etc.).
            }
          }),
      );
    } catch {
      // Ignore query failures during browser startup.
    }
  }

  /**
   * Executes async message handling and safely returns structured success or error responses.
   * Keeps the Chrome runtime message channel alive until sendResponse is invoked.
   */
  async dispatchAsyncMessage(message, sender, sendResponse) {
    try {
      const result = await this.handleMessage(message, sender);
      sendResponse({ ok: true, ...result });
    } catch (error) {
      sendResponse({ ok: false, error: error?.message ?? 'Onbekende achtergrondfout' });
    }
  }

  /**
   * Routes background-targeted messages by MessageProtocol.TYPES using a handler lookup table.
   * Aggregates frame statistics per tab so top frames and iframes never overwrite each other.
   */
  async handleMessage(message, sender) {
    const handlers = {
      [MessageProtocol.TYPES.ENSURE_OFFSCREEN]: async () => {
        await this.offscreenCoordinator.ensureDocument();
        return {};
      },
      [MessageProtocol.TYPES.FETCH_IMAGE_BASE64]: async () => {
        const dataUrl = await this.imageFetcher.fetchAsDataUrl(message.imageUrl);
        return { dataUrl };
      },
      [MessageProtocol.TYPES.UPDATE_TAB_STATS]: async () => {
        const tabId = sender?.tab?.id;
        const frameId = sender?.frameId ?? 0;
        if (typeof tabId !== 'number') return {};
        const frameStats = {
          femaleFaces: Number(message.femaleFaces ?? 0),
          maskedIrises: Number(message.maskedIrises ?? 0),
          protectedMedia: Number(message.protectedMedia ?? 0),
          discoveredImages: Number(message.discoveredImages ?? 0),
          discoveredVideos: Number(message.discoveredVideos ?? 0),
          lastError: String(message.lastError ?? ''),
        };
        await this.saveFrameStats(tabId, frameId, frameStats);
        return {};
      },
      [MessageProtocol.TYPES.GET_TAB_STATS]: async () => {
        const tabId = message.tabId ?? sender?.tab?.id;
        const stats = typeof tabId === 'number' ? await this.readTabStats(tabId) : null;
        return {
          stats: stats ?? {
            femaleFaces: 0,
            maskedIrises: 0,
            protectedMedia: 0,
            discoveredImages: 0,
            discoveredVideos: 0,
            lastError: '',
          },
        };
      },
      [MessageProtocol.TYPES.UPDATE_ENGINE_STATUS]: async () => {
        const status = {
          activeBackend: String(message.activeBackend ?? 'onbekend'),
          inferenceMs: Number(message.inferenceMs ?? 0),
          lastError: String(message.lastError ?? ''),
          updatedAt: Date.now(),
        };
        await chrome.storage.session.set({ [BackgroundService.ENGINE_STATUS_SESSION_KEY]: status });
        return {};
      },
      [MessageProtocol.TYPES.GET_ENGINE_STATUS]: async () => {
        const data = await chrome.storage.session.get(BackgroundService.ENGINE_STATUS_SESSION_KEY);
        return {
          status: data?.[BackgroundService.ENGINE_STATUS_SESSION_KEY] ?? {
            activeBackend: 'stand-by',
            inferenceMs: 0,
            lastError: '',
          },
        };
      },
    };

    const handler = handlers[message.type];
    if (!handler) throw new Error(`Onbekend berichttype: ${message.type}`);
    return handler();
  }

  /**
   * Persists per-frame detection statistics in chrome.storage.session and updates the tab badge.
   * Sums counts across all active frames within the same tab.
   */
  async saveFrameStats(tabId, frameId, frameStats) {
    const allTabs = await this.readAllTabStats();
    const tabKey = String(tabId);
    const frameMap = allTabs[tabKey] ?? {};
    frameMap[String(frameId)] = frameStats;
    allTabs[tabKey] = frameMap;
    await chrome.storage.session.set({ [BackgroundService.STATS_SESSION_KEY]: allTabs });

    const aggregated = this.aggregateFrames(frameMap);
    await this.updateTabBadge(tabId, aggregated.maskedIrises);
  }

  /**
   * Reads and aggregates stored frame statistics for a single tab ID from chrome.storage.session.
   * Returns null when the tab has no recorded statistics yet.
   */
  async readTabStats(tabId) {
    const allTabs = await this.readAllTabStats();
    const frameMap = allTabs[String(tabId)];
    if (!frameMap) return null;
    return this.aggregateFrames(frameMap);
  }

  /**
   * Sums numeric metrics across all frames belonging to one tab and preserves any non-empty error.
   * Pure aggregation helper with no external side effects.
   */
  aggregateFrames(frameMap) {
    const totals = {
      femaleFaces: 0,
      maskedIrises: 0,
      protectedMedia: 0,
      discoveredImages: 0,
      discoveredVideos: 0,
      lastError: '',
    };
    for (const stats of Object.values(frameMap)) {
      if (!stats || typeof stats !== 'object') continue;
      totals.femaleFaces += Number(stats.femaleFaces ?? 0);
      totals.maskedIrises += Number(stats.maskedIrises ?? 0);
      totals.protectedMedia += Number(stats.protectedMedia ?? 0);
      totals.discoveredImages += Number(stats.discoveredImages ?? 0);
      totals.discoveredVideos += Number(stats.discoveredVideos ?? 0);
      if (stats.lastError) totals.lastError = stats.lastError;
    }
    return totals;
  }

  /**
   * Removes stored statistics and clears the action badge when a tab closes or navigates.
   * Keeps session storage compact across long browsing sessions.
   */
  async clearTabStats(tabId) {
    const allTabs = await this.readAllTabStats();
    if (String(tabId) in allTabs) {
      delete allTabs[String(tabId)];
      await chrome.storage.session.set({ [BackgroundService.STATS_SESSION_KEY]: allTabs });
    }
    await this.updateTabBadge(tabId, 0);
  }

  /**
   * Reads the per-tab statistics dictionary from chrome.storage.session.
   * Returns an empty object if session storage is uninitialized.
   */
  async readAllTabStats() {
    const data = await chrome.storage.session.get(BackgroundService.STATS_SESSION_KEY);
    return data?.[BackgroundService.STATS_SESSION_KEY] ?? {};
  }

  /**
   * Updates the extension action badge text and background color for a specific tab.
   * Silently ignores errors if the tab closed before the badge update completed.
   */
  async updateTabBadge(tabId, maskedIrises) {
    try {
      const text = maskedIrises > 0 ? String(Math.min(99, maskedIrises)) : '';
      await chrome.action.setBadgeText({ tabId, text });
      if (text) {
        await chrome.action.setBadgeBackgroundColor({ tabId, color: '#111827' });
      }
    } catch {
      // Tab may already be closed during navigation.
    }
  }
}
