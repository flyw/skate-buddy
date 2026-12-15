import type {
  AnimType,
  L1Hotspot,
  L1Module,
  Lesson,
  Locale,
  StepCheckpoint,
} from '../types/skating';
import { getDrillMeta, getModuleCheckpoints } from './checkpoints';

export interface UnifiedLessonModule {
  index: number;
  id: string;
  l1Id?: string;
  shortTitle: string;
  title: string;
  detail: string;
  durationMin: number;
  animType: AnimType;
  caption: string;
  hotspots?: L1Hotspot[];
  stepDetails?: string[];
  microTool?: 'hold30s' | 'lift20';
  checkpoints: StepCheckpoint[];
}

function parseDurationMinutes(durationStr: string, fallback: number): number {
  const m = durationStr.match(/\d+/);
  return m ? Number(m[0]) : fallback;
}

function stripParenthetical(text: string): string {
  return text.replace(/（.*）$|\s*\(.*\)$/, '').trim();
}

/**
 * Unifies Lesson 1's `l1Modules` and Lesson 2–12's `drills` + `checkpoints`
 * into a single consistent module array for all 12 lessons.
 */
export function getLessonModules(
  lesson: Lesson,
  l1Modules: L1Module[],
  locale: Locale
): UnifiedLessonModule[] {
  const isL1 = lesson.id === 1;

  return lesson.drills.map((drill, index) => {
    const meta = getDrillMeta(lesson, index, locale);
    const checkpoints = getModuleCheckpoints(lesson, index, locale);
    const l1Mod = isL1 ? l1Modules[index] : undefined;

    if (l1Mod) {
      const microTool =
        l1Mod.id === 'm2' ? 'hold30s' : l1Mod.id === 'm4' ? 'lift20' : undefined;
      return {
        index,
        id: drill.id,
        l1Id: l1Mod.id,
        shortTitle: l1Mod.shortTitle,
        title: drill.title,
        detail: drill.detail,
        durationMin: parseDurationMinutes(l1Mod.duration, meta.durationMin),
        animType: l1Mod.animType,
        caption: l1Mod.caption,
        hotspots: l1Mod.hotspots,
        stepDetails: l1Mod.steps,
        microTool,
        checkpoints,
      };
    }

    return {
      index,
      id: drill.id,
      shortTitle: stripParenthetical(drill.title) || drill.title,
      title: drill.title,
      detail: drill.detail,
      durationMin: meta.durationMin,
      animType: drill.animType ?? lesson.animType,
      caption: meta.coachTip || lesson.animCaption,
      checkpoints,
    };
  });
}
