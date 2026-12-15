import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getCoachingData } from '../data/coachingEn';
import { getLessonModules, type UnifiedLessonModule } from '../data/lessonModules';
import {
  getL1GearChecks,
  getL1Modules,
  getLessons,
  getSafetyItems,
  getTimerPhases,
  getWarmupVideos,
} from '../data/localizedData';
import { getUiText } from '../i18n/ui';
import type {
  ChildProfile,
  L1HotspotId,
  L1Module,
  LearnStageMode,
  Lesson,
  Locale,
  NavTab,
  NextSessionFocus,
  PoseSessionSummary,
  RewardSticker,
  SafetyItem,
  SkatingState,
  TrainingStep,
  GearCheckItem,
  WeaknessId,
} from '../types/skating';
import { playChime, playPassChime, triggerHaptic } from '../utils/audio';
import {
  dismissWeakness,
  markWeaknessMastered,
  recordPoseObservation,
} from '../utils/coachMemory';
import {
  DEFAULT_STATE,
  getTodayKey,
  loadInitialState,
  parseImportedProgress,
  STORAGE_KEY,
} from '../utils/storage';

interface HashRoute {
  isSessionOpen: boolean;
  activeTab: NavTab;
  lessonId?: number;
  trainingStep?: TrainingStep;
  moduleIdx?: number;
}

const VALID_TABS: NavTab[] = ['train', 'curriculum', 'toolkit', 'profile'];
const VALID_STEPS: TrainingStep[] = ['prep', 'learn', 'game', 'cooldown', 'review'];

function parseHashRoute(): HashRoute | null {
  if (typeof window === 'undefined') return null;
  const h = window.location.hash.replace(/^#/, '');
  if (!h) return null;
  if (h.startsWith('session=')) {
    const parts = h.slice('session='.length).split('/');
    const lid = Number(parts[0]);
    const step = VALID_STEPS.includes(parts[1] as TrainingStep)
      ? (parts[1] as TrainingStep)
      : 'prep';
    const mod = Number(parts[2] ?? 0);
    if (lid >= 1 && lid <= 12) {
      return {
        isSessionOpen: true,
        activeTab: 'train',
        lessonId: lid,
        trainingStep: step,
        moduleIdx: Number.isFinite(mod) && mod >= 0 ? mod : 0,
      };
    }
  }
  if (h.startsWith('tab=')) {
    const tab = h.slice('tab='.length) as NavTab;
    if (VALID_TABS.includes(tab)) {
      return { isSessionOpen: false, activeTab: tab };
    }
  }
  return null;
}

function buildHashString(
  isSessionOpen: boolean,
  activeTab: NavTab,
  lessonId: number,
  step: TrainingStep,
  moduleIdx: number
): string {
  if (isSessionOpen) {
    return `#session=${lessonId}/${step}/${moduleIdx}`;
  }
  return `#tab=${activeTab}`;
}

export interface ProgressContextValue {
  state: SkatingState;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: ReturnType<typeof getUiText>;
  lessons: Lesson[];
  l1Modules: L1Module[];
  safetyItems: SafetyItem[];
  l1GearChecks: GearCheckItem[];
  warmupVideos: ReturnType<typeof getWarmupVideos>;
  timerPhases: ReturnType<typeof getTimerPhases>;
  coaching: ReturnType<typeof getCoachingData>;

  currentLesson: Lesson;
  lessonModules: UnifiedLessonModule[];
  activeModule: UnifiedLessonModule | undefined;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  trainingStep: TrainingStep;
  setTrainingStep: (step: TrainingStep) => void;
  isSessionOpen: boolean;
  openSession: (step?: TrainingStep, moduleIdx?: number) => void;
  closeSession: () => void;

  learnStageMode: LearnStageMode;
  setLearnStageMode: (mode: LearnStageMode) => void;
  activeModuleIdx: number;
  activeCheckpointIdx: number;
  setActiveCheckpointIdx: (idx: number) => void;
  selectModule: (idx: number) => void;
  selectLesson: (
    id: number,
    enterSession?: boolean,
    targetStep?: TrainingStep,
    targetModuleIdx?: number
  ) => void;
  selectL1Module: (idx: number) => void;
  selectL1Hotspot: (id: L1HotspotId) => void;
  toggleL1Gear: (id: string) => void;
  incL1LiftCount: () => void;
  resetL1LiftCount: () => void;
  selectLessonVideo: (idx: number) => void;
  toggleDrill: (drillId: string) => void;
  markDrillDone: (lessonId: number, drillId: string) => void;
  toggleCriteria: (idx: number) => void;
  toggleCompleteLesson: () => void;
  updateNote: (lessonId: number, text: string) => void;
  toggleSafety: (id: string) => void;
  checkAllSafety: () => void;
  resetSafety: () => void;
  completeOnboarding: (startLessonId: number, childProfile?: ChildProfile) => void;
  reopenOnboarding: () => void;
  resetAllProgress: () => void;
  markCheckpointPassed: (moduleKey: string, checkpointId: string) => void;
  savePoseSummary: (summary: PoseSessionSummary) => void;
  applyAiNextFocus: (focus: NextSessionFocus) => void;
  resolveWeakness: (id: WeaknessId, action: 'mastered' | 'dismiss') => void;
  updateChildProfile: (profile: ChildProfile) => void;
  setHasHeelBrake: (value: boolean) => void;
  toggleRecall: (lessonId: number) => void;
  toggleGameDone: (lessonId: number) => void;
  importProgressState: (raw: string) => boolean;
  patchState: (updater: (prev: SkatingState) => SkatingState) => void;
  awardPracticeReward: (reward: { stars: number; sticker?: Omit<RewardSticker, 'date'> }) => void;

  celebrationBadge: string | null;
  dismissCelebration: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const initialRoute = useMemo(() => parseHashRoute(), []);
  const [state, setState] = useState<SkatingState>(() => {
    const base = loadInitialState();
    if (initialRoute?.lessonId) {
      return { ...base, currentLessonId: initialRoute.lessonId };
    }
    return base;
  });
  const [activeTab, setActiveTabState] = useState<NavTab>(initialRoute?.activeTab || 'train');
  const [trainingStep, setTrainingStepState] = useState<TrainingStep>(
    initialRoute?.trainingStep || 'prep'
  );
  const [isSessionOpen, setIsSessionOpen] = useState<boolean>(
    Boolean(initialRoute?.isSessionOpen)
  );
  const [moduleIdx, setModuleIdx] = useState<number>(initialRoute?.moduleIdx || 0);
  const [learnStageMode, setLearnStageMode] = useState<LearnStageMode>('anim');
  const [activeCheckpointIdx, setActiveCheckpointIdx] = useState<number>(0);
  const [celebrationBadge, setCelebrationBadge] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const locale: Locale = state.locale || 'en';
  const hasHeelBrake = state.hasHeelBrake ?? true;
  const t = useMemo(() => getUiText(locale), [locale]);
  const lessons = useMemo(() => getLessons(locale, hasHeelBrake), [locale, hasHeelBrake]);
  const l1Modules = useMemo(() => getL1Modules(locale), [locale]);
  const safetyItems = useMemo(() => getSafetyItems(locale), [locale]);
  const l1GearChecks = useMemo(() => getL1GearChecks(locale), [locale]);
  const warmupVideos = useMemo(() => getWarmupVideos(locale), [locale]);
  const timerPhases = useMemo(() => getTimerPhases(locale), [locale]);
  const coaching = useMemo(() => getCoachingData(locale), [locale]);

  const currentLesson = useMemo(
    () => lessons.find((l) => l.id === state.currentLessonId) || lessons[0],
    [lessons, state.currentLessonId]
  );

  const lessonModules = useMemo(
    () => getLessonModules(currentLesson, l1Modules, locale),
    [currentLesson, l1Modules, locale]
  );

  const rawModuleIdx = currentLesson.id === 1 ? state.l1ActiveModuleIdx : moduleIdx;
  const activeModuleIdx = Math.max(0, Math.min(rawModuleIdx, Math.max(0, lessonModules.length - 1)));
  const activeModule = lessonModules[activeModuleIdx];

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN';
  }, [locale]);

  // Debounced localStorage persistence + flush on unload
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore quota errors
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [state]);

  useEffect(() => {
    const flush = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateRef.current));
      } catch {
        // Ignore
      }
    };
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  }, []);

  // Sync URL hash for mobile back button & deep links
  const applyingHashRef = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined' || applyingHashRef.current) return;
    const targetHash = buildHashString(
      isSessionOpen,
      activeTab,
      currentLesson.id,
      trainingStep,
      activeModuleIdx
    );
    if (window.location.hash !== targetHash) {
      try {
        window.history.pushState(null, '', targetHash);
      } catch {
        window.location.hash = targetHash;
      }
    }
  }, [isSessionOpen, activeTab, currentLesson.id, trainingStep, activeModuleIdx]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      if (!parsed) return;
      applyingHashRef.current = true;
      setIsSessionOpen(parsed.isSessionOpen);
      setActiveTabState(parsed.activeTab);
      if (parsed.trainingStep) setTrainingStepState(parsed.trainingStep);
      if (parsed.lessonId) {
        setState((prev) => ({ ...prev, currentLessonId: parsed.lessonId! }));
      }
      if (parsed.moduleIdx !== undefined) {
        setModuleIdx(parsed.moduleIdx);
      }
      window.setTimeout(() => {
        applyingHashRef.current = false;
      }, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Reset checkpoint index when switching module/lesson
  useEffect(() => {
    setActiveCheckpointIdx(0);
  }, [currentLesson.id, activeModuleIdx]);

  const setActiveTab = useCallback((tab: NavTab) => {
    setIsSessionOpen(false);
    setActiveTabState(tab);
  }, []);

  const setTrainingStep = useCallback((step: TrainingStep) => {
    setTrainingStepState(step);
  }, []);

  const openSession = useCallback((step?: TrainingStep, targetModIdx?: number) => {
    triggerHaptic(12);
    if (step) setTrainingStepState(step);
    if (targetModIdx !== undefined) {
      if (stateRef.current.currentLessonId === 1) {
        setState((prev) => ({ ...prev, l1ActiveModuleIdx: targetModIdx }));
      } else {
        setModuleIdx(targetModIdx);
      }
    }
    setIsSessionOpen(true);
    window.scrollTo({ top: 0 });
  }, []);

  const closeSession = useCallback(() => {
    triggerHaptic(8);
    setIsSessionOpen(false);
  }, []);

  const setLocale = useCallback((nextLocale: Locale) => {
    triggerHaptic(8);
    setState((prev) => ({ ...prev, locale: nextLocale }));
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'en' ? 'zh' : 'en');
  }, [locale, setLocale]);

  const selectModule = useCallback(
    (idx: number) => {
      triggerHaptic(8);
      if (currentLesson.id === 1) {
        setState((prev) => ({ ...prev, l1ActiveModuleIdx: idx }));
      } else {
        setModuleIdx(idx);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentLesson.id]
  );

  const selectLesson = useCallback(
    (id: number, enterSession = true, targetStep: TrainingStep = 'prep', targetModIdx = 0) => {
      triggerHaptic(10);
      setModuleIdx(targetModIdx);
      setState((prev) => ({
        ...prev,
        currentLessonId: id,
        l1ActiveModuleIdx: id === 1 ? targetModIdx : prev.l1ActiveModuleIdx,
        activeVideoIdx: 0,
      }));
      setTrainingStepState(targetStep);
      setActiveTabState('train');
      if (enterSession) {
        setIsSessionOpen(true);
      }
      window.scrollTo({ top: 0 });
    },
    []
  );

  const selectL1Module = useCallback((idx: number) => {
    triggerHaptic(8);
    setState((prev) => ({ ...prev, l1ActiveModuleIdx: idx }));
  }, []);

  const selectL1Hotspot = useCallback((id: L1HotspotId) => {
    triggerHaptic(8);
    setState((prev) => ({ ...prev, l1ActiveHotspot: id }));
  }, []);

  const toggleL1Gear = useCallback((id: string) => {
    triggerHaptic(10);
    setState((prev) => ({
      ...prev,
      l1GearChecks: prev.l1GearChecks.includes(id)
        ? prev.l1GearChecks.filter((x) => x !== id)
        : [...prev.l1GearChecks, id],
    }));
  }, []);

  const incL1LiftCount = useCallback(() => {
    triggerHaptic(12);
    setState((prev) => {
      const next = prev.l1LiftCount + 1;
      if (next === 20) {
        playChime();
        triggerHaptic(40);
        showToast(
          locale === 'en'
            ? '🎉 Awesome! 20 alternating lifts complete!'
            : '🎉 太棒了！已完成 20 次原地重心转移微抬脚！'
        );
      }
      return { ...prev, l1LiftCount: next };
    });
  }, [locale, showToast]);

  const resetL1LiftCount = useCallback(() => {
    triggerHaptic(10);
    setState((prev) => ({ ...prev, l1LiftCount: 0 }));
  }, []);

  const selectLessonVideo = useCallback((idx: number) => {
    triggerHaptic(8);
    setState((prev) => ({ ...prev, activeVideoIdx: idx }));
  }, []);

  const toggleDrill = useCallback((drillId: string) => {
    triggerHaptic(12);
    setState((prev) => {
      const lid = prev.currentLessonId;
      const list = prev.completedDrills[lid] || [];
      const nextList = list.includes(drillId)
        ? list.filter((x) => x !== drillId)
        : [...list, drillId];
      return {
        ...prev,
        completedDrills: { ...prev.completedDrills, [lid]: nextList },
      };
    });
  }, []);

  const markDrillDone = useCallback((lessonId: number, drillId: string) => {
    setState((prev) => {
      const list = prev.completedDrills[lessonId] || [];
      if (list.includes(drillId)) return prev;
      return {
        ...prev,
        completedDrills: { ...prev.completedDrills, [lessonId]: [...list, drillId] },
      };
    });
  }, []);

  const toggleCriteria = useCallback(
    (idx: number) => {
      triggerHaptic(12);
      setState((prev) => {
        const lid = prev.currentLessonId;
        const list = prev.completedCriteria[lid] || [];
        const nextList = list.includes(idx)
          ? list.filter((x) => x !== idx)
          : [...list, idx];
        const lesson = lessons.find((l) => l.id === lid);
        if (
          lesson &&
          nextList.length === lesson.passCriteria.length &&
          list.length < nextList.length
        ) {
          playChime();
        }
        return {
          ...prev,
          completedCriteria: { ...prev.completedCriteria, [lid]: nextList },
        };
      });
    },
    [lessons]
  );

  const toggleCompleteLesson = useCallback(() => {
    triggerHaptic(20);
    setState((prev) => {
      const lid = prev.currentLessonId;
      const isDone = prev.completedLessons.includes(lid);
      if (isDone) {
        showToast(locale === 'en' ? 'Unmarked lesson completion' : '已取消本课过关标记');
        return {
          ...prev,
          completedLessons: prev.completedLessons.filter((x) => x !== lid),
        };
      } else {
        playPassChime();
        const badgeId = `lesson-${lid}`;
        const existingBadges = prev.earnedBadges || [];
        const nextBadges = existingBadges.includes(badgeId)
          ? existingBadges
          : [...existingBadges, badgeId];
        setCelebrationBadge(badgeId);
        showToast(
          locale === 'en'
            ? lid === 12
              ? '🎉 All 12 lessons complete! You graduated!'
              : `🎉 Awesome! Lesson ${lid} passed!`
            : lid === 12
              ? '🎉 恭喜完成全部 12 课，正式毕业！'
              : `🎉 太棒了！第 ${lid} 课已过关！`
        );
        return {
          ...prev,
          completedLessons: [...prev.completedLessons, lid],
          earnedBadges: nextBadges,
        };
      }
    });
  }, [locale, showToast]);

  const updateNote = useCallback((lessonId: number, text: string) => {
    setState((prev) => ({
      ...prev,
      notes: { ...prev.notes, [lessonId]: text },
    }));
  }, []);

  const toggleSafety = useCallback((id: string) => {
    triggerHaptic(10);
    const today = getTodayKey();
    setState((prev) => ({
      ...prev,
      safetyCheckedDate: today,
      safetyChecks: prev.safetyChecks.includes(id)
        ? prev.safetyChecks.filter((x) => x !== id)
        : [...prev.safetyChecks, id],
    }));
  }, []);

  const checkAllSafety = useCallback(() => {
    triggerHaptic(18);
    const today = getTodayKey();
    setState((prev) => ({
      ...prev,
      safetyCheckedDate: today,
      safetyChecks: safetyItems.map((item) => item.id),
    }));
    showToast(
      locale === 'en'
        ? '✅ All 6 safety checks ready!'
        : '✅ 6 项护具与场地已全部确认就绪！'
    );
  }, [locale, safetyItems, showToast]);

  const resetSafety = useCallback(() => {
    triggerHaptic(10);
    setState((prev) => ({ ...prev, safetyChecks: [], safetyCheckedDate: getTodayKey() }));
  }, []);

  const completeOnboarding = useCallback((startLessonId: number, childProfile?: ChildProfile) => {
    triggerHaptic(18);
    setState((prev) => ({
      ...prev,
      currentLessonId: startLessonId,
      activeVideoIdx: 0,
      onboardingDone: true,
      childProfile: childProfile ? { ...prev.childProfile, ...childProfile } : prev.childProfile,
    }));
    setTrainingStepState('prep');
    setActiveTabState('train');
    setIsSessionOpen(false);
  }, []);

  const reopenOnboarding = useCallback(() => {
    setIsSessionOpen(false);
    setState((prev) => ({ ...prev, onboardingDone: false }));
  }, []);

  const resetAllProgress = useCallback(() => {
    triggerHaptic(30);
    setIsSessionOpen(false);
    setState((prev) => ({
      ...DEFAULT_STATE,
      safetyCheckedDate: getTodayKey(),
      onboardingDone: true,
      locale: prev.locale,
    }));
    setTrainingStepState('prep');
    showToast(locale === 'en' ? 'All progress reset' : '已重置全部训练进度');
  }, [locale, showToast]);

  const markCheckpointPassed = useCallback((moduleKey: string, checkpointId: string) => {
    setState((prev) => {
      const map = prev.completedCheckpoints || {};
      const list = map[moduleKey] || [];
      if (list.includes(checkpointId)) return prev;
      return {
        ...prev,
        completedCheckpoints: {
          ...map,
          [moduleKey]: [...list, checkpointId],
        },
      };
    });
  }, []);

  const savePoseSummary = useCallback(
    (summary: PoseSessionSummary) => {
      setState((prev) => ({
        ...prev,
        poseSummaries: {
          ...(prev.poseSummaries || {}),
          [summary.lessonId]: summary,
        },
        coachMemory: recordPoseObservation(prev.coachMemory, summary, prev.locale || 'en'),
      }));
    },
    []
  );

  const applyAiNextFocus = useCallback((focus: NextSessionFocus) => {
    setState((prev) => ({
      ...prev,
      coachMemory: {
        weaknesses: prev.coachMemory?.weaknesses || {},
        history: prev.coachMemory?.history || [],
        ...prev.coachMemory,
        nextSessionFocus: focus,
      },
    }));
  }, []);

  const resolveWeakness = useCallback(
    (id: WeaknessId, action: 'mastered' | 'dismiss') => {
      triggerHaptic(14);
      const today = getTodayKey();
      setState((prev) => ({
        ...prev,
        coachMemory:
          action === 'mastered'
            ? markWeaknessMastered(prev.coachMemory, id, today)
            : dismissWeakness(prev.coachMemory, id),
      }));
      showToast(
        action === 'mastered'
          ? locale === 'en'
            ? '🎉 Marked as mastered!'
            : '🎉 已标记为攻克！'
          : locale === 'en'
            ? 'Weakness note dismissed'
            : '已忽略该提醒'
      );
    },
    [locale, showToast]
  );

  const updateChildProfile = useCallback((profile: ChildProfile) => {
    setState((prev) => ({
      ...prev,
      childProfile: profile,
    }));
  }, []);

  const setHasHeelBrake = useCallback((value: boolean) => {
    triggerHaptic(10);
    setState((prev) => ({
      ...prev,
      hasHeelBrake: value,
    }));
  }, []);

  const toggleRecall = useCallback((lessonId: number) => {
    triggerHaptic(12);
    setState((prev) => ({
      ...prev,
      completedRecalls: {
        ...(prev.completedRecalls || {}),
        [lessonId]: !prev.completedRecalls?.[lessonId],
      },
    }));
  }, []);

  const toggleGameDone = useCallback((lessonId: number) => {
    triggerHaptic(15);
    setState((prev) => ({
      ...prev,
      completedGames: {
        ...(prev.completedGames || {}),
        [lessonId]: !prev.completedGames?.[lessonId],
      },
    }));
  }, []);

  const importProgressState = useCallback(
    (raw: string): boolean => {
      const parsed = parseImportedProgress(raw);
      if (!parsed) {
        showToast(locale === 'en' ? 'Invalid backup JSON file' : '备份文件格式无效');
        return false;
      }
      setState(parsed);
      showToast(locale === 'en' ? '✅ Progress restored!' : '✅ 训练进度已恢复！');
      return true;
    },
    [locale, showToast]
  );

  const patchState = useCallback((updater: (prev: SkatingState) => SkatingState) => {
    setState(updater);
  }, []);

  const awardPracticeReward = useCallback(
    (reward: { stars: number; sticker?: Omit<RewardSticker, 'date'> }) => {
      setState((prev) => {
        const nextStars = (prev.rewardStars || 0) + Math.max(0, reward.stars);
        const existingStickers = prev.rewardStickers || [];
        let nextStickers = existingStickers;
        if (reward.sticker) {
          const today = getTodayKey();
          const alreadyEarned = existingStickers.some(
            (s) => s.id === reward.sticker!.id && s.date === today
          );
          if (!alreadyEarned) {
            nextStickers = [
              ...existingStickers,
              { ...reward.sticker, date: today },
            ].slice(-60);
          }
        }
        return {
          ...prev,
          rewardStars: nextStars,
          rewardStickers: nextStickers,
        };
      });
    },
    []
  );

  const dismissCelebration = useCallback(() => {
    setCelebrationBadge(null);
  }, []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      state,
      locale,
      setLocale,
      toggleLocale,
      t,
      lessons,
      l1Modules,
      safetyItems,
      l1GearChecks,
      warmupVideos,
      timerPhases,
      coaching,
      currentLesson,
      lessonModules,
      activeModule,
      activeTab,
      setActiveTab,
      trainingStep,
      setTrainingStep,
      isSessionOpen,
      openSession,
      closeSession,
      learnStageMode,
      setLearnStageMode,
      activeModuleIdx,
      activeCheckpointIdx,
      setActiveCheckpointIdx,
      selectModule,
      selectLesson,
      selectL1Module,
      selectL1Hotspot,
      toggleL1Gear,
      incL1LiftCount,
      resetL1LiftCount,
      selectLessonVideo,
      toggleDrill,
      markDrillDone,
      toggleCriteria,
      toggleCompleteLesson,
      updateNote,
      toggleSafety,
      checkAllSafety,
      resetSafety,
      completeOnboarding,
      reopenOnboarding,
      resetAllProgress,
      markCheckpointPassed,
      savePoseSummary,
      applyAiNextFocus,
      resolveWeakness,
      updateChildProfile,
      setHasHeelBrake,
      toggleRecall,
      toggleGameDone,
      importProgressState,
      patchState,
      awardPracticeReward,
      celebrationBadge,
      dismissCelebration,
      toastMessage,
      showToast,
    }),
    [
      state,
      locale,
      setLocale,
      toggleLocale,
      t,
      lessons,
      l1Modules,
      safetyItems,
      l1GearChecks,
      warmupVideos,
      timerPhases,
      coaching,
      currentLesson,
      lessonModules,
      activeModule,
      activeTab,
      setActiveTab,
      trainingStep,
      setTrainingStep,
      isSessionOpen,
      openSession,
      closeSession,
      learnStageMode,
      activeModuleIdx,
      activeCheckpointIdx,
      selectModule,
      selectLesson,
      selectL1Module,
      selectL1Hotspot,
      toggleL1Gear,
      incL1LiftCount,
      resetL1LiftCount,
      selectLessonVideo,
      toggleDrill,
      markDrillDone,
      toggleCriteria,
      toggleCompleteLesson,
      updateNote,
      toggleSafety,
      checkAllSafety,
      resetSafety,
      completeOnboarding,
      reopenOnboarding,
      resetAllProgress,
      markCheckpointPassed,
      savePoseSummary,
      applyAiNextFocus,
      resolveWeakness,
      updateChildProfile,
      setHasHeelBrake,
      toggleRecall,
      toggleGameDone,
      importProgressState,
      patchState,
      awardPracticeReward,
      celebrationBadge,
      dismissCelebration,
      toastMessage,
      showToast,
    ]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgressStore(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgressStore must be used within ProgressProvider');
  return ctx;
}
