interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

let activeSentinel: WakeLockSentinelLike | null = null;
let wantWakeLock = false;
let visibilityBound = false;

async function acquireLock(): Promise<void> {
  if (typeof navigator === 'undefined') return;
  const nav = navigator as unknown as {
    wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
  };
  if (!nav.wakeLock?.request) return;
  if (activeSentinel && !activeSentinel.released) return;
  try {
    activeSentinel = await nav.wakeLock.request('screen');
  } catch {
    // Ignore unsupported or battery-saver rejections
  }
}

function handleVisibilityChange(): void {
  if (typeof document !== 'undefined' && document.visibilityState === 'visible' && wantWakeLock) {
    void acquireLock();
  }
}

export async function requestWakeLock(): Promise<void> {
  wantWakeLock = true;
  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
  await acquireLock();
}

export async function releaseWakeLock(): Promise<void> {
  wantWakeLock = false;
  if (activeSentinel && !activeSentinel.released) {
    try {
      await activeSentinel.release();
    } catch {
      // Ignore release errors
    }
  }
  activeSentinel = null;
}
