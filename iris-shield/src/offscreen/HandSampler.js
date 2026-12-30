// One in-flight bitmap, no queue. Timestamped results travel back with the next
// face response. A paused player needs its own result as no next frame is due.
export class HandSampler {
  latest = new Map();

  async sample(canvas, mediaId, capturedAt, paused, hasFace) {
    if (!mediaId || !Number.isFinite(capturedAt) || this.failed) return null;
    if (paused && this.busy) await this.busy;
    if (this.failed) return null;
    const last = this.latest.get(mediaId);
    // Keep checking briefly when an entering hand makes the face disappear.
    const recentlyVisible = last && capturedAt - last.lastFaceAt <= 260;
    if (!this.busy && (hasFace || recentlyVisible)
        && (paused || !last || capturedAt - last.capturedAt >= 48)) {
      this.busy = this.run(canvas, mediaId, capturedAt, hasFace ? capturedAt : last.lastFaceAt).finally(() => { this.busy = null; });
      if (paused) await this.busy;
    }
    return this.latest.get(mediaId) ?? null;
  }

  async run(canvas, mediaId, capturedAt, lastFaceAt) {
    let bitmap, timer;
    try {
      this.worker ??= new Worker(chrome.runtime.getURL('offscreen/hand-worker.js'));
      const scale = Math.min(1, 512 / Math.max(canvas.width, canvas.height));
      bitmap = await createImageBitmap(canvas, {
        resizeWidth: Math.max(1, Math.round(canvas.width * scale)),
        resizeHeight: Math.max(1, Math.round(canvas.height * scale)),
      });
      const result = await new Promise((resolve, reject) => {
        timer = setTimeout(() => reject(new Error('Hand tracking timeout')), 4000);
        this.worker.onmessage = event => resolve(event.data);
        this.worker.onerror = reject;
        this.worker.postMessage(bitmap, [bitmap]);
      });
      if (result.failed) throw new Error('Hand model unavailable');
      this.latest.delete(mediaId);
      this.latest.set(mediaId, { capturedAt, lastFaceAt, hands: result.hands });
      if (this.latest.size > 24) this.latest.delete(this.latest.keys().next().value);
    } catch (error) {
      this.worker?.terminate();
      this.failed = true;
      console.warn('Iris Shield: handdetectie uitgeschakeld', error);
    } finally {
      clearTimeout(timer);
      bitmap?.close();
    }
  }
}
