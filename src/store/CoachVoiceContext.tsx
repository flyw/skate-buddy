import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { CoachVerbosity } from '../types/skating';
import { triggerHaptic } from '../utils/audio';
import {
  coachSpeak,
  coachSpeakSegments,
  skipCurrentCoachSegment,
  stopCoachVoice,
  subscribeCoachSpeaking,
  subscribeCoachSubtitle,
} from '../utils/coachVoice';
import {
  geminiLive,
  loadStoredApiKey,
  saveStoredApiKey,
  type GeminiLiveStatus,
} from '../utils/geminiLive';
import { buildCoachMemoryPromptContext } from '../utils/coachMemory';
import { buildPageCoachSegments, buildStepIntroSegments } from '../utils/pageCoachScript';
import { useProgressStore } from './ProgressContext';

export interface CoachVoiceContextValue {
  voiceEnabled: boolean;
  coachVerbosity: CoachVerbosity;
  setCoachVerbosity: (v: CoachVerbosity) => void;
  cycleCoachVerbosity: () => void;
  isCoachSpeaking: boolean;
  currentSubtitle: string;
  isMicListening: boolean;
  startPushToTalk: () => Promise<boolean>;
  stopPushToTalk: () => void;
  toggleVoiceEnabled: () => void;
  replayPageCoach: () => void;
  stopCoachSpeaking: () => void;
  skipCoachSegment: () => void;
  speakCoachLine: (text: string, interrupt?: boolean) => void;
  apiKey: string;
  geminiStatus: GeminiLiveStatus;
  geminiError: string;
  saveAndConnectApiKey: (key: string) => Promise<boolean>;
  clearApiKey: () => void;
  reconnectGeminiLive: () => Promise<boolean>;
}

const CoachVoiceContext = createContext<CoachVoiceContextValue | null>(null);

export function CoachVoiceProvider({ children }: { children: React.ReactNode }) {
  const {
    state,
    locale,
    isSessionOpen,
    activeTab,
    trainingStep,
    currentLesson,
    activeModuleIdx,
    patchState,
    showToast,
  } = useProgressStore();

  const [apiKey, setApiKey] = useState<string>(loadStoredApiKey);
  const [geminiStatus, setGeminiStatus] = useState<GeminiLiveStatus>(geminiLive.getStatus());
  const [geminiError, setGeminiError] = useState<string>('');
  const [isCoachSpeaking, setIsCoachSpeaking] = useState<boolean>(false);
  const [currentSubtitle, setCurrentSubtitle] = useState<string>('');
  const [isMicListening, setIsMicListening] = useState<boolean>(false);
  const lastSpokenRouteRef = useRef<string>('');

  const coachVerbosity: CoachVerbosity =
    state.voiceEnabled === false ? 'muted' : state.coachVerbosity || 'full';
  const voiceEnabled = coachVerbosity !== 'muted';

  const memoryPromptContext = useMemo(
    () => buildCoachMemoryPromptContext(state.coachMemory, locale, state.childProfile?.name),
    [state.coachMemory, locale, state.childProfile?.name]
  );

  useEffect(() => {
    const unsubStatus = geminiLive.subscribe((st, err) => {
      setGeminiStatus(st);
      setGeminiError(err || '');
    });
    const unsubSpeak = subscribeCoachSpeaking((sp) => {
      setIsCoachSpeaking(sp);
    });
    const unsubSub = subscribeCoachSubtitle((sub) => {
      setCurrentSubtitle(sub);
    });

    if (apiKey && voiceEnabled && geminiLive.getStatus() === 'disconnected') {
      geminiLive.connect(apiKey, locale, memoryPromptContext);
    }

    return () => {
      unsubStatus();
      unsubSpeak();
      unsubSub();
    };
  }, [apiKey, voiceEnabled, locale, memoryPromptContext]);

  // Stop voice and reset route ref on locale change
  const prevLocaleRef = useRef(locale);
  useEffect(() => {
    if (prevLocaleRef.current !== locale) {
      prevLocaleRef.current = locale;
      stopCoachVoice();
      lastSpokenRouteRef.current = '';
      if (apiKey && geminiLive.isConnected()) {
        geminiLive.connect(apiKey, locale, memoryPromptContext);
      }
    }
  }, [locale, apiKey, memoryPromptContext]);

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
        childName: state.childProfile?.name,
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
      state.childProfile?.name,
      geminiStatus,
    ]
  );

  // Automatic concise intro ONLY in active training session (browsing tabs stay silent)
  useEffect(() => {
    if (!state.onboardingDone || !voiceEnabled || !isSessionOpen) return;

    const routeKey = `${locale}:session:${trainingStep}:L${currentLesson.id}:M${
      trainingStep === 'learn' ? activeModuleIdx : 0
    }`;

    if (lastSpokenRouteRef.current === routeKey) return;
    lastSpokenRouteRef.current = routeKey;

    const introSegs = buildStepIntroSegments({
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
      childName: state.childProfile?.name,
      coachMemory: state.coachMemory,
    });

    if (introSegs.length === 0) return;

    const timerId = window.setTimeout(() => {
      coachSpeakSegments(introSegs, { locale, verbosity: coachVerbosity });
    }, 260);

    return () => window.clearTimeout(timerId);
  }, [
    locale,
    state.onboardingDone,
    voiceEnabled,
    coachVerbosity,
    isSessionOpen,
    trainingStep,
    activeTab,
    currentLesson,
    activeModuleIdx,
    state.completedLessons,
    state.completedDrills,
    state.safetyChecks,
    state.l1GearChecks,
    state.childProfile?.name,
    geminiStatus,
  ]);

  const setCoachVerbosity = useCallback(
    (v: CoachVerbosity) => {
      triggerHaptic(8);
      if (v === 'muted') {
        stopCoachVoice();
      }
      patchState((prev) => ({
        ...prev,
        coachVerbosity: v,
        voiceEnabled: v !== 'muted',
      }));
    },
    [patchState]
  );

  const cycleCoachVerbosity = useCallback(() => {
    const order: CoachVerbosity[] = ['full', 'brief', 'muted'];
    const next = order[(order.indexOf(coachVerbosity) + 1) % order.length];
    setCoachVerbosity(next);
    const labelMap: Record<CoachVerbosity, string> =
      locale === 'en'
        ? { full: 'Coach: Full Guidance', brief: 'Coach: Key Cues Only', muted: 'Coach: Muted' }
        : { full: '私教：全程陪练', brief: '私教：仅关键口令', muted: '私教：已静音' };
    showToast(labelMap[next]);
  }, [coachVerbosity, locale, setCoachVerbosity, showToast]);

  const toggleVoiceEnabled = useCallback(() => {
    triggerHaptic(8);
    if (voiceEnabled) {
      setCoachVerbosity('muted');
    } else {
      setCoachVerbosity('full');
      coachSpeak(locale === 'en' ? 'Voice coach enabled' : '语音教练已开启', { locale });
    }
  }, [locale, setCoachVerbosity, voiceEnabled]);

  const replayPageCoach = useCallback(() => {
    triggerHaptic(10);
    if (!voiceEnabled) {
      patchState((prev) => ({ ...prev, voiceEnabled: true, coachVerbosity: 'full' }));
    }
    coachSpeakSegments(getFullPageSegments(), { locale, verbosity: 'full' });
  }, [getFullPageSegments, locale, patchState, voiceEnabled]);

  const stopCoachSpeaking = useCallback(() => {
    triggerHaptic(8);
    stopCoachVoice();
  }, []);

  const skipCoachSegment = useCallback(() => {
    triggerHaptic(8);
    skipCurrentCoachSegment();
  }, []);

  const speakCoachLine = useCallback(
    (text: string, interrupt = false) => {
      if (!voiceEnabled) return;
      coachSpeak(text, { interrupt, locale, verbosity: coachVerbosity });
    },
    [coachVerbosity, locale, voiceEnabled]
  );

  const startPushToTalk = useCallback(async (): Promise<boolean> => {
    if (!geminiLive.isConnected()) {
      showToast(
        locale === 'en'
          ? 'Bind AI Studio Key in Profile to ask by voice'
          : '在「我的」绑定 AI Studio Key 即可语音提问'
      );
      return false;
    }
    triggerHaptic(12);
    const ok = await geminiLive.startMicInput();
    setIsMicListening(ok);
    if (!ok) {
      showToast(locale === 'en' ? 'Microphone unavailable' : '无法开启麦克风权限');
    }
    return ok;
  }, [locale, showToast]);

  const stopPushToTalk = useCallback(() => {
    if (!isMicListening) return;
    triggerHaptic(8);
    geminiLive.stopMicInput(true);
    setIsMicListening(false);
  }, [isMicListening]);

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

  const value = useMemo<CoachVoiceContextValue>(
    () => ({
      voiceEnabled,
      coachVerbosity,
      setCoachVerbosity,
      cycleCoachVerbosity,
      isCoachSpeaking,
      currentSubtitle,
      isMicListening,
      startPushToTalk,
      stopPushToTalk,
      toggleVoiceEnabled,
      replayPageCoach,
      stopCoachSpeaking,
      skipCoachSegment,
      speakCoachLine,
      apiKey,
      geminiStatus,
      geminiError,
      saveAndConnectApiKey,
      clearApiKey,
      reconnectGeminiLive,
    }),
    [
      voiceEnabled,
      coachVerbosity,
      setCoachVerbosity,
      cycleCoachVerbosity,
      isCoachSpeaking,
      currentSubtitle,
      isMicListening,
      startPushToTalk,
      stopPushToTalk,
      toggleVoiceEnabled,
      replayPageCoach,
      stopCoachSpeaking,
      skipCoachSegment,
      speakCoachLine,
      apiKey,
      geminiStatus,
      geminiError,
      saveAndConnectApiKey,
      clearApiKey,
      reconnectGeminiLive,
    ]
  );

  return <CoachVoiceContext.Provider value={value}>{children}</CoachVoiceContext.Provider>;
}

export function useCoachVoiceStore(): CoachVoiceContextValue {
  const ctx = useContext(CoachVoiceContext);
  if (!ctx) throw new Error('useCoachVoiceStore must be used within CoachVoiceProvider');
  return ctx;
}
