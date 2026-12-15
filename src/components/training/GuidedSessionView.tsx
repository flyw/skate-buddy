import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  FastForward,
  Headphones,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCoachVoiceStore } from '../../store/CoachVoiceContext';
import { useProgressStore } from '../../store/ProgressContext';
import { useTimerStore } from '../../store/TimerContext';
import type { TimerPhase, TrainingStep } from '../../types/skating';
import { triggerHaptic } from '../../utils/audio';
import { BottomSheet } from '../ui/BottomSheet';
import { StepCooldown } from './StepCooldown';
import { StepGame } from './StepGame';
import { StepLearn } from './StepLearn';
import { StepPrep } from './StepPrep';
import { StepReview } from './StepReview';

export function GuidedSessionView() {
  const {
    state,
    locale,
    t,
    lessons,
    lessonModules,
    activeModule,
    safetyItems,
    timerPhases,
    currentLesson,
    trainingStep,
    setTrainingStep,
    activeModuleIdx,
    selectModule,
    markDrillDone,
    closeSession,
    toggleCompleteLesson,
    selectLesson,
    celebrationBadge,
    dismissCelebration,
  } = useProgressStore();
  const {
    voiceEnabled,
    coachVerbosity,
    cycleCoachVerbosity,
    isCoachSpeaking,
    currentSubtitle,
    isMicListening,
    startPushToTalk,
    stopPushToTalk,
    geminiStatus,
    replayPageCoach,
    stopCoachSpeaking,
    skipCoachSegment,
  } = useCoachVoiceStore();
  const {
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
  } = useTimerStore();

  const [safetyWarnOpen, setSafetyWarnOpen] = useState(false);
  const [criteriaWarnOpen, setCriteriaWarnOpen] = useState(false);
  const [kidTimerOpen, setKidTimerOpen] = useState(false);
  const [coachSheetOpen, setCoachSheetOpen] = useState(false);
  const scrollRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [trainingStep, activeModuleIdx]);

  const steps: { id: TrainingStep; label: string }[] = [
    { id: 'prep', label: t.session.steps.prep },
    { id: 'learn', label: t.session.steps.learn },
    { id: 'game', label: t.session.steps.game },
    { id: 'cooldown', label: t.session.steps.cooldown },
    { id: 'review', label: t.session.steps.review },
  ];

  const currentIdx = steps.findIndex((s) => s.id === trainingStep);
  const isLessonDone = state.completedLessons.includes(currentLesson.id);
  const doneCriteria = state.completedCriteria[currentLesson.id] || [];
  const hasNextLesson = currentLesson.id < lessons.length;

  const totalModules = lessonModules.length;
  const hasNextModule = trainingStep === 'learn' && activeModuleIdx < totalModules - 1;
  const doneDrills = state.completedDrills[currentLesson.id] || [];
  const isCurrentModuleDone = activeModule ? doneDrills.includes(activeModule.id) : false;

  const totalSec = Math.max(1, timerTotalSeconds);
  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secs = String(remainingSeconds % 60).padStart(2, '0');
  const timerPct = Math.min(100, Math.round(((totalSec - remainingSeconds) / totalSec) * 100));

  const recommendedMinutes =
    trainingStep === 'prep'
      ? 5
      : trainingStep === 'cooldown'
        ? 5
        : trainingStep === 'game'
          ? currentLesson.gameDrill?.durationMin || 3
          : trainingStep === 'learn' && activeModule
            ? activeModule.durationMin
            : null;

  const startRecommendedTimer = () => {
    triggerHaptic(10);
    if (trainingStep === 'prep') {
      startTimerPhase('warmup');
      return;
    }
    if (trainingStep === 'cooldown') {
      startTimerPhase('cooldown');
      return;
    }
    if (trainingStep === 'game' && currentLesson.gameDrill) {
      startCustomTimer(
        currentLesson.gameDrill.title,
        (currentLesson.gameDrill.durationMin || 3) * 60
      );
      return;
    }
    if (trainingStep === 'learn' && activeModule) {
      startCustomTimer(activeModule.shortTitle, activeModule.durationMin * 60, {
        lessonId: currentLesson.id,
        drillId: activeModule.id,
        title: activeModule.shortTitle,
      });
    }
  };

  const goStep = (idx: number, bypassSafetyWarn = false) => {
    if (idx < 0 || idx >= steps.length) return;
    if (
      !bypassSafetyWarn &&
      trainingStep === 'prep' &&
      steps[idx].id === 'learn' &&
      state.safetyChecks.length < safetyItems.length
    ) {
      setSafetyWarnOpen(true);
      return;
    }
    triggerHaptic(10);
    if (steps[idx].id !== 'learn') {
      abortModuleTimer();
    }
    setTrainingStep(steps[idx].id);
  };

  const handleLearnPrimaryAction = () => {
    if (!isCurrentModuleDone && activeModule) {
      markDrillDone(currentLesson.id, activeModule.id);
    }
    if (hasNextModule) {
      abortModuleTimer();
      selectModule(activeModuleIdx + 1);
    } else {
      goStep(currentIdx + 1);
    }
  };

  const isLive = geminiStatus === 'connected';
  const verbosityLabel =
    locale === 'en'
      ? coachVerbosity === 'full'
        ? 'Full'
        : coachVerbosity === 'brief'
          ? 'Brief'
          : 'Muted'
      : coachVerbosity === 'full'
        ? '全量'
        : coachVerbosity === 'brief'
          ? '精简'
          : '静音';

  return (
    <div className="h-full bg-[#F2F2F7] flex flex-col overflow-hidden">
      {/* Docked Native Top App Bar */}
      <header className="shrink-0 z-30 bg-white border-b border-black/[0.07] pt-[calc(0.75rem+env(safe-area-inset-top,0px))]">
        <div className="px-3.5 pb-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                abortModuleTimer();
                closeSession();
              }}
              className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition shrink-0"
              aria-label={t.session.exit}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center min-w-0 flex-1">
              <div className="text-[11px] font-bold text-indigo-600 truncate">
                {locale === 'en' ? `L${currentLesson.id}` : `第 ${currentLesson.id} 课`} ·{' '}
                {steps[currentIdx]?.label}
                {trainingStep === 'learn' && totalModules > 0
                  ? ` (${activeModuleIdx + 1}/${totalModules})`
                  : ''}
              </div>
              <div className="text-xs font-extrabold text-slate-900 truncate">
                {currentLesson.title.replace(/^(第 \d+ 课：|Lesson \d+: )/, '')}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Compact Timer Pill */}
              {isTimerVisible ? (
                <button
                  type="button"
                  onClick={() => setKidTimerOpen(true)}
                  className="h-8 px-2.5 rounded-full bg-slate-900 text-white text-[11px] font-extrabold tabular-nums inline-flex items-center gap-1.5 active:scale-95 transition"
                  aria-label={t.session.timerLabel}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isTimerRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                    }`}
                  />
                  <span>
                    {mins}:{secs}
                  </span>
                </button>
              ) : (
                recommendedMinutes !== null && (
                  <button
                    type="button"
                    onClick={startRecommendedTimer}
                    className="h-8 px-2.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition"
                    aria-label={t.session.timerLabel}
                  >
                    <Timer className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{recommendedMinutes}m</span>
                  </button>
                )
              )}

              {/* Unified Coach Voice Pill */}
              <button
                type="button"
                onClick={() => setCoachSheetOpen(true)}
                className={`h-8 px-2.5 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95 transition ${
                  !voiceEnabled
                    ? 'bg-slate-100 text-slate-400'
                    : isCoachSpeaking
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-indigo-50 text-indigo-700'
                }`}
                aria-label={voiceEnabled ? t.session.voiceOn : t.session.voiceOff}
              >
                {!voiceEnabled ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : isLive ? (
                  <Headphones className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>
                  {!voiceEnabled
                    ? t.coachOrb.muted
                    : isLive
                      ? t.coachOrb.live
                      : t.session.coachMenu}
                </span>
              </button>
            </div>
          </div>

          {/* 5-Step Segmented Progress Bar */}
          <div className="grid grid-cols-5 gap-1.5">
            {steps.map((s, idx) => {
              const active = idx === currentIdx;
              const passed = idx < currentIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goStep(idx)}
                  className="py-0.5 flex flex-col items-center gap-1"
                >
                  <div
                    className={`w-full h-1.5 rounded-full transition-all duration-300 ${
                      active ? 'bg-indigo-600' : passed ? 'bg-indigo-300' : 'bg-slate-200'
                    }`}
                  />
                  <span
                    className={`text-[11px] font-bold transition ${
                      active ? 'text-indigo-600' : 'text-slate-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Docked 1-Line Live Subtitle Strip (never covers bottom controls) */}
        {isCoachSpeaking && currentSubtitle && (
          <div className="bg-slate-900 text-white px-3.5 py-2 flex items-center justify-between gap-2 border-t border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex items-end gap-0.5 h-3 shrink-0">
                <span className="w-0.5 h-2 bg-cyan-300 rounded-full animate-pulse" />
                <span className="w-0.5 h-3 bg-cyan-400 rounded-full animate-pulse" />
                <span className="w-0.5 h-1.5 bg-cyan-300 rounded-full animate-pulse" />
              </span>
              <span className="text-xs text-slate-100 truncate">{currentSubtitle}</span>
            </div>
            <button
              type="button"
              onClick={skipCoachSegment}
              className="shrink-0 px-2 py-0.5 rounded-md bg-white/15 text-[11px] font-bold text-cyan-300 inline-flex items-center gap-1 active:scale-95"
            >
              <FastForward className="w-3 h-3" />
              <span>{locale === 'en' ? 'Skip' : '跳过'}</span>
            </button>
          </div>
        )}
      </header>

      {/* Scrollable Step Body (StepLearn owns its own pinned stage + lower scroll area) */}
      <main
        ref={scrollRef}
        className={
          trainingStep === 'learn'
            ? 'flex-1 min-h-0 flex flex-col overflow-hidden px-3.5 pt-2 pb-2'
            : 'flex-1 min-h-0 overflow-y-auto app-scroll-area px-4 pt-3.5 pb-6'
        }
      >
        {trainingStep === 'prep' && <StepPrep />}
        {trainingStep === 'learn' && <StepLearn />}
        {trainingStep === 'game' && <StepGame />}
        {trainingStep === 'cooldown' && <StepCooldown />}
        {trainingStep === 'review' && <StepReview />}
      </main>

      {/* Docked Native Bottom Action Bar */}
      <footer className="shrink-0 z-30 bg-white border-t border-black/[0.08] px-4 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        <div className="flex items-center gap-2">
          {(currentIdx > 0 || (trainingStep === 'learn' && activeModuleIdx > 0)) && (
            <button
              type="button"
              onClick={() => {
                if (trainingStep === 'learn' && activeModuleIdx > 0) {
                  abortModuleTimer();
                  selectModule(activeModuleIdx - 1);
                } else {
                  goStep(currentIdx - 1);
                }
              }}
              className="h-12 px-4 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                {trainingStep === 'learn' && activeModuleIdx > 0
                  ? t.session.prevModule
                  : t.session.prevStep}
              </span>
            </button>
          )}

          {currentIdx < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                if (trainingStep === 'learn') {
                  handleLearnPrimaryAction();
                } else {
                  goStep(currentIdx + 1);
                }
              }}
              className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white font-extrabold text-sm shadow-md shadow-indigo-500/20 flex items-center justify-center gap-1.5 active:scale-[0.97] transition px-3"
            >
              <span className="truncate">
                {currentIdx === 0 && t.session.nextToLearn}
                {currentIdx === 1 &&
                  (hasNextModule
                    ? `${isCurrentModuleDone ? t.session.nextModule : t.session.completeAndNext} (${activeModuleIdx + 1}/${totalModules})`
                    : isCurrentModuleDone
                      ? t.session.nextToGame
                      : t.session.completeAndGame)}
                {currentIdx === 2 && t.session.gameToCooldown}
                {currentIdx === 3 && t.session.nextToReview}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          ) : (
            <div className="flex-1 flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (
                    !isLessonDone &&
                    currentLesson.passCriteria.length > 0 &&
                    doneCriteria.length < currentLesson.passCriteria.length
                  ) {
                    setCriteriaWarnOpen(true);
                    return;
                  }
                  toggleCompleteLesson();
                }}
                className={`flex-1 h-12 rounded-2xl text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-1.5 active:scale-[0.97] transition truncate px-3 ${
                  isLessonDone
                    ? 'bg-emerald-600 shadow-emerald-500/20'
                    : 'bg-gradient-to-r from-indigo-600 to-cyan-500 shadow-indigo-500/20'
                }`}
              >
                <Check className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                <span className="truncate">
                  {isLessonDone ? t.session.markedPassed : t.session.markPassed}
                </span>
              </button>
              {hasNextLesson && (
                <button
                  type="button"
                  onClick={() => selectLesson(currentLesson.id + 1, true, 'prep')}
                  className="h-12 px-3.5 rounded-2xl bg-slate-900 text-white font-bold text-xs flex items-center gap-1 active:scale-95 transition shrink-0"
                >
                  <span>{t.session.nextLesson}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </footer>

      {/* Soft Safety Reminder Sheet */}
      <BottomSheet
        open={safetyWarnOpen}
        onClose={() => setSafetyWarnOpen(false)}
        title={locale === 'en' ? 'Safety Gear Reminder' : '上鞋前安全提醒'}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-50 text-amber-900 text-xs leading-relaxed">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {locale === 'en'
                ? `${safetyItems.length - state.safetyChecks.length} safety checks are still unchecked. Please make sure helmet, wrist guards, and knee pads are snug!`
                : `还有 ${safetyItems.length - state.safetyChecks.length} 项安全护具未勾选，请确认头盔、护腕、护膝都已系紧再开始滑行！`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSafetyWarnOpen(false)}
              className="flex-1 h-11 rounded-2xl bg-slate-100 text-slate-800 text-xs font-bold"
            >
              {locale === 'en' ? 'Go Back & Check' : '返回核对护具'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSafetyWarnOpen(false);
                goStep(1, true);
              }}
              className="flex-1 h-11 rounded-2xl bg-indigo-600 text-white text-xs font-extrabold"
            >
              {locale === 'en' ? 'Already Ready, Continue' : '已穿戴好，继续'}
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Soft Pass-Criteria Confirmation Sheet */}
      <BottomSheet
        open={criteriaWarnOpen}
        onClose={() => setCriteriaWarnOpen(false)}
        title={locale === 'en' ? 'Pass Criteria Reminder' : '通关自测提醒'}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-50 text-amber-900 text-xs leading-relaxed">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {locale === 'en'
                ? `${currentLesson.passCriteria.length - doneCriteria.length} pass criteria are still unchecked. Practicing until steady makes the next stage much safer!`
                : `还有 ${currentLesson.passCriteria.length - doneCriteria.length} 项通关自测尚未勾选，建议练稳再过关，后续进阶更安全！`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCriteriaWarnOpen(false)}
              className="flex-1 h-11 rounded-2xl bg-slate-100 text-slate-800 text-xs font-bold"
            >
              {locale === 'en' ? 'Go Back & Check' : '返回核对自测'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCriteriaWarnOpen(false);
                toggleCompleteLesson();
              }}
              className="flex-1 h-11 rounded-2xl bg-indigo-600 text-white text-xs font-extrabold"
            >
              {locale === 'en' ? 'Mark Passed Anyway' : '确认标记通关'}
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Unified Coach Voice Control Sheet */}
      <BottomSheet
        open={coachSheetOpen}
        onClose={() => setCoachSheetOpen(false)}
        title={locale === 'en' ? 'Voice Coach Controls' : 'AI 语音私教控制'}
        subtitle={
          isLive
            ? locale === 'en'
              ? 'Gemini Live connected'
              : 'Gemini Live 私教已连接'
            : locale === 'en'
              ? 'Local offline voice'
              : '本地离线语音播报'
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={cycleCoachVerbosity}
              className="h-11 px-3 rounded-2xl bg-slate-100 text-slate-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              {coachVerbosity === 'muted' ? (
                <VolumeX className="w-4 h-4 text-slate-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-indigo-600" />
              )}
              <span>
                {locale === 'en' ? `Verbosity: ${verbosityLabel}` : `私教话量：${verbosityLabel}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (isCoachSpeaking) {
                  stopCoachSpeaking();
                } else {
                  replayPageCoach();
                }
                setCoachSheetOpen(false);
              }}
              className="h-11 px-3 rounded-2xl bg-indigo-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                {isCoachSpeaking
                  ? locale === 'en'
                    ? 'Stop Speaking'
                    : '停止播报'
                  : locale === 'en'
                    ? 'Replay Guidance'
                    : '重听本页讲解'}
              </span>
            </button>
          </div>

          {isLive && (
            <button
              type="button"
              onPointerDown={() => {
                void startPushToTalk();
              }}
              onPointerUp={stopPushToTalk}
              onPointerCancel={stopPushToTalk}
              onPointerLeave={stopPushToTalk}
              className={`w-full h-12 rounded-2xl text-xs font-extrabold inline-flex items-center justify-center gap-2 transition active:scale-95 ${
                isMicListening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-slate-900 text-cyan-300'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>
                {isMicListening
                  ? locale === 'en'
                    ? 'Listening... Release to send'
                    : '正在听... 松开提问'
                  : locale === 'en'
                    ? 'Hold to Ask Gemini Live Coach'
                    : '按住向 Gemini Live 私教提问'}
              </span>
            </button>
          )}
        </div>
      </BottomSheet>

      {/* Kid-friendly Big-Number Timer & Phase Control Sheet */}
      <BottomSheet
        open={kidTimerOpen}
        onClose={() => setKidTimerOpen(false)}
        title={locale === 'en' ? 'Kid Challenge Timer' : '宝贝大字挑战计时'}
        subtitle={timerLabel}
      >
        <div className="py-3 text-center space-y-5">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100">
            {(['warmup', 'core', 'cooldown'] as TimerPhase[]).map((p) => {
              const active = p === timerPhase;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => switchTimerPhase(p)}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold transition ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {timerPhases[p].label}
                </button>
              );
            })}
          </div>

          <div className="text-6xl font-black tracking-tight tabular-nums text-indigo-600">
            {mins}:{secs}
          </div>
          <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${timerPct}%` }}
            />
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={toggleTimerRunning}
              className="h-12 px-6 rounded-2xl bg-slate-900 text-white text-sm font-extrabold inline-flex items-center gap-2"
            >
              {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isTimerRunning ? t.learn.pause : t.learn.resume}</span>
            </button>
            <button
              type="button"
              onClick={resetTimer}
              className="h-12 px-4 rounded-2xl bg-slate-100 text-slate-700 text-sm font-bold"
            >
              {t.toolkit.reset}
            </button>
            <button
              type="button"
              onClick={() => {
                hideTimer();
                setKidTimerOpen(false);
              }}
              className="h-12 px-4 rounded-2xl bg-rose-50 text-rose-600 text-sm font-bold"
            >
              {locale === 'en' ? 'Close' : '关闭'}
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Lesson Completion Celebration Modal */}
      <BottomSheet
        open={Boolean(celebrationBadge)}
        onClose={dismissCelebration}
        title={locale === 'en' ? 'Badge Unlocked!' : '恭喜获得新勋章！'}
      >
        <div className="py-4 text-center space-y-4">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center mx-auto shadow-lg animate-pop">
            <Award className="w-10 h-10" />
          </div>
          <div className="space-y-1">
            <div className="text-lg font-extrabold text-slate-900">
              {state.childProfile?.avatar || '🐧'}{' '}
              {state.childProfile?.name
                ? locale === 'en'
                  ? `Way to go, ${state.childProfile.name}!`
                  : `${state.childProfile.name}太棒啦！`
                : locale === 'en'
                  ? 'Awesome Skating!'
                  : '滑行大进步！'}
            </div>
            <p className="text-xs text-slate-600">
              {locale === 'en'
                ? `Completed Lesson ${currentLesson.id} and earned a new star badge!`
                : `成功通关第 ${currentLesson.id} 课，点亮专属荣誉勋章！`}
            </p>
          </div>
          <button
            type="button"
            onClick={dismissCelebration}
            className="w-full h-11 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>{locale === 'en' ? 'Collect Badge' : '开心收下勋章'}</span>
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
