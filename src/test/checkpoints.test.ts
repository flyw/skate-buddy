import { describe, expect, it } from 'vitest';
import { getDrillMeta, getModuleCheckpoints } from '../data/checkpoints';
import { getLessons } from '../data/localizedData';

describe('micro-step checkpoints & drill meta', () => {
  it('generates non-empty bilingual checkpoints for all modules of lessons 1-12', () => {
    (['en', 'zh'] as const).forEach((locale) => {
      const lessons = getLessons(locale);
      expect(lessons).toHaveLength(12);
      lessons.forEach((lesson) => {
        lesson.drills.forEach((_, idx) => {
          const cps = getModuleCheckpoints(lesson, idx, locale);
          expect(cps.length).toBeGreaterThanOrEqual(2);
          cps.forEach((cp) => {
            expect(cp.title.trim().length).toBeGreaterThan(0);
            expect(cp.voiceIntro.trim().length).toBeGreaterThan(0);
            expect(cp.voicePass.trim().length).toBeGreaterThan(0);
            expect(cp.holdSeconds).toBeGreaterThan(0);
          });
          const meta = getDrillMeta(lesson, idx, locale);
          expect(meta.durationMin).toBeGreaterThanOrEqual(3);
          expect(meta.coachTip.length).toBeGreaterThan(0);
        });
      });

      // Lesson 1 module 3 (Safe Fall) has all 4 steps
      expect(getModuleCheckpoints(lessons[0], 2, locale)).toHaveLength(4);

      // Lessons 2-12 all have dedicated modules with unique step titles
      for (let lid = 2; lid <= 12; lid += 1) {
        const lesson = lessons.find((l) => l.id === lid)!;
        lesson.drills.forEach((_, idx) => {
          const cps = getModuleCheckpoints(lesson, idx, locale);
          expect(cps).toHaveLength(3);
          const uniqueTitles = new Set(cps.map((c) => c.title));
          expect(uniqueTitles.size).toBe(3);
          cps.forEach((c) => {
            expect(c.title).not.toContain('Ready Stance ·');
            expect(c.title).not.toContain('起手低重心 ·');
          });
        });
      }

      // Every lesson has a parent-child gameDrill & dryLandDrill; Lessons 2-12 have a reviewDrill
      lessons.forEach((lesson) => {
        expect(lesson.gameDrill).toBeDefined();
        expect(lesson.gameDrill?.durationMin).toBeGreaterThanOrEqual(2);
        expect(lesson.dryLandDrill).toBeDefined();
        expect(lesson.dryLandDrill?.durationSec).toBeGreaterThanOrEqual(30);
        if (lesson.id >= 2) {
          expect(lesson.reviewDrill).toBeDefined();
          expect(lesson.reviewDrill?.fromLessonId).toBeGreaterThanOrEqual(1);
        }
      });

      // Dedicated animations wired for Ready Roll (L2-3), Grass Stop (L4-3), A-Frame Turn (L7)
      expect(lessons[1].drills[2].animType).toBe('ready_roll');
      expect(lessons[3].drills[2].animType).toBe('grass_stop');
      expect(lessons[6].animType).toBe('a_frame_turn');

      // No-heel-brake Lesson 4 branch also has 3 unique checkpoints per drill
      const noBrakeLessons = getLessons(locale, false);
      const l4NoBrake = noBrakeLessons.find((l) => l.id === 4)!;
      expect(l4NoBrake.animType).toBe('s_plow');
      expect(l4NoBrake.drills[2].animType).toBe('grass_stop');
      l4NoBrake.drills.forEach((drill, idx) => {
        expect(drill.id).toContain('-nb');
        const cps = getModuleCheckpoints(l4NoBrake, idx, locale);
        expect(cps).toHaveLength(3);
        const uniqueTitles = new Set(cps.map((c) => c.title));
        expect(uniqueTitles.size).toBe(3);
      });
    });
  });
});
