import { getCoachingData } from '../data/coachingEn';
import {
  getL1GearChecks,
  getL1Modules,
  getLessons,
  getSafetyItems,
} from '../data/localizedData';
import type { CoachMemory, Lesson, Locale, NavTab, TrainingStep } from '../types/skating';

export interface BuildPageScriptParams {
  locale: Locale;
  isSessionOpen: boolean;
  activeTab: NavTab;
  trainingStep: TrainingStep;
  currentLesson: Lesson;
  activeModuleIdx: number;
  completedLessons: number[];
  completedDrills: Record<number, string[]>;
  safetyChecks: string[];
  l1GearChecks: string[];
  geminiConnected: boolean;
  childName?: string;
  coachMemory?: CoachMemory;
}

/**
 * Concise, natural 1-2 sentence intro spoken automatically ONLY during active training session.
 * Browsing tabs (train, curriculum, toolkit, profile) remain silent unless user taps Replay.
 */
export function buildStepIntroSegments({
  locale,
  isSessionOpen,
  trainingStep,
  currentLesson,
  activeModuleIdx,
  safetyChecks,
  childName,
  coachMemory,
}: BuildPageScriptParams): string[] {
  if (!isSessionOpen) return [];

  const isEn = locale === 'en';
  const namePrefix = childName?.trim()
    ? isEn
      ? `${childName.trim()}, `
      : `${childName.trim()}，`
    : '';
  const l1Modules = getL1Modules(locale);
  const safetyItems = getSafetyItems(locale);
  const { L1_MODULE_COACHING, LESSON_COACHING, COOLDOWN_COACHING, REVIEW_COACHING } =
    getCoachingData(locale);

  if (trainingStep === 'prep') {
    const remaining = safetyItems.length - safetyChecks.length;
    const focusHeadline = coachMemory?.nextSessionFocus?.headline;
    const focusSuffix = focusHeadline
      ? isEn
        ? ` Coach’s note: ${focusHeadline}`
        : ` 私教重点提醒：${focusHeadline}`
      : '';
    if (remaining > 0) {
      return [
        isEn
          ? `${namePrefix}start with 5 minutes of off-skates warmup first, then check ${remaining} safety items before lacing up.${focusSuffix}`
          : `${namePrefix}先不穿鞋热身 5 分钟，热完身再穿护具核对 ${remaining} 项安全检查。${focusSuffix}`,
      ];
    }
    return [
      isEn
        ? `${namePrefix}all safety gear is ready! Let’s start learning.${focusSuffix}`
        : `${namePrefix}护具全部就绪！准备进入动作练习吧。${focusSuffix}`,
    ];
  }

  if (trainingStep === 'learn') {
    const isL1 = currentLesson.id === 1;
    const activeL1Mod = l1Modules[activeModuleIdx] || l1Modules[0];
    const activeDrill = currentLesson.drills[activeModuleIdx] || currentLesson.drills[0];
    const modName = isL1
      ? activeL1Mod.shortTitle
      : (activeDrill?.title || currentLesson.title).replace(/（.*）$|\s*\(.*\)$/, '');
    const script = isL1
      ? L1_MODULE_COACHING[activeL1Mod.id] || L1_MODULE_COACHING.m1
      : LESSON_COACHING[currentLesson.id] || LESSON_COACHING[1];

    return [
      isEn
        ? `${namePrefix}now practicing ${modName}. ${script.learnerCue}`
        : `${namePrefix}这组练「${modName}」。${script.learnerCue}`,
    ];
  }

  if (trainingStep === 'game') {
    const game = currentLesson.gameDrill;
    return [
      isEn
        ? `${namePrefix}game time! Let’s play ${game?.title || 'our skating game'}. ${game?.rules || ''}`
        : `${namePrefix}趣味游戏时间到！我们来玩「${game?.title || '亲子轮滑游戏'}」。${game?.rules || ''}`,
    ];
  }

  if (trainingStep === 'cooldown') {
    return [
      isEn
        ? `${namePrefix}great job! Time for 5 minutes of calf and quad stretches. ${COOLDOWN_COACHING.learnerCue}`
        : `${namePrefix}辛苦啦！现在放松拉伸 5 分钟。${COOLDOWN_COACHING.learnerCue}`,
    ];
  }

  return [
    isEn
      ? `${namePrefix}welcome to Lesson ${currentLesson.id} review! ${REVIEW_COACHING.learnerCue}`
      : `${namePrefix}来到第 ${currentLesson.id} 课复盘！${REVIEW_COACHING.learnerCue}`,
  ];
}

/**
 * Full detailed page breakdown spoken only when the user explicitly taps the Coach Orb to replay/listen.
 */
export function buildPageCoachSegments({
  locale,
  isSessionOpen,
  activeTab,
  trainingStep,
  currentLesson,
  activeModuleIdx,
  completedLessons,
  completedDrills,
  safetyChecks,
  l1GearChecks,
  geminiConnected,
  childName,
}: BuildPageScriptParams): string[] {
  const {
    PREP_COACHING,
    L1_MODULE_COACHING,
    LESSON_COACHING,
    COOLDOWN_COACHING,
    REVIEW_COACHING,
  } = getCoachingData(locale);
  const l1Modules = getL1Modules(locale);
  const lessons = getLessons(locale);
  const safetyItems = getSafetyItems(locale);
  const l1GearChecksList = getL1GearChecks(locale);

  const doneDrills = completedDrills[currentLesson.id] || [];
  const segs: string[] = [];
  const isEn = locale === 'en';
  const who = childName?.trim() || (isEn ? 'skater' : '宝贝');

  if (isSessionOpen) {
    if (trainingStep === 'prep') {
      segs.push(
        isEn
          ? `Preparing ${currentLesson.title}. Recommended venue: ${currentLesson.venue}.`
          : `准备${currentLesson.title}！推荐场地是${currentLesson.venue}。`
      );
      segs.push(isEn ? `${who}: ${PREP_COACHING.learnerCue}` : `${who}这样做：${PREP_COACHING.learnerCue}`);
      segs.push(isEn ? `Parent: ${PREP_COACHING.helperCue}` : `家长这样帮：${PREP_COACHING.helperCue}`);

      const uncheckedSafety = safetyItems.filter((s) => !safetyChecks.includes(s.id));
      if (uncheckedSafety.length === 0) {
        segs.push(
          isEn
            ? 'All 6 safety gear checks are complete. Great job!'
            : '6项安全护具已经全部检查完毕，非常棒！'
        );
      } else {
        segs.push(
          isEn
            ? `${uncheckedSafety.length} safety checks remaining: ${uncheckedSafety
                .map((s) => s.label)
                .join(', ')}.`
            : `上鞋前还有${uncheckedSafety.length}项安全检查没勾：${uncheckedSafety
                .map((s) => s.label)
                .join('、')}。`
        );
      }

      if (currentLesson.id === 1) {
        segs.push(
          isEn
            ? `Lesson 1 also has 3 hardcore fit checks, ${l1GearChecks.length} completed.`
            : `第1课还有3点硬核穿戴自检，目前已查${l1GearChecks.length}项。`
        );
        l1GearChecksList.forEach((g) => {
          segs.push(`${g.title}: ${g.desc}`);
        });
      }
      return segs;
    }

    if (trainingStep === 'learn') {
      const isL1 = currentLesson.id === 1;
      const activeL1Mod = l1Modules[activeModuleIdx] || l1Modules[0];
      const activeDrill = currentLesson.drills[activeModuleIdx] || currentLesson.drills[0];
      const script = isL1
        ? L1_MODULE_COACHING[activeL1Mod.id] || L1_MODULE_COACHING.m1
        : LESSON_COACHING[currentLesson.id] || LESSON_COACHING[1];

      if (isL1) {
        segs.push(
          isEn
            ? `Lesson 1 Module ${activeModuleIdx + 1}, ${activeL1Mod.title}, ${activeL1Mod.duration}.`
            : `第1课模块${activeModuleIdx + 1}，${activeL1Mod.title}，建议练习${activeL1Mod.duration}。`
        );
      } else {
        segs.push(
          isEn
            ? `Lesson ${currentLesson.id} Module ${activeModuleIdx + 1}: ${activeDrill?.title || ''}.`
            : `第${currentLesson.id}课模块${activeModuleIdx + 1}：${activeDrill?.title || ''}。`
        );
      }

      if (activeDrill) {
        segs.push(isEn ? `Goal: ${activeDrill.detail}` : `练习目标：${activeDrill.detail}`);
      }

      segs.push(isEn ? `${who}: ${script.learnerCue}` : `${who}这样做：${script.learnerCue}`);
      segs.push(isEn ? `Parent: ${script.helperCue}` : `家长这样帮：${script.helperCue}`);

      currentLesson.cues.forEach((c, i) => {
        segs.push(isEn ? `Key cue ${i + 1}: ${c}` : `动作要领第${i + 1}点：${c}`);
      });

      return segs;
    }

    if (trainingStep === 'game') {
      const game = currentLesson.gameDrill;
      segs.push(
        isEn
          ? `Game time: ${game?.title || 'Parent-Child Skating Game'}, ${game?.durationMin || 3} minutes.`
          : `趣味巩固游戏：${game?.title || '亲子轮滑游戏'}，建议玩${game?.durationMin || 3}分钟。`
      );
      if (game) {
        segs.push(isEn ? `${who}: ${game.rules}` : `${who}玩法：${game.rules}`);
        segs.push(isEn ? `Parent: ${game.parentRole}` : `家长配合：${game.parentRole}`);
      }
      return segs;
    }

    if (trainingStep === 'cooldown') {
      segs.push(isEn ? 'Great workout! Time for cooldown stretching.' : '辛苦啦，现在进入课后放松与拉伸！');
      segs.push(isEn ? `${who}: ${COOLDOWN_COACHING.learnerCue}` : `${who}这样做：${COOLDOWN_COACHING.learnerCue}`);
      segs.push(isEn ? `Parent: ${COOLDOWN_COACHING.helperCue}` : `家长这样帮：${COOLDOWN_COACHING.helperCue}`);
      return segs;
    }

    const doneCount = doneDrills.length;
    const totalDrills = currentLesson.drills.length;
    segs.push(
      isEn
        ? `Lesson ${currentLesson.id} Review: ${doneCount} of ${totalDrills} modules checked in.`
        : `第${currentLesson.id}课通关复盘：本课${totalDrills}个模块已打卡${doneCount}个。`
    );
    segs.push(isEn ? `Parent: ${REVIEW_COACHING.helperCue}` : `家长引导：${REVIEW_COACHING.helperCue}`);
    return segs;
  }

  // Top-level Tabs (manual replay only)
  if (activeTab === 'train') {
    const shortTitle = currentLesson.title.replace(/^(第 \d+ 课：|Lesson \d+: )/, '');
    segs.push(
      isEn
        ? `Welcome back! ${completedLessons.length} of ${lessons.length} lessons passed. Today is Lesson ${currentLesson.id}: ${shortTitle}.`
        : `欢迎回来！目前已过关${completedLessons.length}课，今天准备练第${currentLesson.id}课：${shortTitle}。`
    );
    return segs;
  }

  if (activeTab === 'curriculum') {
    segs.push(
      isEn
        ? `4-stage 12-lesson roadmap, ${completedLessons.length} lessons passed.`
        : `这里是4阶段12课训练路线图，目前已过关${completedLessons.length}课。`
    );
    return segs;
  }

  if (activeTab === 'toolkit') {
    segs.push(
      isEn
        ? 'Outdoor toolkit: stopwatch, gear sizing, fall rescue guide, and warmup cards.'
        : '这里是户外实用工具箱，包含自由秒表、护具尺码指南、摔倒自救速查和热身拉伸卡片。'
    );
    return segs;
  }

  const pct = Math.round((completedLessons.length / lessons.length) * 100);
  segs.push(
    isEn
      ? `My Progress: ${completedLessons.length} lessons passed, ${pct} percent complete.`
      : `这里是我的学习进度，已完成${completedLessons.length}课，总进度百分之${pct}。`
  );
  segs.push(
    geminiConnected
      ? isEn
        ? 'Gemini Live coach is connected.'
        : '目前Gemini Live私教已在线。'
      : isEn
        ? 'Using offline TTS.'
        : '目前使用离线语音。'
  );
  return segs;
}
