import { describe, expect, it } from 'vitest';
import { getLessons } from '../data/localizedData';
import { buildPageCoachSegments, buildStepIntroSegments } from '../utils/pageCoachScript';

describe('pageCoachScript (ear-coach pacing)', () => {
  const lessons = getLessons('zh');

  it('stays silent on browsing tabs during automatic intro', () => {
    const segs = buildStepIntroSegments({
      locale: 'zh',
      isSessionOpen: false,
      activeTab: 'curriculum',
      trainingStep: 'prep',
      currentLesson: lessons[0],
      activeModuleIdx: 0,
      completedLessons: [],
      completedDrills: {},
      safetyChecks: [],
      l1GearChecks: [],
      geminiConnected: false,
      childName: '乐乐',
    });
    expect(segs).toEqual([]);
  });

  it('delivers concise 1-sentence intro with child name during active session', () => {
    const segs = buildStepIntroSegments({
      locale: 'zh',
      isSessionOpen: true,
      activeTab: 'train',
      trainingStep: 'learn',
      currentLesson: lessons[0],
      activeModuleIdx: 0,
      completedLessons: [],
      completedDrills: {},
      safetyChecks: [],
      l1GearChecks: [],
      geminiConnected: false,
      childName: '乐乐',
    });
    expect(segs).toHaveLength(1);
    expect(segs[0]).toContain('乐乐');
    expect(segs[0]).toContain('骑士起立');
  });

  it('still builds full detailed segments when user explicitly replays', () => {
    const segs = buildPageCoachSegments({
      locale: 'en',
      isSessionOpen: true,
      activeTab: 'train',
      trainingStep: 'learn',
      currentLesson: getLessons('en')[0],
      activeModuleIdx: 0,
      completedLessons: [],
      completedDrills: {},
      safetyChecks: [],
      l1GearChecks: [],
      geminiConnected: false,
      childName: 'Leo',
    });
    expect(segs.length).toBeGreaterThan(3);
    expect(segs.some((s) => s.includes('Leo'))).toBe(true);
  });
});
