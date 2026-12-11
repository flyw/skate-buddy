import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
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
import { getDrillMeta } from '../../data/checkpoints';
import { useCoachVoiceStore } from '../../store/CoachVoiceContext';
import { useProgressStore } from '../../store/ProgressContext';
import { useTimerStore } from '../../store/TimerContext';
import type { TimerPhase, TrainingStep } from '../../types/skating';
import { triggerHaptic } from '../../utils/audio';
import { BottomSheet } from '../ui/BottomSheet';
import { StepCooldown } from './StepCooldown';
import { StepLearn } from './StepLearn';
import { StepPrep } from './StepPrep';
import { StepReview } from './StepReview';

function parseMinutes(durationStr: string): number {
  const m = durationStr.match(/\d+/);
  return m ? Number(m[0]) : 5;
}

export function GuidedSessionView() {
  const {
    state,
    locale,
    t,
    lessons,
    l1Modules,
    safetyItems,
    timerPhases,
    currentLesson,
    trainingStep,
    setTrainingStep,
    activeModuleIdx,
    selectModule,
    closeSession,
    toggleCompleteLesson,
    selectLesson,
    celebrationBadge,
    dismissCelebration,
  } = useProgressStore();
  const { voiceEnabled, toggleVoiceEnabled } = useCoachVoiceStore();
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

  const [phaseMenuOpen, setPhaseMenuOpen] = useState(false);
  const [safetyWarnOpen, setSafetyWarnOpen] = useState(false);
  const [kidTimerOpen, setKidTimerOpen] = useState(false);

  const steps: { id: TrainingStep; label: string }[] = [
    { id: 'prep', label: t.session.steps.prep },
    { id: 'learn', label: t.session.steps.learn },
    { id: 'cooldown', label: t.session.steps.cooldown },
    { id: 'review', label: t.session.steps.review },
  ];

  const currentIdx = steps.findIndex((s) => s.id === trainingStep);
  const isLessonDone = state.completedLessons.includes(currentLesson.id);
  const hasNextLesson = currentLesson.id < lessons.length;

  const isL1 = currentLesson.id === 1;
  const totalModules = isL1 ? l1Modules.length : currentLesson.drills.length;
  const hasNextModule = trainingStep === 'learn' && activeModuleIdx < totalModules - 1;
  const activeL1Mod = l1Modules[activeModuleIdx] || l1Modules[0];
  const activeDrill = currentLesson.drills[activeModuleIdx] || currentLesson.drills[0];
  const doneDrills = state.completedDrills[currentLesson.id] || [];
  const isCurrentModuleDone = activeDrill ? doneDrills.includes(activeDrill.id) : false;

  const totalSec = Math.max(1, timerTotalSeconds);
  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secs = String(remainingSeconds % 60).padStart(2, '0');
  const timerPct = Math.min(100, Math.round(((totalSec - remainingSeconds) / totalSec) * 100));

  const standbyConfig = (() => {
    if (trainingStep === 'prep') {
      return {
        title: t.session.standby.prepTitle,
        subtitle: t.session.standby.prepSub,
        btnLabel: t.session.standby.prepBtn,
        onStart: () => startTimerPhase('warmup'),
      };
    }
    if (trainingStep === 'learn') {
      const modTitle = isL1
        ? activeL1Mod.shortTitle
        : activeDrill.title.replace(/（.*）$|\s*\(.*\)$/, '');
      const modMinutes = isL1
        ? parseMinutes(activeL1Mod.duration)
        : getDrillMeta(currentLesson, activeModuleIdx, locale).durationMin;
      return {
        title: isCurrentModuleDone
          ? `${t.session.standby.learnDoneTitle}: ${modTitle}`
          : `${t.session.standby.learnTodoTitle}: ${modTitle}`,
        subtitle: isCurrentModuleDone
          ? `${t.session.standby.learnDoneSub} ${modMinutes} min`
          : `${modMinutes} min · ${t.session.standby.learnTodoSub}`,
        btnLabel: `${locale === 'en' ? 'Start' : '开始'} ${modMinutes}:00`,
        onStart: () =>
          startCustomTimer(
            modTitle,
            modMinutes * 60,
            activeDrill
              ? { lessonId: currentLesson.id, drillId: activeDrill.id, title: modTitle }
              : undefined
          ),
      };
    }
    if (trainingStep === 'cooldown') {
      return {
        title: t.session.standby.cooldownTitle,
        subtitle: t.session.standby.cooldownSub,
        btnLabel: t.session.standby.cooldownBtn,
        onStart: () => startTimerPhase('cooldown'),
      };
    }
    return null;
  })();

  const goStep = (idx: number, bypassSafetyWarn = false) => {
    if (idx < 0 || idx >= steps.length) return;
    // Soft safety confirmation if leaving Prep without checking core gear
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] flex flex-col">
      {/* Top App Navigation + Story Progress Bar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-black/[0.06] pt-safe">
        <div className="px-4 pt-2.5 pb-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                abortModuleTimer();
                closeSession();
              }}
              className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center active:scale-90 transition"
              aria-label={t.session.exit}
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center min-w-0">
              <div className="text-[11px] font-bold text-indigo-600">
                {locale === 'en' ? `Lesson ${currentLesson.id}` : `第 ${currentLesson.id} 课`} ·{' '}
                {steps[currentIdx]?.label}
              </div>
              <div className="text-xs font-extrabold text-slate-900 truncate max-w-[190px]">
                {currentLesson.title.replace(/^(第 \d+ 课：|Lesson \d+: )/, '')}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleVoiceEnabled}
                className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition ${
                  voiceEnabled ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400'
                }`}
                aria-label={voiceEnabled ? t.session.voiceOn : t.session.voiceOff}
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-[11px] font-bold text-slate-600">
                {currentIdx + 1}/4
              </span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {steps.map((s, idx) => {
              const active = idx === currentIdx;
              const passed = idx < currentIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goStep(idx)}
                  className="py-1 flex flex-col items-center gap-1"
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
      </header>

      {/* Scrollable Step Body */}
      <main className="flex-1 px-4 pt-4 pb-44">
        {trainingStep === 'prep' && <StepPrep />}
        {trainingStep === 'learn' && <StepLearn />}
        {trainingStep === 'cooldown' && <StepCooldown />}
        {trainingStep === 'review' && <StepReview />}
      </main>

      {/* Unified Two-Tier Floating Bottom Bar */}
      <div className="fixed bottom-3 inset-x-0 z-40 flex justify-center pointer-events-none pb-safe">
        <div className="w-full max-w-[440px] px-3 space-y-2">
          {isTimerVisible && phaseMenuOpen && (
            <div className="pointer-events-auto grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-white/10 shadow-xl animate-pop">
              {(['warmup', 'core', 'cooldown'] as TimerPhase[]).map((p) => {
                const active = p === timerPhase;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      switchTimerPhase(p);
                      setPhaseMenuOpen(false);
                    }}
                    className={`py-2 px-2 rounded-xl text-[11px] font-bold transition ${
                      active ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {timerPhases[p].label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="pointer-events-auto rounded-[26px] bg-white/94 backdrop-blur-xl shadow-[0_12px_36px_rgba(15,23,42,0.16)] border border-black/[0.06] overflow-hidden">
            {isTimerVisible ? (
              <div className="relative bg-slate-900 text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setPhaseMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/12 text-cyan-300 text-[11px] font-bold active:scale-95 transition shrink-0 max-w-[110px]"
                  >
                    <span className="truncate">{timerLabel}</span>
                    <ChevronDown
                      className={`w-3 h-3 shrink-0 transition-transform ${
                        phaseMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setKidTimerOpen(true)}
                    className="text-lg font-extrabold tracking-tight tabular-nums underline decoration-cyan-400/50 underline-offset-4"
                    title={locale === 'en' ? 'Kid Big-Screen Timer' : '大字儿童模式'}
                  >
                    {mins}:{secs}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={toggleTimerRunning}
                    className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition ${
                      isTimerRunning ? 'bg-amber-500 text-white' : 'bg-cyan-400 text-slate-950'
                    }`}
                    aria-label={locale === 'en' ? 'Toggle Timer' : '暂停或继续计时'}
                  >
                    {isTimerRunning ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={resetTimer}
                    className="w-8 h-8 rounded-full bg-white/10 text-slate-200 flex items-center justify-center active:scale-90 transition"
                    aria-label={locale === 'en' ? 'Reset Timer' : '重置计时'}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhaseMenuOpen(false);
                      hideTimer();
                    }}
                    className="w-8 h-8 rounded-full bg-white/10 text-slate-300 flex items-center justify-center active:scale-90 transition"
                    aria-label={locale === 'en' ? 'Close Timer' : '关闭计时'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="absolute bottom-0 inset-x-0 h-[2px] bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-400 to-cyan-400 transition-all duration-300"
                    style={{ width: `${timerPct}%` }}
                  />
                </div>
              </div>
            ) : (
              standbyConfig && (
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        trainingStep === 'learn' && isCurrentModuleDone
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-indigo-50 text-indigo-600'
                      }`}
                    >
                      {trainingStep === 'learn' && isCurrentModuleDone ? (
                        <Check className="w-4 h-4" strokeWidth={2.5} />
                      ) : (
                        <Timer className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {standbyConfig.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {standbyConfig.subtitle}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={standbyConfig.onStart}
                    className="shrink-0 h-8 px-3 rounded-full bg-slate-900 text-white text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{standbyConfig.btnLabel}</span>
                  </button>
                </div>
              )
            )}

            <div
              className={`p-2.5 flex items-center gap-2 ${
                isTimerVisible || standbyConfig ? 'border-t border-slate-100' : ''
              }`}
            >
              {currentIdx > 0 && (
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
                  className="h-11 px-4 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition shrink-0"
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
                    if (hasNextModule) {
                      abortModuleTimer();
                      selectModule(activeModuleIdx + 1);
                    } else {
                      goStep(currentIdx + 1);
                    }
                  }}
                  className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white font-extrabold text-sm shadow-md shadow-indigo-500/20 flex items-center justify-center gap-1.5 active:scale-[0.97] transition"
                >
                  <span className="truncate">
                    {currentIdx === 0 && t.session.nextToLearn}
                    {currentIdx === 1 &&
                      (hasNextModule
                        ? `${t.session.nextModule} (${activeModuleIdx + 1}/${totalModules})`
                        : t.session.nextToCooldown)}
                    {currentIdx === 2 && t.session.nextToReview}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              ) : (
                <div className="flex-1 flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={toggleCompleteLesson}
                    className={`flex-1 h-11 rounded-2xl text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-1.5 active:scale-[0.97] transition truncate px-3 ${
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
                      className="h-11 px-3.5 rounded-2xl bg-slate-900 text-white font-bold text-xs flex items-center gap-1 active:scale-95 transition shrink-0"
                    >
                      <span>{t.session.nextLesson}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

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

      {/* Kid-friendly Big-Number Timer Mode */}
      <BottomSheet
        open={kidTimerOpen}
        onClose={() => setKidTimerOpen(false)}
        title={locale === 'en' ? 'Kid Challenge Timer' : '宝贝大字挑战计时'}
        subtitle={timerLabel}
      >
        <div className="py-4 text-center space-y-5">
          <div className="text-6xl font-black tracking-tight tabular-nums text-indigo-600">
            {mins}:{secs}
          </div>
          <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${timerPct}%` }}
            />
          </div>
          <div className="flex items-center justify-center gap-3">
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
