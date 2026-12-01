import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
type DataModeModule = typeof import('../../utils/dataMode');

describe('dataMode', () => {
  const STORAGE_KEY = 'dataMode';

  let displayMode: string;
  let changeListeners: { query: string; listener: () => void }[];
  const reload = vi.fn();

  // Each test gets a fresh copy of the module (a distinct URL is a distinct module), so the data
  // mode is evaluated against that test’s display mode
  let moduleCount = 0;
  const loadModule = async (): Promise<DataModeModule> => {
    moduleCount += 1;
    return import(/* @vite-ignore */ `../../utils/dataMode.ts?copy=${moduleCount}`);
  };

  const matches = (query: string) => query === `(display-mode: ${displayMode})`;

  // Like a real browser, only notifies listeners whose media query’s match changed
  const switchDisplayMode = (newDisplayMode: string) => {
    const previouslyMatched = changeListeners.map(({ query }) => matches(query));
    displayMode = newDisplayMode;
    changeListeners.forEach(({ query, listener }, i) => {
      if (matches(query) !== previouslyMatched[i]) listener();
    });
  };

  beforeEach(() => {
    displayMode = 'browser';
    changeListeners = [];
    reload.mockClear();
    window.sessionStorage.clear();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        get matches() {
          return matches(query);
        },
        media: query,
        addEventListener: (_event: string, listener: () => void) => {
          changeListeners.push({ query, listener });
        },
        removeEventListener: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getDataMode', () => {
    it('is online in a browser tab', async () => {
      expect((await loadModule()).getDataMode()).toBe('online');
    });

    it('is offline-first when running as an installed app', async () => {
      displayMode = 'standalone';
      expect((await loadModule()).getDataMode()).toBe('offlineFirst');
    });

    it('is online in fullscreen if nothing is known about this page', async () => {
      displayMode = 'fullscreen';
      expect((await loadModule()).getDataMode()).toBe('online');
    });

    it('uses the last known data mode in fullscreen', async () => {
      displayMode = 'fullscreen';

      window.sessionStorage.setItem(STORAGE_KEY, 'offlineFirst');
      expect((await loadModule()).getDataMode()).toBe('offlineFirst');

      window.sessionStorage.setItem(STORAGE_KEY, 'online');
      expect((await loadModule()).getDataMode()).toBe('online');
    });

    it('ignores an invalid stored data mode', async () => {
      window.sessionStorage.setItem(STORAGE_KEY, 'true');
      displayMode = 'fullscreen';
      expect((await loadModule()).getDataMode()).toBe('online');
    });

    it('prefers the display mode over the last known data mode', async () => {
      window.sessionStorage.setItem(STORAGE_KEY, 'online');
      displayMode = 'standalone';
      expect((await loadModule()).getDataMode()).toBe('offlineFirst');

      window.sessionStorage.setItem(STORAGE_KEY, 'offlineFirst');
      displayMode = 'browser';
      expect((await loadModule()).getDataMode()).toBe('online');
    });

    it('remembers the data mode when the display mode tells us', async () => {
      displayMode = 'standalone';
      await loadModule();
      expect(window.sessionStorage.getItem(STORAGE_KEY)).toBe('offlineFirst');

      displayMode = 'browser';
      await loadModule();
      expect(window.sessionStorage.getItem(STORAGE_KEY)).toBe('online');
    });

    it('keeps the last known data mode in fullscreen', async () => {
      window.sessionStorage.setItem(STORAGE_KEY, 'offlineFirst');
      displayMode = 'fullscreen';
      await loadModule();
      expect(window.sessionStorage.getItem(STORAGE_KEY)).toBe('offlineFirst');
    });

    it('still works if storage is unavailable', async () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage unavailable');
      });
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Storage unavailable');
      });

      displayMode = 'standalone';
      expect((await loadModule()).getDataMode()).toBe('offlineFirst');

      displayMode = 'fullscreen';
      expect((await loadModule()).getDataMode()).toBe('online');
    });

    it('keeps its initial value if the display mode changes', async () => {
      const { getDataMode } = await loadModule();
      expect(getDataMode()).toBe('online');

      displayMode = 'standalone';
      expect(getDataMode()).toBe('online');
    });
  });

  describe('reloadOnDataModeChange', () => {
    it('reloads when a browser tab becomes an installed app', async () => {
      (await loadModule()).reloadOnDataModeChange(reload);

      switchDisplayMode('standalone');
      expect(reload).toHaveBeenCalledTimes(1);
    });

    it('reloads when an installed app is moved back into a browser tab', async () => {
      displayMode = 'standalone';
      (await loadModule()).reloadOnDataModeChange(reload);

      switchDisplayMode('browser');
      expect(reload).toHaveBeenCalledTimes(1);
    });

    it('reloads when a fullscreen browser tab becomes an installed app', async () => {
      displayMode = 'fullscreen';
      (await loadModule()).reloadOnDataModeChange(reload);

      switchDisplayMode('standalone');
      expect(reload).toHaveBeenCalledTimes(1);
    });

    it('reloads when a fullscreen installed app is moved into a browser tab', async () => {
      window.sessionStorage.setItem(STORAGE_KEY, 'offlineFirst');
      displayMode = 'fullscreen';
      (await loadModule()).reloadOnDataModeChange(reload);

      switchDisplayMode('browser');
      expect(reload).toHaveBeenCalledTimes(1);
    });

    it('does not reload when a browser tab enters or leaves fullscreen', async () => {
      (await loadModule()).reloadOnDataModeChange(reload);

      switchDisplayMode('fullscreen');
      switchDisplayMode('browser');
      expect(reload).not.toHaveBeenCalled();
    });

    it('does not reload when an installed app enters or leaves fullscreen', async () => {
      displayMode = 'standalone';
      (await loadModule()).reloadOnDataModeChange(reload);

      switchDisplayMode('fullscreen');
      expect(window.sessionStorage.getItem(STORAGE_KEY)).toBe('offlineFirst');
      switchDisplayMode('standalone');
      expect(reload).not.toHaveBeenCalled();
    });

    it('does not reload when an installed app opened in fullscreen leaves fullscreen', async () => {
      window.sessionStorage.setItem(STORAGE_KEY, 'offlineFirst');
      displayMode = 'fullscreen';
      (await loadModule()).reloadOnDataModeChange(reload);

      switchDisplayMode('standalone');
      expect(reload).not.toHaveBeenCalled();
    });

    it('does not reload when switching between installed app display modes', async () => {
      displayMode = 'standalone';
      (await loadModule()).reloadOnDataModeChange(reload);

      switchDisplayMode('minimal-ui');
      switchDisplayMode('standalone');
      expect(reload).not.toHaveBeenCalled();
    });
  });
});
