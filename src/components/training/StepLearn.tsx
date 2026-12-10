import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  RotateCcw,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useSkatingStore } from '../../store/useSkatingStore';
import { triggerHaptic } from '../../utils/audio';
import { DualCoachCard } from './DualCoachCard';
import { PoseAnalyzer } from './PoseAnalyzer';
import { TechniqueCanvas } from './TechniqueCanvas';

export function StepLearn() {
  const {
    state,
    t,
    l1Modules,
    coaching,
    currentLesson,
    activeModuleIdx,
    learnStageMode,
    setLearnStageMode,
    selectModule,
    selectL1Hotspot,
    selectLessonVideo,
    holdTimerSec,
    isHoldRunning,
    toggleHoldTimer,
    resetHoldTimer,
    incL1LiftCount,
    resetL1LiftCount,
  } = useSkatingStore();

  const [lockedStepIdx, setLockedStepIdx] = useState<number | null>(null);
  const [isOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const isL1 = currentLesson.id === 1;
  const doneDrills = state.completedDrills[currentLesson.id] || [];

  const activeL1Mod = l1Modules[activeModuleIdx] || l1Modules[0];
  const activeDrill = currentLesson.drills[activeModuleIdx] || currentLesson.drills[0];
  const isCurrentModuleDone = activeDrill ? doneDrills.includes(activeDrill.id) : false;

  useEffect(() => {
    setLockedStepIdx(null);
  }, [currentLesson.id, activeModuleIdx]);

  const animType = isL1 ? activeL1Mod.animType : currentLesson.animType;
  const animTitle = isL1 ? activeL1Mod.title : t.learn.animTitleDefault;
  const animDuration = isL1 ? activeL1Mod.duration : undefined;
  const animCaption = isL1 ? activeL1Mod.caption : currentLesson.animCaption;

  const coachScript = isL1
    ? coaching.L1_MODULE_COACHING[activeL1Mod.id] || coaching.L1_MODULE_COACHING.m1
    : coaching.LESSON_COACHING[currentLesson.id] || coaching.LESSON_COACHING[1];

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
                      className={`text-[10px] font-bold ${
                        active ? 'text-cyan-300' : 'text-slate-400'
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
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => selectModule(idx)}
                  className={`shrink-0 max-w-[165px] px-3.5 py-2 rounded-2xl text-left transition active:scale-95 ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white text-slate-700 shadow-[0_1px_6px_rgba(15,23,42,0.04)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold ${
                        active ? 'text-cyan-300' : 'text-slate-400'
                      }`}
                    >
                      {t.learn.modulePrefix} {idx + 1}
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
          <TechniqueCanvas
            animType={animType}
            l1ActiveHotspot={state.l1ActiveHotspot}
            lockedStepIdx={lockedStepIdx}
            title={animTitle}
            durationBadge={animDuration}
            caption={animCaption}
          />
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
                  <p className="text-xs text-slate-400">{t.learn.offlineVideoDesc}</p>
                </div>
              ))}

            {activeVideo && (
              <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                <span className="truncate">{activeVideo.title}</span>
                <a
                  href={`https://www.youtube.com/watch?v=${activeVideo.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1 text-cyan-300 font-bold"
                >
                  <span>YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        )}

        {learnStageMode === 'ai' && <PoseAnalyzer />}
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
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {isCurrentModuleDone ? t.learn.checkedBadge : t.learn.autoBadge}
            </span>
          </div>
          <div className="text-sm font-extrabold text-slate-900">{activeDrill.title}</div>
          <p className="text-xs text-slate-600 leading-relaxed">{activeDrill.detail}</p>
        </section>
      )}

      {/* L1 Module Specific Breakdown or 4-point Hotspot + Inline Micro-Tools */}
      {isL1 && (
        <section className="app-card p-4 space-y-3">
          {activeL1Mod.id === 'm2' && activeL1Mod.hotspots ? (
            <>
              <div className="text-xs font-bold text-slate-500">{t.learn.clickHotspot}</div>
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
                          : 'bg-slate-50 text-slate-600'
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
                  <div className="text-xs font-bold text-slate-500">{t.learn.clickStepSync}</div>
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
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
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
                <div className="text-slate-500 text-xs pl-5.5">
                  {t.learn.consequence}
                  {m.consequence}
                </div>
              )}
              <div className="text-slate-700 text-xs sm:text-sm pl-5.5 leading-relaxed">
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
