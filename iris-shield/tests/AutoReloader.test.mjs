import test from 'node:test';
import assert from 'node:assert/strict';
import { AutoReloader } from '../src/background/AutoReloader.js';

test('AutoReloader reloads extension when disk version differs from running version', async () => {
  let reloaded = false;
  let diskVersion = '1.0.1';

  const mockRuntime = {
    /** Returns a static extension URL for testing. */
    getURL: (file) => `chrome-extension://test/${file}`,
    /** Returns the running manifest version. */
    getManifest: () => ({ version: '1.0.0' }),
    /** Records that reload was triggered. */
    reload: () => {
      reloaded = true;
    },
  };

  const mockFetch = async () => ({
    /** Returns the simulated on-disk manifest payload. */
    json: async () => ({ version: diskVersion }),
  });

  const reloader = new AutoReloader(mockRuntime, null, mockFetch);
  assert.equal(await reloader.checkForUpdate(), true);
  assert.equal(reloaded, true);

  reloaded = false;
  diskVersion = '1.0.0';
  assert.equal(await reloader.checkForUpdate(), false);
  assert.equal(reloaded, false);
});
