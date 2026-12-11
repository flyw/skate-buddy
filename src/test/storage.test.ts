import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_STATE,
  exportProgressJson,
  loadInitialState,
  parseImportedProgress,
  STORAGE_KEY,
} from '../utils/storage';

describe('storage & daily safety reset', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('resets safetyChecks when crossing into a new day', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...DEFAULT_STATE,
        onboardingDone: true,
        safetyChecks: ['helmet', 'wrist'],
        safetyCheckedDate: '2026-12-10',
      })
    );
    const loaded = loadInitialState('2026-12-11');
    expect(loaded.safetyChecks).toEqual([]);
    expect(loaded.safetyCheckedDate).toBe('2026-12-11');
    expect(loaded.onboardingDone).toBe(true);
  });

  it('preserves safetyChecks on the same day', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...DEFAULT_STATE,
        safetyChecks: ['helmet'],
        safetyCheckedDate: '2026-12-11',
      })
    );
    const loaded = loadInitialState('2026-12-11');
    expect(loaded.safetyChecks).toEqual(['helmet']);
  });

  it('exports and imports progress JSON safely, rejecting invalid payloads', () => {
    const custom = {
      ...DEFAULT_STATE,
      currentLessonId: 5,
      completedLessons: [1, 2, 3, 4],
      childProfile: { name: 'Leo', avatar: '🦊' },
    };
    const json = exportProgressJson(custom);
    const parsed = parseImportedProgress(json);
    expect(parsed?.currentLessonId).toBe(5);
    expect(parsed?.completedLessons).toEqual([1, 2, 3, 4]);
    expect(parsed?.childProfile?.name).toBe('Leo');

    expect(parseImportedProgress('not-json')).toBeNull();
    expect(parseImportedProgress(JSON.stringify({ currentLessonId: 99 }))).toBeNull();
  });
});
