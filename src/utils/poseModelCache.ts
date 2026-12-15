import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

export const POSE_MODEL_CACHE_NAME = 'skatebuddy-pose-models-v1';
export const POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
export const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm';

let cachedLandmarker: PoseLandmarker | null = null;
let pendingInitPromise: Promise<PoseLandmarker> | null = null;

/**
 * Fetches the MediaPipe `.task` model buffer, persisting it in Cache Storage
 * so subsequent sessions, page reloads, and offline launches never re-download it.
 */
export async function fetchModelBufferWithCache(
  url: string = POSE_MODEL_URL
): Promise<Uint8Array> {
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(POSE_MODEL_CACHE_NAME);
      const cached = await cache.match(url);
      if (cached && cached.ok) {
        return new Uint8Array(await cached.arrayBuffer());
      }
    } catch {
      // Ignore Cache Storage read errors (e.g. private browsing)
    }
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch pose model (${res.status})`);
  }

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(POSE_MODEL_CACHE_NAME);
      await cache.put(url, res.clone());
    } catch {
      // Ignore Cache Storage quota / private mode errors
    }
  }

  return new Uint8Array(await res.arrayBuffer());
}

/**
 * Returns a singleton PoseLandmarker instance kept warm in memory across
 * AI Lens open/close cycles, backed by Cache Storage persistence.
 */
export async function getOrCreatePoseLandmarker(): Promise<PoseLandmarker> {
  if (cachedLandmarker) {
    return cachedLandmarker;
  }
  if (pendingInitPromise) {
    return pendingInitPromise;
  }

  pendingInitPromise = (async () => {
    try {
      const [vision, modelBuffer] = await Promise.all([
        FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL),
        fetchModelBufferWithCache(POSE_MODEL_URL),
      ]);

      let landmarker: PoseLandmarker;
      try {
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetBuffer: modelBuffer,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 3,
          minPoseDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      } catch {
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetBuffer: modelBuffer,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 3,
          minPoseDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      }

      cachedLandmarker = landmarker;
      return landmarker;
    } catch (err) {
      pendingInitPromise = null;
      throw err;
    }
  })();

  return pendingInitPromise;
}

export function isPoseModelCachedInMemory(): boolean {
  return cachedLandmarker !== null;
}

export function resetPoseModelCacheForTest(): void {
  cachedLandmarker = null;
  pendingInitPromise = null;
}
