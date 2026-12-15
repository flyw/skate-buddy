import type { SkatingState } from '../types/skating';

export const STORAGE_KEY = 'inline_skating_4week_v2';

export function getTodayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DEFAULT_STATE: SkatingState = {
  schemaVersion: 2,
  currentLessonId: 1,
  l1ActiveModuleIdx: 0,
  l1ActiveHotspot: 'knees',
  l1GearChecks: [],
  l1LiftCount: 0,
  activeVideoIdx: 0,
  completedLessons: [],
  completedDrills: {},
  completedCriteria: {},
  completedCheckpoints: {},
  notes: {},
  safetyChecks: [],
  safetyCheckedDate: getTodayKey(),
  onboardingDone: false,
  voiceEnabled: true,
  coachVerbosity: 'full',
  locale: 'en',
  childProfile: { name: '', avatar: '🐧' },
  earnedBadges: [],
  poseSummaries: {},
  hasHeelBrake: true,
  completedRecalls: {},
  completedGames: {},
  coachMemory: { weaknesses: {}, history: [] },
  rewardStars: 0,
  rewardStickers: [],
};

export function loadInitialState(todayKey = getTodayKey()): SkatingState {
  const forceOnboarding =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('onboarding') === '1';

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE, safetyCheckedDate: todayKey };
    const parsed = JSON.parse(raw) as Partial<SkatingState>;
    const merged: SkatingState = {
      ...DEFAULT_STATE,
      ...parsed,
      completedDrills: parsed.completedDrills || {},
      completedCriteria: parsed.completedCriteria || {},
      completedCheckpoints: parsed.completedCheckpoints || {},
      notes: parsed.notes || {},
      earnedBadges: parsed.earnedBadges || [],
      poseSummaries: parsed.poseSummaries || {},
      childProfile: { ...DEFAULT_STATE.childProfile!, ...(parsed.childProfile || {}) },
      hasHeelBrake: parsed.hasHeelBrake ?? true,
      completedRecalls: parsed.completedRecalls || {},
      completedGames: parsed.completedGames || {},
      rewardStars: typeof parsed.rewardStars === 'number' ? parsed.rewardStars : 0,
      rewardStickers: Array.isArray(parsed.rewardStickers) ? parsed.rewardStickers : [],
      coachMemory: parsed.coachMemory
        ? {
            weaknesses: parsed.coachMemory.weaknesses || {},
            history: Array.isArray(parsed.coachMemory.history) ? parsed.coachMemory.history : [],
            nextSessionFocus: parsed.coachMemory.nextSessionFocus,
            lastConsolidatedDate: parsed.coachMemory.lastConsolidatedDate,
            lastConsolidatedLessonId: parsed.coachMemory.lastConsolidatedLessonId,
          }
        : { weaknesses: {}, history: [] },
    };

    // Reset daily safety checklist when crossing into a new day
    if (merged.safetyCheckedDate !== todayKey) {
      merged.safetyChecks = [];
      merged.safetyCheckedDate = todayKey;
    }

    if (
      parsed.onboardingDone === undefined &&
      ((parsed.completedLessons && parsed.completedLessons.length > 0) ||
        (parsed.safetyChecks && parsed.safetyChecks.length > 0))
    ) {
      merged.onboardingDone = true;
    }
    if (forceOnboarding) {
      merged.onboardingDone = false;
    }
    return merged;
  } catch {
    return { ...DEFAULT_STATE, safetyCheckedDate: todayKey };
  }
}

export function exportProgressJson(state: SkatingState): string {
  return JSON.stringify(
    {
      app: 'SkateBuddy',
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2
  );
}

export function parseImportedProgress(raw: string): SkatingState | null {
  try {
    const parsed = JSON.parse(raw) as { state?: Partial<SkatingState> } | Partial<SkatingState>;
    const candidate =
      parsed && typeof parsed === 'object' && 'state' in parsed && parsed.state
        ? parsed.state
        : (parsed as Partial<SkatingState>);
    if (!candidate || typeof candidate !== 'object') return null;
    if (
      candidate.currentLessonId !== undefined &&
      (typeof candidate.currentLessonId !== 'number' ||
        candidate.currentLessonId < 1 ||
        candidate.currentLessonId > 12)
    ) {
      return null;
    }
    const today = getTodayKey();
    return {
      ...DEFAULT_STATE,
      ...candidate,
      completedLessons: Array.isArray(candidate.completedLessons) ? candidate.completedLessons : [],
      completedDrills: candidate.completedDrills || {},
      completedCriteria: candidate.completedCriteria || {},
      completedCheckpoints: candidate.completedCheckpoints || {},
      notes: candidate.notes || {},
      safetyChecks: Array.isArray(candidate.safetyChecks) ? candidate.safetyChecks : [],
      safetyCheckedDate: candidate.safetyCheckedDate || today,
      earnedBadges: Array.isArray(candidate.earnedBadges) ? candidate.earnedBadges : [],
      poseSummaries: candidate.poseSummaries || {},
      childProfile: { ...DEFAULT_STATE.childProfile!, ...(candidate.childProfile || {}) },
      hasHeelBrake: candidate.hasHeelBrake ?? true,
      completedRecalls: candidate.completedRecalls || {},
      completedGames: candidate.completedGames || {},
      coachMemory: candidate.coachMemory
        ? {
            weaknesses: candidate.coachMemory.weaknesses || {},
            history: Array.isArray(candidate.coachMemory.history) ? candidate.coachMemory.history : [],
            nextSessionFocus: candidate.coachMemory.nextSessionFocus,
            lastConsolidatedDate: candidate.coachMemory.lastConsolidatedDate,
            lastConsolidatedLessonId: candidate.coachMemory.lastConsolidatedLessonId,
          }
        : { weaknesses: {}, history: [] },
      onboardingDone: true,
    };
  } catch {
    return null;
  }
}
