import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  Gamepad2,
  Play,
  RotateCcw,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useCoachVoiceStore } from '../../store/CoachVoiceContext';
import { useProgressStore } from '../../store/ProgressContext';
import { useTimerStore } from '../../store/TimerContext';
import type { StepCheckpoint } from '../../types/skating';
import { playPassChime, triggerHaptic } from '../../utils/audio';
import { getAdaptivePrescription } from '../../utils/coachMemory';
import { BottomSheet } from '../ui/BottomSheet';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { DualCoachCard } from './DualCoachCard';
import { TechniqueCanvas } from './TechniqueCanvas';

const PoseAnalyzer = React.lazy(() =>
  import('./PoseAnalyzer').then((m) => ({ default: m.PoseAnalyzer }))
);

export function StepLearn() {
  const {
    state,
    locale,
    t,
    coaching,
    currentLesson,
    lessonModules,
    activeModule,
    activeModuleIdx,
    learnStageMode,
    setLearnStageMode,
    activeCheckpointIdx,
    setActiveCheckpointIdx,
    selectModule,
    selectL1Hotspot,
    selectLessonVideo,
    incL1LiftCount,
    resetL1LiftCount,
    markCheckpointPassed,
    markDrillDone,
    resolveWeakness,
    showToast,
  } = useProgressStore();
  const { speakCoachLine } = useCoachVoiceStore();
  const { holdTimerSec, isHoldRunning, toggleHoldTimer, resetHoldTimer, startCustomTimer } =
    useTimerStore();

  const [lockedStepIdx, setLockedStepIdx] = useState<number | null>(null);
  const [cuesSheetOpen, setCuesSheetOpen] = useState(false);
  const [gameSheetOpen, setGameSheetOpen] = useState(false);
  const isOnline = useOnlineStatus();

  const mod = activeModule || lessonModules[0];
  const doneDrills = state.completedDrills[currentLesson.id] || [];
  const isCurrentModuleDone = mod ? doneDrills.includes(mod.id) : false;

  const checkpoints = mod?.checkpoints || [];
  const moduleKey = `${currentLesson.id}-${activeModuleIdx}`;
  const passedCheckpoints = state.completedCheckpoints[moduleKey] || [];
  const activeCheckpoint = checkpoints[activeCheckpointIdx] || checkpoints[0];

  useEffect(() => {
    setLockedStepIdx(null);
  }, [currentLesson.id, activeModuleIdx]);

  useEffect(() => {
    if (activeCheckpoint && learnStageMode === 'anim') {
      setLockedStepIdx(activeCheckpoint.stepIdx);
    }
  }, [activeCheckpoint, learnStageMode]);

  const handleCheckpointPassed = (cp: StepCheckpoint) => {
    markCheckpointPassed(moduleKey, cp.id);
    const nextIdx = checkpoints.findIndex(
      (c, i) => i > activeCheckpointIdx && !passedCheckpoints.includes(c.id)
    );
    if (nextIdx !== -1) {
      window.setTimeout(() => {
        setActiveCheckpointIdx(nextIdx);
      }, 900);
    } else if (mod) {
      markDrillDone(currentLesson.id, mod.id);
      showToast(
        locale === 'en'
          ? `🎉 All checkpoints passed! Module checked in!`
          : `🎉 本组分解动作全部通关，已自动打卡！`
      );
    }
  };

  const handleManualPassCheckpoint = (cp: StepCheckpoint) => {
    playPassChime();
    triggerHaptic(24);
    speakCoachLine(cp.voicePass, true);
    handleCheckpointPassed(cp);
  };

  const coachScript = useMemo(() => {
    if (mod?.l1Id) {
      return coaching.L1_MODULE_COACHING[mod.l1Id] || coaching.L1_MODULE_COACHING.m1;
    }
    const base = coaching.LESSON_COACHING[currentLesson.id] || coaching.LESSON_COACHING[1];
    return {
      ...base,
      learnerCue: mod?.caption ? `${mod.caption} ${base.learnerCue}` : base.learnerCue,
    };
  }, [mod, coaching, currentLesson.id]);

  const videos = currentLesson.videos;
  const safeVideoIdx = state.activeVideoIdx < videos.length ? state.activeVideoIdx : 0;
  const activeVideo = videos[safeVideoIdx] || videos[0];

  if (!mod) return null;

  const activeStepPassed = activeCheckpoint ? passedCheckpoints.includes(activeCheckpoint.id) : false;
  const activeStepDetail = activeCheckpoint ? mod.stepDetails?.[activeCheckpoint.stepIdx] : undefined;
  const prescription = getAdaptivePrescription(state.coachMemory, locale);

  return (
    <div
      data-testid="step-learn-root"
      className="h-full flex flex-col gap-2.5 overflow-hidden animate-pop"
    >
      {/* 1. Compact Single-Line Module Strip (Pinned) */}
      <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {lessonModules.map((m, idx) => {
          const active = idx === activeModuleIdx;
          const done = doneDrills.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => selectModule(idx)}
              className={`shrink-0 h-8 px-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition active:scale-95 ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-700 shadow-[0_1px_4px_rgba(15,23,42,0.05)]'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full text-[10px] font-extrabold flex items-center justify-center ${
                  done
                    ? 'bg-emerald-500 text-white'
                    : active
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {done ? <Check className="w-2.5 h-2.5" strokeWidth={3} /> : idx + 1}
              </span>
              <span className="max-w-[96px] truncate">{m.shortTitle}</span>
            </button>
          );
        })}
      </div>

      {/* 2. Pinned Dark Visual Stage (Always stays visible on screen) */}
      <section className="shrink-0 rounded-[20px] bg-slate-900 text-white p-3 shadow-[0_8px_22px_rgba(15,23,42,0.14)] space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="flex-1 grid grid-cols-2 p-1 rounded-xl bg-white/10">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setLearnStageMode('anim');
              }}
              className={`py-1.5 rounded-lg text-xs font-bold transition ${
                learnStageMode !== 'video' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300'
              }`}
            >
              {t.learn.tabAnim}
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setLearnStageMode('video');
              }}
              className={`py-1.5 rounded-lg text-xs font-bold transition ${
                learnStageMode === 'video' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300'
              }`}
            >
              {t.learn.tabVideo} ({videos.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              setLearnStageMode('ai');
            }}
            className="h-8 px-3 rounded-xl bg-cyan-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{t.learn.tabAi}</span>
          </button>
        </div>

        {learnStageMode !== 'video' && (
          <ErrorBoundary
            fallbackTitle={locale === 'en' ? 'Animation render error' : '动画渲染异常'}
            fallbackAction={locale === 'en' ? 'Reload' : '重试'}
          >
            <TechniqueCanvas
              animType={mod.animType}
              l1ActiveHotspot={state.l1ActiveHotspot}
              lockedStepIdx={lockedStepIdx}
              title={mod.shortTitle}
              durationBadge={
                locale === 'en' ? `${mod.durationMin}m` : `${mod.durationMin}分`
              }
              caption={mod.caption}
              stageCompact
            />
          </ErrorBoundary>
        )}

        {learnStageMode === 'video' && (
          <div className="space-y-2">
            {videos.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {videos.map((v, idx) => {
                  const active = idx === safeVideoIdx;
                  return (
                    <button
                      key={v.id + idx}
                      type="button"
                      onClick={() => selectLessonVideo(idx)}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold transition active:scale-95 ${
                        active
                          ? 'bg-rose-500 text-white'
                          : 'bg-white/10 text-slate-300 hover:bg-white/15'
                      }`}
                    >
                      ▶ {v.tab}
                    </button>
                  );
                })}
              </div>
            )}

            {activeVideo &&
              (isOnline ? (
                <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
                  <iframe
                    className="absolute inset-0 w-full h-full"
                    src={`https://www.youtube.com/embed/${activeVideo.id}?rel=0`}
                    title={activeVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-white/5 text-center space-y-1.5">
                  <WifiOff className="w-6 h-6 text-slate-400 mx-auto" />
                  <div className="text-xs font-bold text-white">{t.learn.offlineTitle}</div>
                  <p className="text-[11px] text-slate-300">{t.learn.offlineVideoDesc}</p>
                </div>
              ))}

            {activeVideo && (
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                <span className="truncate">{activeVideo.title}</span>
                <div className="flex items-center gap-2 shrink-0">
                  {locale === 'zh' && (
                    <a
                      href={`https://search.bilibili.com/all?keyword=${encodeURIComponent(
                        `儿童轮滑 ${activeVideo.tab}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-pink-300 font-bold"
                    >
                      <span>B站搜同款</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <a
                    href={`https://www.youtube.com/watch?v=${activeVideo.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-300 font-bold"
                  >
                    <span>YouTube</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. Pinned Instant Step Switcher Bar (zero scrolling to switch steps!) */}
      <div className="shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {checkpoints.map((cp, idx) => {
            const passed = passedCheckpoints.includes(cp.id);
            const isActive = idx === activeCheckpointIdx;
            return (
              <button
                key={cp.id}
                type="button"
                data-testid={`step-pill-${idx}`}
                onClick={() => {
                  triggerHaptic(8);
                  setActiveCheckpointIdx(idx);
                  if (learnStageMode !== 'video') {
                    setLockedStepIdx(cp.stepIdx);
                  }
                }}
                className={`shrink-0 h-8 px-2.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1 transition active:scale-95 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : passed
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-white text-slate-700 border border-slate-200/80'
                }`}
              >
                {passed ? (
                  <Check className="w-3 h-3" strokeWidth={3} />
                ) : (
                  <span>{idx + 1}</span>
                )}
                <span>
                  {locale === 'en' ? `Step ${idx + 1}` : `第${idx + 1}步`}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {lockedStepIdx !== null && learnStageMode !== 'video' && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setLockedStepIdx(null);
              }}
              className="h-8 px-2.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold active:scale-95 transition"
            >
              {t.learn.autoLoop}
            </button>
          )}
          {currentLesson.gameDrill && (
            <button
              type="button"
              data-testid="game-pill-btn"
              onClick={() => setGameSheetOpen(true)}
              className="h-8 px-2.5 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95"
            >
              <Gamepad2 className="w-3 h-3" />
              <span>{locale === 'en' ? 'Game' : '游戏'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCuesSheetOpen(true)}
            className="h-8 px-2.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95"
          >
            <BookOpen className="w-3 h-3" />
            <span>{t.learn.tipsAndFixes}</span>
          </button>
        </div>
      </div>

      {/* 4. Focused Active-Step Detail Area (independently scrollable if needed) */}
      <div className="flex-1 min-h-0 overflow-y-auto app-scroll-area space-y-2.5 pb-1">
        {activeCheckpoint && (
          <section
            data-testid="active-step-card"
            className="app-card p-3.5 space-y-2.5 border border-indigo-100"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-extrabold text-indigo-600">
                    {locale === 'en'
                      ? `Step ${activeCheckpointIdx + 1}/${checkpoints.length}`
                      : `第 ${activeCheckpointIdx + 1}/${checkpoints.length} 步`}
                  </span>
                  {isCurrentModuleDone && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                      {t.learn.checkedBadge}
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {activeCheckpoint.title}
                </h3>
              </div>

              {activeStepPassed ? (
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold inline-flex items-center gap-1">
                  <Check className="w-3 h-3" strokeWidth={3} />
                  <span>{locale === 'en' ? 'Passed' : '已过关'}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleManualPassCheckpoint(activeCheckpoint)}
                  className="shrink-0 h-8 px-3 rounded-full bg-indigo-600 text-white text-xs font-extrabold inline-flex items-center gap-1 active:scale-95 transition"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{locale === 'en' ? 'Pass' : '过关'}</span>
                </button>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 space-y-1">
              <div className="text-xs font-bold text-slate-800">{activeCheckpoint.passRule}</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {activeStepDetail || mod.detail}
              </p>
            </div>

            {/* Optional 4-Point Hotspots (L1 Golden Stance) */}
            {mod.hotspots && (
              <div className="space-y-1.5 pt-0.5">
                <div className="grid grid-cols-2 gap-1.5">
                  {mod.hotspots.map((h) => {
                    const isAct = h.id === state.l1ActiveHotspot;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => selectL1Hotspot(h.id)}
                        className={`min-h-8 px-2.5 py-1 rounded-xl text-xs font-bold text-left transition active:scale-95 ${
                          isAct
                            ? 'bg-cyan-50 text-cyan-900 ring-2 ring-cyan-400'
                            : 'bg-slate-50 text-slate-700'
                        }`}
                      >
                        {h.label}
                      </button>
                    );
                  })}
                </div>
                {(() => {
                  const spot =
                    mod.hotspots.find((h) => h.id === state.l1ActiveHotspot) || mod.hotspots[1];
                  return (
                    <div className="p-2 rounded-xl bg-cyan-50/80 text-xs text-cyan-950 leading-relaxed">
                      <span className="font-bold">{spot.label}: </span>
                      {spot.detail}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Embedded Micro-Tools */}
            {mod.microTool === 'hold30s' && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-700">
                  {t.learn.holdTest}
                  <span className="text-cyan-600 font-extrabold tabular-nums ml-1">
                    {holdTimerSec}s
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleHoldTimer}
                    className={`h-8 px-3 rounded-xl text-white text-xs font-bold active:scale-95 transition ${
                      isHoldRunning ? 'bg-amber-500' : 'bg-cyan-600'
                    }`}
                  >
                    {isHoldRunning
                      ? t.learn.pause
                      : holdTimerSec < 30
                        ? t.learn.resume
                        : t.learn.start30s}
                  </button>
                  {holdTimerSec < 30 && (
                    <button
                      type="button"
                      onClick={resetHoldTimer}
                      className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
                      aria-label="Reset 30s"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {mod.microTool === 'lift20' && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-700">
                  {t.learn.liftCount}
                  <span className="text-indigo-600 font-extrabold tabular-nums ml-1">
                    {state.l1LiftCount}/20
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={incL1LiftCount}
                    className="h-8 px-3.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold active:scale-95 transition"
                  >
                    {t.learn.addLift}
                  </button>
                  <button
                    type="button"
                    onClick={resetL1LiftCount}
                    className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
                    aria-label="Reset Lift Count"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        <DualCoachCard title={t.learn.coachTitle} script={coachScript} />

        {prescription.mode === 'insert_remedial' && prescription.remedialDrill && (
          <section
            data-testid="remedial-drill-card"
            className="app-card p-3.5 bg-amber-50/75 border border-amber-200 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-amber-900">
                ⚡ {prescription.remedialDrill.title}
              </div>
              <button
                type="button"
                onClick={() => resolveWeakness(prescription.remedialDrill!.weaknessId, 'mastered')}
                className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold active:scale-95"
              >
                {locale === 'en' ? 'Mark Solved' : '已改善'}
              </button>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed">
              <span className="font-bold text-amber-900">{locale === 'en' ? 'Child: ' : '宝贝：'}</span>
              {prescription.remedialDrill.childCue}
            </p>
            <p className="text-xs text-slate-700 leading-relaxed">
              <span className="font-bold text-slate-900">{locale === 'en' ? 'Parent: ' : '家长：'}</span>
              {prescription.remedialDrill.parentCue}
            </p>
            <button
              type="button"
              onClick={() =>
                startCustomTimer(
                  prescription.remedialDrill!.title,
                  prescription.remedialDrill!.durationSec
                )
              }
              className="h-8 px-3 rounded-xl bg-amber-600 text-white text-xs font-extrabold inline-flex items-center gap-1 active:scale-95"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>
                {locale === 'en'
                  ? `Quick Fix ${prescription.remedialDrill.durationSec}s`
                  : `临时补强 ${prescription.remedialDrill.durationSec}s`}
              </span>
            </button>
          </section>
        )}

        {currentLesson.gameDrill && activeModuleIdx === lessonModules.length - 1 && (
          <button
            type="button"
            onClick={() => setGameSheetOpen(true)}
            className="w-full app-card p-3 bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2 text-left active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-emerald-950 truncate">
                  {locale === 'en' ? 'Wrap-Up Game: ' : '巩固亲子游戏：'}
                  {currentLesson.gameDrill.title}
                </div>
                <div className="text-[11px] text-emerald-800 truncate">
                  {locale === 'en'
                    ? `${currentLesson.gameDrill.durationMin}m fun drill before stretching`
                    : `练完动作玩 ${currentLesson.gameDrill.durationMin} 分钟游戏巩固再去拉伸`}
                </div>
              </div>
            </div>
            <span className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold">
              {locale === 'en' ? 'Play' : '看看玩法'}
            </span>
          </button>
        )}
      </div>

      {/* Cues & Common Mistakes BottomSheet */}
      <BottomSheet
        open={cuesSheetOpen}
        onClose={() => setCuesSheetOpen(false)}
        title={t.learn.tipsAndFixes}
        subtitle={currentLesson.title.replace(/^(第 \d+ 课：|Lesson \d+: )/, '')}
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              {t.learn.cuesTitle}
            </h4>
            <div className="p-3.5 rounded-2xl bg-slate-50 space-y-2.5">
              {currentLesson.cues.map((c, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-slate-800">
                  <Sparkles className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{c}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-rose-600 uppercase tracking-wider">
              {t.learn.mistakesTitle}
            </h4>
            <div className="rounded-2xl bg-rose-50/50 divide-y divide-rose-100 overflow-hidden">
              {currentLesson.mistakes.map((m, idx) => (
                <div key={idx} className="p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-rose-700 text-xs">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{m.mistake}</span>
                  </div>
                  {m.consequence && (
                    <div className="text-slate-600 text-xs pl-5.5">
                      {t.learn.consequence}
                      {m.consequence}
                    </div>
                  )}
                  <div className="text-slate-800 text-xs pl-5.5 leading-relaxed">
                    <span className="font-bold text-emerald-700">{t.learn.fix}</span>
                    {m.fix}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </BottomSheet>

      {/* Parent-Child Fun Game BottomSheet */}
      {currentLesson.gameDrill && (
        <BottomSheet
          open={gameSheetOpen}
          onClose={() => setGameSheetOpen(false)}
          title={currentLesson.gameDrill.title}
          subtitle={
            locale === 'en'
              ? `Parent-Child Application Game · ${currentLesson.gameDrill.durationMin} min`
              : `亲子趣味应用游戏 · 建议 ${currentLesson.gameDrill.durationMin} 分钟`
          }
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
              <div className="text-xs font-extrabold text-emerald-900">
                {locale === 'en' ? 'How to Play' : '游戏玩法'}
              </div>
              <p className="text-xs text-slate-800 leading-relaxed">
                {currentLesson.gameDrill.rules}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-1.5">
              <div className="text-xs font-extrabold text-indigo-900">
                {locale === 'en' ? 'Parent Role' : '家长配合'}
              </div>
              <p className="text-xs text-slate-800 leading-relaxed">
                {currentLesson.gameDrill.parentRole}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const g = currentLesson.gameDrill!;
                startCustomTimer(g.title, g.durationMin * 60);
                setGameSheetOpen(false);
              }}
              className="w-full h-11 rounded-2xl bg-slate-900 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {locale === 'en'
                  ? `Start ${currentLesson.gameDrill.durationMin}:00 Game Timer`
                  : `开始 ${currentLesson.gameDrill.durationMin}:00 游戏计时`}
              </span>
            </button>
          </div>
        </BottomSheet>
      )}

      {/* Full-Screen Zero-Scroll AI Camera Viewfinder Modal */}
      {learnStageMode === 'ai' && (
        <ErrorBoundary
          fallbackTitle={locale === 'en' ? 'AI Camera failed to start' : 'AI 镜头初始化异常'}
          fallbackAction={locale === 'en' ? 'Reload' : '重试'}
        >
          <Suspense
            fallback={
              <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center text-xs text-slate-300">
                {locale === 'en' ? 'Loading AI Pose Engine...' : '正在加载 AI 姿态引擎…'}
              </div>
            }
          >
            <PoseAnalyzer
              checkpoints={checkpoints}
              activeCheckpointIdx={activeCheckpointIdx}
              passedCheckpointIds={passedCheckpoints}
              onSelectCheckpoint={setActiveCheckpointIdx}
              onCheckpointPassed={handleCheckpointPassed}
              onClose={() => setLearnStageMode('anim')}
              refAnimType={mod.animType}
              refHotspot={state.l1ActiveHotspot}
              refTitle={mod.shortTitle}
            />
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
}
