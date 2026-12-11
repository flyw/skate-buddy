import React, { useMemo } from 'react';
import { CoachVoiceProvider, useCoachVoiceStore } from './CoachVoiceContext';
import { ProgressProvider, useProgressStore } from './ProgressContext';
import { TimerProvider, useTimerStore } from './TimerContext';

export { useProgressStore, useCoachVoiceStore, useTimerStore };
export { STORAGE_KEY } from '../utils/storage';
export type { TimerDrillTarget } from './TimerContext';

export function SkatingProvider({ children }: { children: React.ReactNode }) {
  return (
    <ProgressProvider>
      <CoachVoiceProvider>
        <TimerProvider>{children}</TimerProvider>
      </CoachVoiceProvider>
    </ProgressProvider>
  );
}

/**
 * Compatibility facade combining all 3 split stores.
 * High-frequency components (like timers or coach orb) should prefer the granular hooks directly.
 */
export function useSkatingStore() {
  const progress = useProgressStore();
  const voice = useCoachVoiceStore();
  const timer = useTimerStore();

  return useMemo(
    () => ({
      ...progress,
      ...voice,
      ...timer,
    }),
    [progress, voice, timer]
  );
}
