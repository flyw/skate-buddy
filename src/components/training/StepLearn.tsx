import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { getDrillMeta, getModuleCheckpoints } from '../../data/checkpoints';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useCoachVoiceStore } from '../../store/CoachVoiceContext';
import { useProgressStore } from '../../store/ProgressContext';
import { useTimerStore } from '../../store/TimerContext';
import type { StepCheckpoint } from '../../types/skating';
import { playPassChime, triggerHaptic } from '../../utils/audio';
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
    l1Modules,
    coaching,
    currentLesson,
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
    showToast,
  } = useProgressStore();
  const { speakCoachLine } = useCoachVoiceStore();
  const { holdTimerSec, isHoldRunning, toggleHoldTimer, resetHoldTimer } = useTimerStore();

  const [lockedStepIdx, setLockedStepIdx] = useState<number | null>(null);
  const isOnline = useOnlineStatus();

  const isL1 = currentLesson.id === 1;
  const doneDrills = state.completedDrills[currentLesson.id] || [];

  const activeL1Mod = l1Modules[activeModuleIdx] || l1Modules[0];
  const activeDrill = currentLesson.drills[activeModuleIdx] || currentLesson.drills[0];
  const isCurrentModuleDone = activeDrill ? doneDrills.includes(activeDrill.id) : false;

  const checkpoints = useMemo(
    () => getModuleCheckpoints(currentLesson, activeModuleIdx, locale),
    [currentLesson, activeModuleIdx, locale]
  );
  const drillMeta = useMemo(
    () => getDrillMeta(currentLesson, activeModuleIdx, locale),
    [currentLesson, activeModuleIdx, locale]
  );

  const moduleKey = `${currentLesson.id}-${activeModuleIdx}`;
  const passedCheckpoints = state.completedCheckpoints[moduleKey] || [];
  const activeCheckpoint = checkpoints[activeCheckpointIdx] || checkpoints[0];

  useEffect(() => {
    setLockedStepIdx(null);
  }, [currentLesson.id, activeModuleIdx]);

  // Sync animation step lock with active checkpoint when in checkpoint flow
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
    } else if (activeDrill) {
      markDrillDone(currentLesson.id, activeDrill.id);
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

  const animType = isL1 ? activeL1Mod.animType : currentLesson.animType;
  const animTitle = isL1
    ? activeL1Mod.title
    : `${activeDrill?.title.replace(/（.*）$|\s*\(.*\)$/, '') || t.learn.animTitleDefault}`;
  const animDuration = isL1
    ? activeL1Mod.duration
    : locale === 'en'
      ? `${drillMeta.durationMin} min`
      : `${drillMeta.durationMin} 分钟`;
  const animCaption = isL1 ? activeL1Mod.caption : drillMeta.coachTip;

  const coachScript = useMemo(() => {
    if (isL1) {
      return coaching.L1_MODULE_COACHING[activeL1Mod.id] || coaching.L1_MODULE_COACHING.m1;
    }
    const base = coaching.LESSON_COACHING[currentLesson.id] || coaching.LESSON_COACHING[1];
    return {
      ...base,
      learnerCue: `${drillMeta.coachTip} ${base.learnerCue}`,
    };
  }, [isL1, coaching, activeL1Mod.id, currentLesson.id, drillMeta.coachTip]);

  const videos = currentLesson.videos;
  const safeVideoIdx = state.activeVideoIdx < videos.length ? state.activeVideoIdx : 0;
  const activeVideo = videos[safeVideoIdx] || videos[0];

  return (
    <div className="space-y-4 animate-pop">
      {/* Module Selector Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {isL1
          ? l1Modules.map((m, idx) => {
              const active = idx === activeModuleIdx;
              const drillId = currentLesson.drills[idx]?.id;
              const done = drillId ? doneDrills.includes(drillId) : false;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectModule(idx)}
                  className={`shrink-0 px-3.5 py-2 rounded-2xl text-left transition active:scale-95 ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white text-slate-700 shadow-[0_1px_6px_rgba(15,23,42,0.04)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-bold ${
                        active ? 'text-cyan-300' : 'text-slate-500'
                      }`}
                    >
                      {t.learn.modulePrefix} {idx + 1} · {m.duration}
                    </span>
                    {done && (
                      <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-extrabold mt-0.5">{m.shortTitle}</div>
                </button>
              );
            })
          : currentLesson.drills.map((d, idx) => {
              const active = idx === activeModuleIdx;
              const done = doneDrills.includes(d.id);
              const shortName = d.title.replace(/（.*）$|\s*\(.*\)$/, '');
              const meta = getDrillMeta(currentLesson, idx, locale);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => selectModule(idx)}
                  className={`shrink-0 max-w-[175px] px-3.5 py-2 rounded-2xl text-left transition active:scale-95 ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white text-slate-700 shadow-[0_1px_6px_rgba(15,23,42,0.04)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-bold ${
                        active ? 'text-cyan-300' : 'text-slate-500'
                      }`}
                    >
                      {t.learn.modulePrefix} {idx + 1} · {meta.durationMin}m
                    </span>
                    {done && (
                      <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-extrabold mt-0.5 truncate">{shortName}</div>
                </button>
              );
            })}
      </div>

      {/* Dark Theater Stage with 3-tab Segmented Control */}
      <section className="rounded-[24px] bg-slate-900 text-white p-4 shadow-[0_10px_28px_rgba(15,23,42,0.16)] space-y-3.5">
        <div className="grid grid-cols-3 p-1 rounded-xl bg-white/10">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setLearnStageMode('anim');
            }}
            className={`py-1.5 rounded-lg text-xs font-bold transition ${
              learnStageMode === 'anim' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300'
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
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setLearnStageMode('ai');
            }}
            className={`py-1.5 rounded-lg text-xs font-bold transition ${
              learnStageMode === 'ai' ? 'bg-cyan-400 text-slate-950 shadow-xs' : 'text-slate-300'
            }`}
          >
            {t.learn.tabAi}
          </button>
        </div>

        {learnStageMode === 'anim' && (
          <ErrorBoundary
            fallbackTitle={locale === 'en' ? 'Animation render error' : '动画渲染异常'}
            fallbackAction={locale === 'en' ? 'Reload' : '重试'}
          >
            <TechniqueCanvas
              animType={animType}
              l1ActiveHotspot={state.l1ActiveHotspot}
              lockedStepIdx={lockedStepIdx}
              title={animTitle}
              durationBadge={animDuration}
              caption={animCaption}
            />
          </ErrorBoundary>
        )}

        {learnStageMode === 'video' && (
          <div className="space-y-3">
            {videos.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {videos.map((v, idx) => {
                  const active = idx === safeVideoIdx;
                  return (
                    <button
                      key={v.id + idx}
                      type="button"
                      onClick={() => selectLessonVideo(idx)}
                      className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition active:scale-95 ${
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
                <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black">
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
                <div className="p-6 rounded-2xl bg-white/5 text-center space-y-2">
                  <WifiOff className="w-7 h-7 text-slate-400 mx-auto" />
                  <div className="text-sm font-bold text-white">{t.learn.offlineTitle}</div>
                  <p className="text-xs text-slate-300">{t.learn.offlineVideoDesc}</p>
                </div>
              ))}

            {activeVideo && (
              <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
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
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {learnStageMode === 'ai' && (
          <ErrorBoundary
            fallbackTitle={locale === 'en' ? 'AI Camera failed to start' : 'AI 镜头初始化异常'}
            fallbackAction={locale === 'en' ? 'Reload' : '重试'}
          >
            <Suspense
              fallback={
                <div className="py-10 text-center text-xs text-slate-300">
                  {locale === 'en' ? 'Loading AI Pose Engine...' : '正在加载 AI 姿态引擎…'}
                </div>
              }
            >
              <PoseAnalyzer
                checkpoints={checkpoints}
                activeCheckpointIdx={activeCheckpointIdx}
                onCheckpointPassed={handleCheckpointPassed}
              />
            </Suspense>
          </ErrorBoundary>
        )}
      </section>

      {/* Micro-Step AI Checkpoint Progression Card (Works in both AI Lens & Offline Mode) */}
      <section className="app-card p-4 space-y-3 border border-indigo-100">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-indigo-700">
            {locale === 'en'
              ? `Step Checkpoints (${passedCheckpoints.length}/${checkpoints.length})`
              : `动作分解 AI 闯关 (${passedCheckpoints.length}/${checkpoints.length})`}
          </div>
          {learnStageMode !== 'ai' && (
            <button
              type="button"
              onClick={() => setLearnStageMode('ai')}
              className="px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-800 text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95"
            >
              <Camera className="w-3 h-3" />
              <span>{locale === 'en' ? 'Open AI Lens' : '开 AI 镜头判过'}</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          {checkpoints.map((cp, idx) => {
            const passed = passedCheckpoints.includes(cp.id);
            const isActive = idx === activeCheckpointIdx;
            return (
              <div
                key={cp.id}
                onClick={() => setActiveCheckpointIdx(idx)}
                className={`p-3 rounded-2xl border transition cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50/80 border-indigo-300'
                    : passed
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : 'bg-slate-50 border-slate-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${
                        passed
                          ? 'bg-emerald-500 text-white'
                          : isActive
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {passed ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                        {cp.title}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 leading-snug">
                        {cp.passRule}
                      </div>
                    </div>
                  </div>
                  {!passed && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleManualPassCheckpoint(cp);
                      }}
                      className="shrink-0 px-2.5 py-1 rounded-full bg-white border border-indigo-200 text-indigo-700 text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{locale === 'en' ? 'Pass' : '过关'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dual-Role Coach Guidance */}
      <DualCoachCard title={t.learn.coachTitle} script={coachScript} />

      {/* Current Module Practice Goal & Check-in Status */}
      {activeDrill && (
        <section className="app-card p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-indigo-600">
              {t.learn.currentModule} {activeModuleIdx + 1}/
              {isL1 ? l1Modules.length : currentLesson.drills.length}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                isCurrentModuleDone
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {isCurrentModuleDone ? t.learn.checkedBadge : t.learn.autoBadge}
            </span>
          </div>
          <div className="text-sm font-extrabold text-slate-900">{activeDrill.title}</div>
          <p className="text-xs text-slate-700 leading-relaxed">{activeDrill.detail}</p>
        </section>
      )}

      {/* L1 Module Specific Breakdown or 4-point Hotspot + Inline Micro-Tools */}
      {isL1 && (
        <section className="app-card p-4 space-y-3">
          {activeL1Mod.id === 'm2' && activeL1Mod.hotspots ? (
            <>
              <div className="text-xs font-bold text-slate-600">{t.learn.clickHotspot}</div>
              <div className="grid grid-cols-2 gap-2">
                {activeL1Mod.hotspots.map((h) => {
                  const isAct = h.id === state.l1ActiveHotspot;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => selectL1Hotspot(h.id)}
                      className={`min-h-11 px-3 py-2 rounded-2xl text-xs font-bold text-left transition active:scale-95 ${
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
                  activeL1Mod.hotspots.find((h) => h.id === state.l1ActiveHotspot) ||
                  activeL1Mod.hotspots[1];
                return (
                  <div className="p-3 rounded-2xl bg-cyan-50/80 text-xs text-cyan-950 leading-relaxed">
                    <span className="font-bold">{spot.label}: </span>
                    {spot.detail}
                  </div>
                );
              })()}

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
            </>
          ) : (
            activeL1Mod.steps && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-600">{t.learn.clickStepSync}</div>
                  {lockedStepIdx !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(8);
                        setLockedStepIdx(null);
                      }}
                      className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 text-[11px] font-bold active:scale-95 transition shrink-0"
                    >
                      {t.learn.autoLoop}
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {activeL1Mod.steps.map((s, idx) => {
                    const isLocked = lockedStepIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          triggerHaptic(8);
                          setLearnStageMode('anim');
                          setLockedStepIdx((prev) => (prev === idx ? null : idx));
                        }}
                        className={`w-full flex items-start gap-2.5 p-2.5 rounded-2xl text-left text-xs transition active:scale-[0.99] ${
                          isLocked
                            ? 'bg-indigo-50 text-indigo-950 ring-2 ring-indigo-500'
                            : 'bg-slate-50/80 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full font-extrabold text-[11px] flex items-center justify-center shrink-0 mt-0.5 ${
                            isLocked ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-700'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{s}</span>
                      </button>
                    );
                  })}
                </div>

                {activeL1Mod.id === 'm4' && (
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
              </>
            )
          )}
        </section>
      )}

      {/* Core Cues */}
      <section className="space-y-2">
        <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider px-1">
          {t.learn.cuesTitle}
        </h3>
        <div className="app-card p-4 space-y-2.5">
          {currentLesson.cues.map((c, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-800">
              <Sparkles className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{c}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Common Mistakes */}
      <section className="space-y-2">
        <h3 className="text-xs font-bold text-rose-600 uppercase tracking-wider px-1">
          {t.learn.mistakesTitle}
        </h3>
        <div className="app-card divide-y divide-slate-100 overflow-hidden">
          {currentLesson.mistakes.map((m, idx) => (
            <div key={idx} className="p-4 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-rose-700 text-xs sm:text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{m.mistake}</span>
              </div>
              {m.consequence && (
                <div className="text-slate-600 text-xs pl-5.5">
                  {t.learn.consequence}
                  {m.consequence}
                </div>
              )}
              <div className="text-slate-800 text-xs sm:text-sm pl-5.5 leading-relaxed">
                <span className="font-bold text-emerald-700">{t.learn.fix}</span>
                {m.fix}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
