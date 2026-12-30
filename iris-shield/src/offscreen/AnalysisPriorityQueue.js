/**
 * Schedules offscreen frame analysis requests with video priority and per-video coalescing.
 */
export class AnalysisPriorityQueue {
  static MAX_IMAGE_QUEUE = 60;

  /**
   * Initializes separate video and image queues plus sequential execution tracking.
   * Video frames always run ahead of static thumbnail batches to keep playback responsive.
   */
  constructor(executor, onError = () => {}) {
    this.executor = executor;
    this.onError = onError;
    this.videoQueue = new Map();
    this.imageQueue = [];
    this.isDraining = false;
  }

  /**
   * Enqueues one analysis job, superseding any unstarted waiting frame for the same video mediaId.
   * Resolves superseded jobs cleanly so stale frames never pile up during rapid toggling or scrubbing.
   */
  enqueue(message, sendResponse) {
    const mediaId = message?.mediaId ? String(message.mediaId) : '';
    if (mediaId) {
      const previous = this.videoQueue.get(mediaId);
      if (previous) {
        previous.sendResponse({ ok: true, masks: [], femaleFaceCount: 0, debugFaces: [], superseded: true });
      }
      this.videoQueue.set(mediaId, { message, sendResponse });
    } else {
      if (this.imageQueue.length >= AnalysisPriorityQueue.MAX_IMAGE_QUEUE) {
        const dropped = this.imageQueue.shift();
        dropped?.sendResponse({ ok: true, masks: [], femaleFaceCount: 0, debugFaces: [], superseded: true });
      }
      this.imageQueue.push({ message, sendResponse });
    }

    this.drain();
  }

  /**
   * Sequentially runs pending requests, taking waiting video frames before static image requests.
   * Isolates per-item inference errors so subsequent items continue processing.
   */
  async drain() {
    if (this.isDraining) return;
    this.isDraining = true;
    try {
      while (this.videoQueue.size > 0 || this.imageQueue.length > 0) {
        const entry = this.takeNext();
        if (!entry) break;
        try {
          const result = await this.executor(entry.message);
          entry.sendResponse({ ok: true, ...result });
        } catch (error) {
          await this.onError(error);
          entry.sendResponse({ ok: false, error: error?.message ?? 'Analyse mislukt' });
        }
      }
    } finally {
      this.isDraining = false;
    }
  }

  /**
   * Pops the next highest-priority request, preferring videoQueue entries over imageQueue.
   * Returns null when both queues are empty.
   */
  takeNext() {
    if (this.videoQueue.size > 0) {
      const firstKey = this.videoQueue.keys().next().value;
      const entry = this.videoQueue.get(firstKey);
      this.videoQueue.delete(firstKey);
      return entry;
    }
    return this.imageQueue.shift() ?? null;
  }
}
