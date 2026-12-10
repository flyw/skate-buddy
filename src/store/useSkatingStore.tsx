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
  GearCheckItem,
  L1HotspotId,
  L1Module,
  LearnStageMode,
  Lesson,
  Locale,
  NavTab,
  SafetyItem,
  SkatingState,
  TimerPhase,
  TrainingStep,
} from '../types/skating';
import { playChime, triggerHaptic } from '../utils/audio';
import {
  coachSpeak,
  coachSpeakSegments,
  stopCoachVoice,
  subscribeCoachSpeaking,
} from '../utils/coachVoice';
import {
  geminiLive,
  loadStoredApiKey,
  saveStoredApiKey,
  type GeminiLiveStatus,
} from '../utils/geminiLive';
import { buildPageCoachSegments } from '../utils/pageCoachScript';

export const STORAGE_KEY = 'inline_skating_4week_v2';

export const TIMER_PHASES = getTimerPhases('en');

const DEFAULT_STATE: SkatingState = {
  currentLessonId: 1,
  l1ActiveModuleIdx: 0,
  l1ActiveHotspot: 'knees',
  l1GearChecks: [],
  l1LiftCount: 0,
  activeVideoIdx: 0,
  completedLessons: [],
  completedDrills: {},
  completedCriteria: {},
  notes: {},
  safetyChecks: [],
  onboardingDone: false,
  voiceEnabled: true,
  locale: 'en',
};

function loadInitialState(): SkatingState {
  const forceOnboarding =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('onboarding') === '1';

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<SkatingState>;
    const merged: SkatingState = { ...DEFAULT_STATE, ...parsed };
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
    return DEFAULT_STATE;
  }
}

export interface TimerDrillTarget {
  lessonId: number;
  drillId: string;
  title: string;
}

interface SkatingContextValue {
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
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  trainingStep: TrainingStep;
  setTrainingStep: (step: TrainingStep) => void;
  isSessionOpen: boolean;
  openSession: (step?: TrainingStep) => void;
  closeSession: () => void;

  // Voice, Gemini Live & Stage Mode
  voiceEnabled: boolean;
  isCoachSpeaking: boolean;
  toggleVoiceEnabled: () => void;
  replayPageCoach: () => void;
  stopCoachSpeaking: () => void;
  learnStageMode: LearnStageMode;
  setLearnStageMode: (mode: LearnStageMode) => void;
  apiKey: string;
  geminiStatus: GeminiLiveStatus;
  geminiError: string;
  saveAndConnectApiKey: (key: string) => Promise<boolean>;
  clearApiKey: () => void;
  reconnectGeminiLive: () => Promise<boolean>;

  // Lesson & Module actions
  activeModuleIdx: number;
  selectModule: (idx: number) => void;
  selectLesson: (id: number, enterSession?: boolean, targetStep?: TrainingStep) => void;
  selectL1Module: (idx: number) => void;
  selectL1Hotspot: (id: L1HotspotId) => void;
  toggleL1Gear: (id: string) => void;
  incL1LiftCount: () => void;
  resetL1LiftCount: () => void;
  selectLessonVideo: (idx: number) => void;
  toggleDrill: (drillId: string) => void;
  toggleCriteria: (idx: number) => void;
  toggleCompleteLesson: () => void;
  updateNote: (lessonId: number, text: string) => void;
  toggleSafety: (id: string) => void;
  checkAllSafety: () => void;
  resetSafety: () => void;
  completeOnboarding: (startLessonId: number) => void;
  reopenOnboarding: () => void;
  resetAllProgress: () => void;

  // Global 3-phase & custom action workout timer
  timerPhase: TimerPhase;
  timerLabel: string;
  timerTotalSeconds: number;
  remainingSeconds: number;
  isTimerRunning: boolean;
  isTimerVisible: boolean;
  switchTimerPhase: (phase: TimerPhase) => void;
  startTimerPhase: (phase: TimerPhase) => void;
  startCustomTimer: (label: string, seconds: number, drillTarget?: TimerDrillTarget) => void;
  abortModuleTimer: () => void;
  toggleTimerRunning: () => void;
  resetTimer: () => void;
  hideTimer: () => void;
  toggleTimerVisible: () => void;

  // L1 30s posture hold timer
  holdTimerSec: number;
  isHoldRunning: boolean;
  toggleHoldTimer: () => void;
  resetHoldTimer: () => void;

  // Toast
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const SkatingContext = createContext<SkatingContextValue | null>(null);

export function SkatingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SkatingState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<NavTab>('train');
  const [trainingStep, setTrainingStepState] = useState<TrainingStep>('prep');
  const [isSessionOpen, setIsSessionOpen] = useState<boolean>(false);
  const [moduleIdx, setModuleIdx] = useState<number>(0);
  const [learnStageMode, setLearnStageMode] = useState<LearnStageMode>('anim');
  const [apiKey, setApiKey] = useState<string>(loadStoredApiKey);
  const [geminiStatus, setGeminiStatus] = useState<GeminiLiveStatus>(geminiLive.getStatus());
  const [geminiError, setGeminiError] = useState<string>('');
  const [isCoachSpeaking, setIsCoachSpeaking] = useState<boolean>(false);
  const lastSpokenRouteRef = useRef<string>('');

  const locale: Locale = state.locale || 'en';
  const t = useMemo(() => getUiText(locale), [locale]);
  const lessons = useMemo(() => getLessons(locale), [locale]);
  const l1Modules = useMemo(() => getL1Modules(locale), [locale]);
  const safetyItems = useMemo(() => getSafetyItems(locale), [locale]);
  const l1GearChecks = useMemo(() => getL1GearChecks(locale), [locale]);
  const warmupVideos = useMemo(() => getWarmupVideos(locale), [locale]);
  const timerPhases = useMemo(() => getTimerPhases(locale), [locale]);
  const coaching = useMemo(() => getCoachingData(locale), [locale]);

  const voiceEnabled = state.voiceEnabled !== false;

  // Global workout timer
  const [timerPhase, setTimerPhase] = useState<TimerPhase>('warmup');
  const [timerLabel, setTimerLabel] = useState<string>(timerPhases.warmup.shortLabel);
  const [timerTotalSeconds, setTimerTotalSeconds] = useState<number>(timerPhases.warmup.seconds);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(timerPhases.warmup.seconds);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [isTimerVisible, setIsTimerVisible] = useState<boolean>(false);
  const activeTimerTargetRef = useRef<TimerDrillTarget | null>(null);

  // L1 30s hold timer
  const [holdTimerSec, setHoldTimerSec] = useState<number>(30);
  const [isHoldRunning, setIsHoldRunning] = useState<boolean>(false);

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN';
  }, [locale]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    if (!isTimerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          setIsTimerRunning(false);
          playChime();
          triggerHaptic(40);
          const target = activeTimerTargetRef.current;
          if (target) {
            activeTimerTargetRef.current = null;
            setState((s) => {
              const list = s.completedDrills[target.lessonId] || [];
              if (list.includes(target.drillId)) return s;
              return {
                ...s,
                completedDrills: {
                  ...s.completedDrills,
                  [target.lessonId]: [...list, target.drillId],
                },
              };
            });
            showToast(
              locale === 'en'
                ? `🎉 Done! "${target.title}" checked in!`
                : `🎉 计时完成！「${target.title}」已自动打卡！`
            );
            if (voiceEnabled) {
              coachSpeak(
                locale === 'en'
                  ? `Awesome! ${target.title} complete and checked in! Parent, give a big high five!`
                  : `太棒了！${target.title}计时完成，已自动打卡！家长快给宝贝鼓个掌！`,
                { locale }
              );
            }
          } else {
            showToast(locale === 'en' ? '⏰ Timer finished!' : '⏰ 本阶段计时结束！');
            if (voiceEnabled) {
              coachSpeak(
                locale === 'en' ? 'Timer complete! Great job!' : '本阶段计时结束，辛苦啦！',
                { locale }
              );
            }
          }
          return 0;
        }

        // Voice timeline cues during active countdown
        if (voiceEnabled) {
          if (timerPhase === 'warmup' && coaching.WARMUP_TIMELINE_VOICE[next]) {
            coachSpeak(coaching.WARMUP_TIMELINE_VOICE[next], { interrupt: false, locale });
          } else if (timerPhase === 'cooldown' && coaching.COOLDOWN_TIMELINE_VOICE[next]) {
            coachSpeak(coaching.COOLDOWN_TIMELINE_VOICE[next], { interrupt: false, locale });
          } else if (activeTimerTargetRef.current) {
            const target = activeTimerTargetRef.current;
            const elapsed = timerTotalSeconds - next;
            if (next === 10) {
              coachSpeak(
                locale === 'en'
                  ? 'Final 10 seconds! Stay low and strong!'
                  : '最后 10 秒！保持低重心，马上完成！',
                { interrupt: false, locale }
              );
            } else if (elapsed > 0 && elapsed % 35 === 0 && next > 15) {
              const script =
                target.lessonId === 1
                  ? coaching.L1_MODULE_COACHING[l1Modules[state.l1ActiveModuleIdx]?.id || 'm1']
                  : coaching.LESSON_COACHING[target.lessonId];
              const mids = script?.voiceMid;
              if (mids && mids.length > 0) {
                const idx = Math.floor(elapsed / 35 - 1) % mids.length;
                coachSpeak(mids[idx], { interrupt: false, locale });
              }
            }
          }
        }

        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    isTimerRunning,
    showToast,
    voiceEnabled,
    timerPhase,
    timerTotalSeconds,
    state.l1ActiveModuleIdx,
    locale,
    coaching,
    l1Modules,
  ]);

  useEffect(() => {
    if (!isHoldRunning) return;
    const id = window.setInterval(() => {
      setHoldTimerSec((prev) => {
        if (prev <= 1) {
          setIsHoldRunning(false);
          playChime();
          triggerHaptic(35);
          showToast(
            locale === 'en'
              ? '🎉 30s Golden Stance complete!'
              : '🎉 30 秒黄金站姿坚持完成！'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isHoldRunning, showToast, locale]);

  // Subscribe to Gemini Live connection state & coach speaking state
  useEffect(() => {
    const unsubStatus = geminiLive.subscribe((st, err) => {
      setGeminiStatus(st);
      setGeminiError(err || '');
    });
    const unsubSpeak = subscribeCoachSpeaking((sp) => {
      setIsCoachSpeaking(sp);
    });
    if (apiKey && voiceEnabled && geminiLive.getStatus() === 'disconnected') {
      geminiLive.connect(apiKey, locale);
    }
    return () => {
      unsubStatus();
      unsubSpeak();
    };
  }, [apiKey, voiceEnabled, locale]);

  const currentLesson = useMemo(
    () => lessons.find((l) => l.id === state.currentLessonId) || lessons[0],
    [lessons, state.currentLessonId]
  );

  const activeModuleIdx = currentLesson.id === 1 ? state.l1ActiveModuleIdx : moduleIdx;

  const setLocale = useCallback(
    (nextLocale: Locale) => {
      triggerHaptic(8);
      stopCoachVoice();
      lastSpokenRouteRef.current = '';
      setState((prev) => ({ ...prev, locale: nextLocale }));
      setTimerLabel(getTimerPhases(nextLocale)[timerPhase].shortLabel);
      if (apiKey && geminiLive.isConnected()) {
        geminiLive.connect(apiKey, nextLocale);
      }
    },
    [apiKey, timerPhase]
  );

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'en' ? 'zh' : 'en');
  }, [locale, setLocale]);

  const getFullPageSegments = useCallback(
    () =>
      buildPageCoachSegments({
        locale,
        isSessionOpen,
        activeTab,
        trainingStep,
        currentLesson,
        activeModuleIdx,
        completedLessons: state.completedLessons,
        completedDrills: state.completedDrills,
        safetyChecks: state.safetyChecks,
        l1GearChecks: state.l1GearChecks,
        geminiConnected: geminiStatus === 'connected',
      }),
    [
      locale,
      isSessionOpen,
      activeTab,
      trainingStep,
      currentLesson,
      activeModuleIdx,
      state.completedLessons,
      state.completedDrills,
      state.safetyChecks,
      state.l1GearChecks,
      geminiStatus,
    ]
  );

  const replayPageCoach = useCallback(() => {
    triggerHaptic(10);
    if (!voiceEnabled) {
      setState((prev) => ({ ...prev, voiceEnabled: true }));
    }
    coachSpeakSegments(getFullPageSegments(), { locale });
  }, [getFullPageSegments, locale, voiceEnabled]);

  const stopCoachSpeaking = useCallback(() => {
    triggerHaptic(8);
    stopCoachVoice();
  }, []);

  // Proactive Coach Speech: stream page segments in background pipeline on route/locale change
  useEffect(() => {
    if (!state.onboardingDone || !voiceEnabled) return;

    const routeKey = isSessionOpen
      ? `${locale}:session:${trainingStep}:L${currentLesson.id}:M${
          trainingStep === 'learn' ? activeModuleIdx : 0
        }`
      : `${locale}:tab:${activeTab}:L${currentLesson.id}`;

    if (lastSpokenRouteRef.current === routeKey) return;
    lastSpokenRouteRef.current = routeKey;

    const timerId = window.setTimeout(() => {
      coachSpeakSegments(getFullPageSegments(), { locale });
    }, 260);

    return () => window.clearTimeout(timerId);
  }, [
    locale,
    state.onboardingDone,
    voiceEnabled,
    isSessionOpen,
    trainingStep,
    activeTab,
    currentLesson,
    activeModuleIdx,
    getFullPageSegments,
  ]);

  const abortModuleTimer = useCallback(() => {
    if (activeTimerTargetRef.current) {
      activeTimerTargetRef.current = null;
      setIsTimerRunning(false);
      setIsTimerVisible(false);
    }
  }, []);

  const setTrainingStep = useCallback(
    (step: TrainingStep) => {
      if (step !== 'learn') {
        abortModuleTimer();
      }
      setTrainingStepState(step);
    },
    [abortModuleTimer]
  );

  const openSession = useCallback(
    (step?: TrainingStep) => {
      triggerHaptic(12);
      if (step) setTrainingStep(step);
      setIsSessionOpen(true);
      window.scrollTo({ top: 0 });
    },
    [setTrainingStep]
  );

  const closeSession = useCallback(() => {
    triggerHaptic(8);
    abortModuleTimer();
    setIsSessionOpen(false);
  }, [abortModuleTimer]);

  const selectModule = useCallback(
    (idx: number) => {
      triggerHaptic(8);
      abortModuleTimer();
      if (currentLesson.id === 1) {
        setState((prev) => ({ ...prev, l1ActiveModuleIdx: idx }));
      } else {
        setModuleIdx(idx);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [abortModuleTimer, currentLesson.id]
  );

  const selectLesson = useCallback(
    (id: number, enterSession = true, targetStep: TrainingStep = 'prep') => {
      triggerHaptic(10);
      abortModuleTimer();
      setModuleIdx(0);
      setState((prev) => ({
        ...prev,
        currentLessonId: id,
        activeVideoIdx: 0,
      }));
      setTrainingStepState(targetStep);
      setActiveTab('train');
      if (enterSession) {
        setIsSessionOpen(true);
      }
      window.scrollTo({ top: 0 });
    },
    [abortModuleTimer]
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
        if (lesson && nextList.length === lesson.passCriteria.length && list.length < nextList.length) {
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
        playChime();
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
    setState((prev) => ({
      ...prev,
      safetyChecks: prev.safetyChecks.includes(id)
        ? prev.safetyChecks.filter((x) => x !== id)
        : [...prev.safetyChecks, id],
    }));
  }, []);

  const checkAllSafety = useCallback(() => {
    triggerHaptic(18);
    setState((prev) => ({
      ...prev,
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
    setState((prev) => ({ ...prev, safetyChecks: [] }));
  }, []);

  const completeOnboarding = useCallback((startLessonId: number) => {
    triggerHaptic(18);
    setState((prev) => ({
      ...prev,
      currentLessonId: startLessonId,
      activeVideoIdx: 0,
      onboardingDone: true,
    }));
    setTrainingStepState('prep');
    setActiveTab('train');
    setIsSessionOpen(false);
  }, []);

  const reopenOnboarding = useCallback(() => {
    setIsSessionOpen(false);
    setState((prev) => ({ ...prev, onboardingDone: false }));
  }, []);

  const resetAllProgress = useCallback(() => {
    triggerHaptic(30);
    activeTimerTargetRef.current = null;
    setIsTimerRunning(false);
    setIsTimerVisible(false);
    setIsHoldRunning(false);
    setIsSessionOpen(false);
    setState((prev) => ({ ...DEFAULT_STATE, onboardingDone: true, locale: prev.locale }));
    setTrainingStepState('prep');
    showToast(locale === 'en' ? 'All progress reset' : '已重置全部训练进度');
  }, [locale, showToast]);

  const switchTimerPhase = useCallback(
    (phase: TimerPhase) => {
      triggerHaptic(10);
      activeTimerTargetRef.current = null;
      setIsTimerRunning(false);
      setTimerPhase(phase);
      setTimerLabel(timerPhases[phase].shortLabel);
      setTimerTotalSeconds(timerPhases[phase].seconds);
      setRemainingSeconds(timerPhases[phase].seconds);
    },
    [timerPhases]
  );

  const startTimerPhase = useCallback(
    (phase: TimerPhase) => {
      triggerHaptic(14);
      activeTimerTargetRef.current = null;
      setIsTimerVisible(true);
      const targetLabel = timerPhases[phase].shortLabel;
      if (voiceEnabled) {
        if (phase === 'warmup') coachSpeak(coaching.PREP_COACHING.voiceStart, { locale });
        else if (phase === 'cooldown')
          coachSpeak(coaching.COOLDOWN_COACHING.voiceStart, { locale });
      }
      if (timerPhase === phase && timerLabel === targetLabel && remainingSeconds > 0) {
        setIsTimerRunning(true);
        return;
      }
      setTimerPhase(phase);
      setTimerLabel(targetLabel);
      setTimerTotalSeconds(timerPhases[phase].seconds);
      setRemainingSeconds(timerPhases[phase].seconds);
      setIsTimerRunning(true);
    },
    [timerPhases, timerPhase, timerLabel, remainingSeconds, voiceEnabled, coaching, locale]
  );

  const startCustomTimer = useCallback(
    (label: string, seconds: number, drillTarget?: TimerDrillTarget) => {
      triggerHaptic(14);
      activeTimerTargetRef.current = drillTarget || null;
      setIsTimerVisible(true);
      if (voiceEnabled && drillTarget) {
        const script =
          drillTarget.lessonId === 1
            ? coaching.L1_MODULE_COACHING[l1Modules[state.l1ActiveModuleIdx]?.id || 'm1']
            : coaching.LESSON_COACHING[drillTarget.lessonId];
        if (script?.voiceStart) {
          coachSpeak(script.voiceStart, { locale });
        }
      }
      if (timerLabel === label && timerTotalSeconds === seconds && remainingSeconds > 0) {
        setIsTimerRunning(true);
        return;
      }
      setTimerPhase('core');
      setTimerLabel(label);
      setTimerTotalSeconds(seconds);
      setRemainingSeconds(seconds);
      setIsTimerRunning(true);
    },
    [
      timerLabel,
      timerTotalSeconds,
      remainingSeconds,
      voiceEnabled,
      coaching,
      l1Modules,
      state.l1ActiveModuleIdx,
      locale,
    ]
  );

  const toggleTimerRunning = useCallback(() => {
    triggerHaptic(15);
    setIsTimerVisible(true);
    setIsTimerRunning((prev) => {
      if (!prev && remainingSeconds <= 0) {
        setRemainingSeconds(timerTotalSeconds);
      }
      return !prev;
    });
  }, [remainingSeconds, timerTotalSeconds]);

  const resetTimer = useCallback(() => {
    triggerHaptic(10);
    setIsTimerRunning(false);
    setRemainingSeconds(timerTotalSeconds);
  }, [timerTotalSeconds]);

  const toggleVoiceEnabled = useCallback(() => {
    triggerHaptic(8);
    setState((prev) => {
      const next = prev.voiceEnabled === false;
      if (!next) stopCoachVoice();
      else coachSpeak(locale === 'en' ? 'Voice coach enabled' : '语音教练已开启', { locale });
      return { ...prev, voiceEnabled: next };
    });
  }, [locale]);

  const saveAndConnectApiKey = useCallback(
    async (key: string): Promise<boolean> => {
      const trimmed = key.trim();
      saveStoredApiKey(trimmed);
      setApiKey(trimmed);
      if (!trimmed) {
        geminiLive.disconnect();
        return false;
      }
      const ok = await geminiLive.connect(trimmed, locale);
      if (ok) {
        showToast(
          locale === 'en'
            ? '✅ Gemini Live Coach Connected!'
            : '✅ Gemini Live 语音私教已连接！'
        );
      }
      return ok;
    },
    [locale, showToast]
  );

  const clearApiKey = useCallback(() => {
    saveStoredApiKey('');
    setApiKey('');
    geminiLive.disconnect();
    showToast(
      locale === 'en'
        ? 'API Key cleared. Switched to offline TTS.'
        : '已清除 AI Studio Token，已切换为离线语音'
    );
  }, [locale, showToast]);

  const reconnectGeminiLive = useCallback(async (): Promise<boolean> => {
    if (!apiKey.trim()) return false;
    return geminiLive.connect(apiKey, locale);
  }, [apiKey, locale]);

  const hideTimer = useCallback(() => {
    triggerHaptic(8);
    activeTimerTargetRef.current = null;
    stopCoachVoice();
    setIsTimerRunning(false);
    setIsTimerVisible(false);
  }, []);

  const toggleTimerVisible = useCallback(() => {
    triggerHaptic(8);
    setIsTimerVisible((prev) => !prev);
  }, []);

  const toggleHoldTimer = useCallback(() => {
    triggerHaptic(12);
    setIsHoldRunning((prev) => {
      if (!prev && holdTimerSec <= 0) setHoldTimerSec(30);
      return !prev;
    });
  }, [holdTimerSec]);

  const resetHoldTimer = useCallback(() => {
    triggerHaptic(10);
    setIsHoldRunning(false);
    setHoldTimerSec(30);
  }, []);

  const value: SkatingContextValue = {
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
    activeTab,
    setActiveTab,
    trainingStep,
    setTrainingStep,
    isSessionOpen,
    openSession,
    closeSession,
    voiceEnabled,
    isCoachSpeaking,
    toggleVoiceEnabled,
    replayPageCoach,
    stopCoachSpeaking,
    learnStageMode,
    setLearnStageMode,
    apiKey,
    geminiStatus,
    geminiError,
    saveAndConnectApiKey,
    clearApiKey,
    reconnectGeminiLive,
    activeModuleIdx,
    selectModule,
    selectLesson,
    selectL1Module,
    selectL1Hotspot,
    toggleL1Gear,
    incL1LiftCount,
    resetL1LiftCount,
    selectLessonVideo,
    toggleDrill,
    toggleCriteria,
    toggleCompleteLesson,
    updateNote,
    toggleSafety,
    checkAllSafety,
    resetSafety,
    completeOnboarding,
    reopenOnboarding,
    resetAllProgress,
    timerPhase,
    timerLabel,
    timerTotalSeconds,
    remainingSeconds,
    isTimerRunning,
    isTimerVisible,
    switchTimerPhase,
    startTimerPhase,
    startCustomTimer,
    abortModuleTimer,
    toggleTimerRunning,
    resetTimer,
    hideTimer,
    toggleTimerVisible,
    holdTimerSec,
    isHoldRunning,
    toggleHoldTimer,
    resetHoldTimer,
    toastMessage,
    showToast,
  };

  return <SkatingContext.Provider value={value}>{children}</SkatingContext.Provider>;
}

export function useSkatingStore(): SkatingContextValue {
  const ctx = useContext(SkatingContext);
  if (!ctx) {
    throw new Error('useSkatingStore must be used within SkatingProvider');
  }
  return ctx;
}
