import { getCoachingData } from '../data/coachingEn';
import {
  getL1GearChecks,
  getL1Modules,
  getLessons,
  getSafetyItems,
} from '../data/localizedData';
import type { Lesson, Locale, NavTab, TrainingStep } from '../types/skating';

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
}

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

  if (isSessionOpen) {
    if (trainingStep === 'prep') {
      segs.push(
        isEn
          ? `Preparing ${currentLesson.title}. Recommended venue: ${currentLesson.venue}.`
          : `准备${currentLesson.title}！推荐场地是${currentLesson.venue}。`
      );
      segs.push(isEn ? `Learner: ${PREP_COACHING.learnerCue}` : `宝贝这样做：${PREP_COACHING.learnerCue}`);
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

      segs.push(
        isEn
          ? 'Once geared up, tap Start 5:00 below for warmup, then move to Learn.'
          : '穿戴好以后，点底部开始5分钟热身，再进入下一步看动作。'
      );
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

      segs.push(isEn ? `Learner: ${script.learnerCue}` : `宝贝这样做：${script.learnerCue}`);
      segs.push(isEn ? `Parent: ${script.helperCue}` : `家长这样帮：${script.helperCue}`);

      if (isL1) {
        if (activeL1Mod.id === 'm2' && activeL1Mod.hotspots) {
          segs.push(isEn ? 'Golden Stance has 4 checkpoints:' : '黄金站姿有4个自检部位：');
          activeL1Mod.hotspots.forEach((h) => {
            segs.push(`${h.label}: ${h.detail}`);
          });
          segs.push(
            isEn
              ? 'You can also run the 30-second hold test right on this page.'
              : '页面里还可以直接开始30秒耐力测试。'
          );
        } else if (activeL1Mod.steps && activeL1Mod.steps.length > 0) {
          segs.push(
            isEn
              ? `${activeL1Mod.steps.length} step breakdown. Tap any step to freeze the animation:`
              : `动作分${activeL1Mod.steps.length}步拆解，点屏幕步骤还能定格看：`
          );
          activeL1Mod.steps.forEach((s, i) => {
            segs.push(isEn ? `Step ${i + 1}: ${s}` : `第${i + 1}步，${s}`);
          });
        }
      }

      currentLesson.cues.forEach((c, i) => {
        segs.push(isEn ? `Key cue ${i + 1}: ${c}` : `动作要领第${i + 1}点：${c}`);
      });

      currentLesson.mistakes.forEach((m) => {
        segs.push(
          isEn
            ? `Avoid: ${m.mistake}. Fix: ${m.fix}`
            : `避坑提醒：如果${m.mistake}${m.consequence ? `，容易${m.consequence}` : ''}，纠正方法：${m.fix}`
        );
      });

      segs.push(
        isEn
          ? 'Tap Start Timer below for auto check-in, or switch to AI Lens for live camera feedback!'
          : '点底部开始计时结束会自动打卡，也可以切到AI镜头拍宝贝实时纠偏！'
      );
      return segs;
    }

    if (trainingStep === 'cooldown') {
      segs.push(isEn ? 'Great workout! Time for cooldown stretching.' : '辛苦啦，现在进入课后放松与拉伸！');
      segs.push(isEn ? `Learner: ${COOLDOWN_COACHING.learnerCue}` : `宝贝这样做：${COOLDOWN_COACHING.learnerCue}`);
      segs.push(isEn ? `Parent: ${COOLDOWN_COACHING.helperCue}` : `家长这样帮：${COOLDOWN_COACHING.helperCue}`);
      segs.push(
        isEn
          ? 'Step 1: Walk 1 minute in sneakers to relax feet.'
          : '第1步，脱掉轮滑鞋穿运动鞋走动1分钟，放松足底。'
      );
      segs.push(
        isEn
          ? 'Step 2: Stretch each calf for 20 to 30 seconds.'
          : '第2步，扶墙或扶家长拉伸左右小腿后侧，每侧20到30秒。'
      );
      segs.push(
        isEn
          ? 'Step 3: Pull foot behind to stretch quads. Tap Start 5:00 for guided cues.'
          : '第3步，单腿向后勾脚拉伸大腿前侧，点底部开始5分钟跟随语音换边。'
      );
      return segs;
    }

    // review
    const doneCount = doneDrills.length;
    const totalDrills = currentLesson.drills.length;
    const uncheckedDrills = currentLesson.drills.filter((d) => !doneDrills.includes(d.id));

    segs.push(
      isEn
        ? `Welcome to Lesson ${currentLesson.id} Review!`
        : `恭喜来到第${currentLesson.id}课通关复盘！`
    );
    segs.push(isEn ? `Parent: ${REVIEW_COACHING.helperCue}` : `家长引导：${REVIEW_COACHING.helperCue}`);
    segs.push(isEn ? `Learner: ${REVIEW_COACHING.learnerCue}` : `宝贝回顾：${REVIEW_COACHING.learnerCue}`);

    if (uncheckedDrills.length === 0) {
      segs.push(
        isEn
          ? `All ${totalDrills} modules are checked in. Amazing!`
          : `本课${totalDrills}个模块已经全部打卡完成，太棒了！`
      );
    } else {
      segs.push(
        isEn
          ? `${doneCount} of ${totalDrills} modules checked in. Tap any missed items to adjust.`
          : `本课共${totalDrills}个模块，已打卡${doneCount}个，还有${uncheckedDrills
              .map((d) => d.title)
              .join('、')}未打卡，练过的话可以点一下补上。`
      );
    }

    currentLesson.passCriteria.forEach((c, i) => {
      segs.push(isEn ? `Pass criterion ${i + 1}: ${c}` : `通关自测第${i + 1}条：${c}`);
    });

    segs.push(
      isEn
        ? 'Write a quick practice note and tap Mark Passed at the bottom!'
        : '写一条练习手感笔记，再点底部标记本课过关吧！'
    );
    return segs;
  }

  // Top-level Tabs
  if (activeTab === 'train') {
    const shortTitle = currentLesson.title.replace(/^(第 \d+ 课：|Lesson \d+: )/, '');
    segs.push(
      isEn
        ? `Welcome back! ${completedLessons.length} of ${lessons.length} lessons passed. Today is Lesson ${currentLesson.id}: ${shortTitle}.`
        : `欢迎回来！目前已过关${completedLessons.length}课，今天准备练第${currentLesson.id}课：${shortTitle}。`
    );
    segs.push(
      isEn
        ? `${currentLesson.subtitle}. Venue: ${currentLesson.venue}.`
        : `${currentLesson.subtitle}。推荐场地是${currentLesson.venue}。`
    );
    segs.push(
      isEn
        ? `${doneDrills.length} of ${currentLesson.drills.length} modules completed today.`
        : `本课共${currentLesson.drills.length}个模块，已打卡${doneDrills.length}个：${currentLesson.drills
            .map((d) => d.title)
            .join('、')}。`
    );
    segs.push(
      isEn
        ? 'Tap Start Training or AI Camera to practice together!'
        : '点击开始今日训练或AI镜头分析，教练全程陪宝贝和家长一起练！'
    );
    return segs;
  }

  if (activeTab === 'curriculum') {
    segs.push(
      isEn
        ? `Here is the 4-week 12-lesson roadmap, ${completedLessons.length} lessons passed.`
        : `这里是4周12课训练路线图，目前已过关${completedLessons.length}课。`
    );
    segs.push(
      isEn
        ? 'Week 1 covers grass balance and safe falling. Week 2 covers stride gliding and heel braking.'
        : '第1周在草地学站立和安全摔；第2周上硬地学蹬地滑行和后跟刹车。'
    );
    segs.push(
      isEn
        ? 'Week 3 covers scissor turns and one-foot balance. Week 4 covers T-stop and street skating.'
        : '第3周学剪刀步转弯、单脚平衡和犁式刹车；第4周掌握T字刹车和绕障刷街。'
    );
    return segs;
  }

  if (activeTab === 'toolkit') {
    const unchecked = safetyItems.filter((s) => !safetyChecks.includes(s.id));
    segs.push(
      isEn
        ? 'Here are the safety checklist and guided warmup or stretch videos.'
        : '这里是护具检查与热身拉伸视频页面，上方可以切换5分钟热身或拉伸跟练。'
    );
    if (unchecked.length === 0) {
      segs.push(isEn ? 'All 6 safety items are checked and ready!' : '6项安全护具已全部确认完毕，非常安全！');
    } else {
      segs.push(
        isEn
          ? `${unchecked.length} safety checks remaining: ${unchecked.map((u) => u.label).join(', ')}.`
          : `还有${unchecked.length}项安全检查没勾：${unchecked.map((u) => u.label).join('、')}。每次上鞋前记得核对哦！`
      );
    }
    return segs;
  }

  const pct = Math.round((completedLessons.length / lessons.length) * 100);
  segs.push(
    isEn
      ? `My Progress: ${completedLessons.length} lessons passed, ${pct} percent complete.`
      : `这里是我的学习进度，你们已完成${completedLessons.length}课，总进度百分之${pct}。`
  );
  segs.push(
    geminiConnected
      ? isEn
        ? 'Gemini Live coach is connected for natural voice and live camera feedback.'
        : '目前Gemini Live私教已在线，可以真人语音讲解并配合AI镜头实时点评。'
      : isEn
        ? 'Using offline TTS. Bind an AI Studio Token below to unlock Gemini Live.'
        : '目前使用离线中文语音，可在下方设置里绑定AI Studio Token开启Live私教。'
  );
  return segs;
}
