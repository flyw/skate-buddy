import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getTimerPhases } from '../data/localizedData';
import type { TimerPhase } from '../types/skating';
import { playChime, triggerHaptic } from '../utils/audio';
import { requestWakeLock, releaseWakeLock } from '../utils/wakeLock';
import { useCoachVoiceStore } from './CoachVoiceContext';
import { useProgressStore } from './ProgressContext';

export interface TimerDrillTarget {
  lessonId: number;
  drillId: string;
  title: string;
}

export interface TimerContextValue {
  timerPhase: TimerPhase;
  timerLabel: string;
  timerTotalSeconds: number;
  remainingSeconds: number;
  isTimerRunning: boolean;
  isTimerVisible: boolean;
  activeTimerDrillId: string | null;
  switchTimerPhase: (phase: TimerPhase) => void;
  startTimerPhase: (phase: TimerPhase) => void;
  startCustomTimer: (label: string, seconds: number, drillTarget?: TimerDrillTarget) => void;
  abortModuleTimer: () => void;
  toggleTimerRunning: () => void;
  resetTimer: () => void;
  hideTimer: () => void;
  toggleTimerVisible: () => void;

  holdTimerSec: number;
  isHoldRunning: boolean;
  toggleHoldTimer: () => void;
  resetHoldTimer: () => void;
}

const TimerContext = createContext<TimerContextValue | null>(null);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const {
    state,
    locale,
    timerPhases,
    coaching,
    l1Modules,
    markDrillDone,
    showToast,
  } = useProgressStore();
  const { voiceEnabled, speakCoachLine, stopCoachSpeaking } = useCoachVoiceStore();

  const [timerPhase, setTimerPhase] = useState<TimerPhase>('warmup');
  const [timerLabel, setTimerLabel] = useState<string>(timerPhases.warmup.shortLabel);
  const [timerTotalSeconds, setTimerTotalSeconds] = useState<number>(timerPhases.warmup.seconds);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(timerPhases.warmup.seconds);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [isTimerVisible, setIsTimerVisible] = useState<boolean>(false);
  const [activeTimerDrillId, setActiveTimerDrillId] = useState<string | null>(null);

  const activeTimerTargetRef = useRef<TimerDrillTarget | null>(null);
  const endTimeRef = useRef<number>(0);
  const lastCuedSecondRef = useRef<number>(-1);

  const [holdTimerSec, setHoldTimerSec] = useState<number>(30);
  const [isHoldRunning, setIsHoldRunning] = useState<boolean>(false);
  const holdEndTimeRef = useRef<number>(0);

  // Update timer phase label when locale changes
  useEffect(() => {
    if (!activeTimerTargetRef.current) {
      setTimerLabel(getTimerPhases(locale)[timerPhase].shortLabel);
    }
  }, [locale, timerPhase]);

  // Keep screen awake during active timers
  useEffect(() => {
    if (isTimerRunning || isHoldRunning) {
      void requestWakeLock();
    } else {
      void releaseWakeLock();
    }
  }, [isTimerRunning, isHoldRunning]);

  // Timestamp-based countdown so backgrounding/screen lock never causes drift
  useEffect(() => {
    if (!isTimerRunning) return;

    endTimeRef.current = Date.now() + remainingSeconds * 1000;
    lastCuedSecondRef.current = remainingSeconds;

    const tick = () => {
      const next = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      if (next === lastCuedSecondRef.current) return;
      lastCuedSecondRef.current = next;
      setRemainingSeconds(next);

      if (next <= 0) {
        setIsTimerRunning(false);
        playChime();
        triggerHaptic(40);
        const target = activeTimerTargetRef.current;
        if (target) {
          activeTimerTargetRef.current = null;
          setActiveTimerDrillId(null);
          markDrillDone(target.lessonId, target.drillId);
          showToast(
            locale === 'en'
              ? `🎉 Done! "${target.title}" checked in!`
              : `🎉 计时完成！「${target.title}」已自动打卡！`
          );
          if (voiceEnabled) {
            speakCoachLine(
              locale === 'en'
                ? `Awesome! ${target.title} complete and checked in! Parent, give a big high five!`
                : `太棒了！${target.title}计时完成，已自动打卡！家长快给宝贝鼓个掌！`,
              true
            );
          }
        } else {
          showToast(locale === 'en' ? '⏰ Timer finished!' : '⏰ 本阶段计时结束！');
          if (voiceEnabled) {
            speakCoachLine(
              locale === 'en' ? 'Timer complete! Great job!' : '本阶段计时结束，辛苦啦！',
              true
            );
          }
        }
        return;
      }

      if (voiceEnabled) {
        if (timerPhase === 'warmup' && coaching.WARMUP_TIMELINE_VOICE[next]) {
          speakCoachLine(coaching.WARMUP_TIMELINE_VOICE[next], false);
        } else if (timerPhase === 'cooldown' && coaching.COOLDOWN_TIMELINE_VOICE[next]) {
          speakCoachLine(coaching.COOLDOWN_TIMELINE_VOICE[next], false);
        } else if (activeTimerTargetRef.current) {
          const target = activeTimerTargetRef.current;
          const elapsed = timerTotalSeconds - next;
          if (next === 10) {
            speakCoachLine(
              locale === 'en'
                ? 'Final 10 seconds! Stay low and strong!'
                : '最后 10 秒！保持低重心，马上完成！',
              false
            );
          } else if (elapsed > 0 && elapsed % 35 === 0 && next > 15) {
            const script =
              target.lessonId === 1
                ? coaching.L1_MODULE_COACHING[l1Modules[state.l1ActiveModuleIdx]?.id || 'm1']
                : coaching.LESSON_COACHING[target.lessonId];
            const mids = script?.voiceMid;
            if (mids && mids.length > 0) {
              const idx = Math.floor(elapsed / 35 - 1) % mids.length;
              speakCoachLine(mids[idx], false);
            }
          }
        }
      }
    };

    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTimerRunning]);

  // L1 30s hold timer (timestamp-based)
  useEffect(() => {
    if (!isHoldRunning) return;
    holdEndTimeRef.current = Date.now() + holdTimerSec * 1000;
    const id = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((holdEndTimeRef.current - Date.now()) / 1000));
      setHoldTimerSec(next);
      if (next <= 0) {
        setIsHoldRunning(false);
        playChime();
        triggerHaptic(35);
        showToast(
          locale === 'en'
            ? '🎉 30s Golden Stance complete!'
            : '🎉 30 秒黄金站姿坚持完成！'
        );
      }
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHoldRunning]);

  const abortModuleTimer = useCallback(() => {
    if (activeTimerTargetRef.current) {
      activeTimerTargetRef.current = null;
      setActiveTimerDrillId(null);
      setIsTimerRunning(false);
      setIsTimerVisible(false);
    }
  }, []);

  const switchTimerPhase = useCallback(
    (phase: TimerPhase) => {
      triggerHaptic(10);
      activeTimerTargetRef.current = null;
      setActiveTimerDrillId(null);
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
      setActiveTimerDrillId(null);
      setIsTimerVisible(true);
      const targetLabel = timerPhases[phase].shortLabel;
      if (voiceEnabled) {
        if (phase === 'warmup') speakCoachLine(coaching.PREP_COACHING.voiceStart, true);
        else if (phase === 'cooldown') speakCoachLine(coaching.COOLDOWN_COACHING.voiceStart, true);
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
    [timerPhases, timerPhase, timerLabel, remainingSeconds, voiceEnabled, coaching, speakCoachLine]
  );

  const startCustomTimer = useCallback(
    (label: string, seconds: number, drillTarget?: TimerDrillTarget) => {
      triggerHaptic(14);
      activeTimerTargetRef.current = drillTarget || null;
      setActiveTimerDrillId(drillTarget?.drillId || null);
      setIsTimerVisible(true);
      if (voiceEnabled && drillTarget) {
        const script =
          drillTarget.lessonId === 1
            ? coaching.L1_MODULE_COACHING[l1Modules[state.l1ActiveModuleIdx]?.id || 'm1']
            : coaching.LESSON_COACHING[drillTarget.lessonId];
        if (script?.voiceStart) {
          speakCoachLine(script.voiceStart, true);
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
      speakCoachLine,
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

  const hideTimer = useCallback(() => {
    triggerHaptic(8);
    activeTimerTargetRef.current = null;
    setActiveTimerDrillId(null);
    stopCoachSpeaking();
    setIsTimerRunning(false);
    setIsTimerVisible(false);
  }, [stopCoachSpeaking]);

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

  const value = useMemo<TimerContextValue>(
    () => ({
      timerPhase,
      timerLabel,
      timerTotalSeconds,
      remainingSeconds,
      isTimerRunning,
      isTimerVisible,
      activeTimerDrillId,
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
    }),
    [
      timerPhase,
      timerLabel,
      timerTotalSeconds,
      remainingSeconds,
      isTimerRunning,
      isTimerVisible,
      activeTimerDrillId,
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
    ]
  );

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimerStore(): TimerContextValue {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimerStore must be used within TimerProvider');
  return ctx;
}
