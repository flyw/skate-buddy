import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchModelBufferWithCache,
  POSE_MODEL_CACHE_NAME,
  POSE_MODEL_URL,
  resetPoseModelCacheForTest,
} from '../utils/poseModelCache';

describe('poseModelCache', () => {
  const originalCaches = globalThis.caches;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetPoseModelCacheForTest();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'caches', {
      value: originalCaches,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'fetch', {
      value: originalFetch,
      configurable: true,
    });
  });

  it('fetches model once, stores in Cache Storage, and serves subsequent calls from cache', async () => {
    const store = new Map<string, Response>();
    const mockCache = {
      match: vi.fn(async (url: string) => store.get(url)),
      put: vi.fn(async (url: string, res: Response) => {
        store.set(url, res);
      }),
    };
    const mockCaches = {
      open: vi.fn(async () => mockCache),
    };
    Object.defineProperty(globalThis, 'caches', {
      value: mockCaches,
      configurable: true,
    });

    const bytes = new Uint8Array([1, 2, 3, 4]);
    const mockFetch = vi.fn(async () => new Response(bytes, { status: 200 }));
    Object.defineProperty(globalThis, 'fetch', {
      value: mockFetch,
      configurable: true,
    });

    // First call -> network fetch + cache.put
    const first = await fetchModelBufferWithCache(POSE_MODEL_URL);
    expect(Array.from(first)).toEqual([1, 2, 3, 4]);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockCaches.open).toHaveBeenCalledWith(POSE_MODEL_CACHE_NAME);
    expect(mockCache.put).toHaveBeenCalledTimes(1);

    // Second call -> served from Cache Storage, no second fetch!
    const second = await fetchModelBufferWithCache(POSE_MODEL_URL);
    expect(Array.from(second)).toEqual([1, 2, 3, 4]);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
