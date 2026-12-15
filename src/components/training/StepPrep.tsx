import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Flame,
  Footprints,
  History,
  MapPin,
  Play,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { getOfflineWarmupCards } from '../../data/offlineGuides';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useProgressStore } from '../../store/ProgressContext';
import { useTimerStore } from '../../store/TimerContext';
import { getActiveWeaknesses, getWeaknessCatalog } from '../../utils/coachMemory';
import { BottomSheet } from '../ui/BottomSheet';
import { DualCoachCard } from './DualCoachCard';

export function StepPrep() {
  const {
    state,
    locale,
    t,
    safetyItems,
    l1GearChecks,
    warmupVideos,
    coaching,
    currentLesson,
    toggleSafety,
    checkAllSafety,
    toggleL1Gear,
    setHasHeelBrake,
    toggleRecall,
  } = useProgressStore();
  const { startTimerPhase, startCustomTimer } = useTimerStore();

  const [warmupSheetOpen, setWarmupSheetOpen] = useState(false);
  const [safetyExpanded, setSafetyExpanded] = useState(false);
  const [l1GearExpanded, setL1GearExpanded] = useState(false);
  const isOnline = useOnlineStatus();
  const offlineWarmup = getOfflineWarmupCards(locale);
  const allSafetyChecked = state.safetyChecks.length === safetyItems.length;
  const allL1GearChecked = state.l1GearChecks.length === l1GearChecks.length;
  const hasHeelBrake = state.hasHeelBrake ?? true;
  const recallDone = Boolean(state.completedRecalls?.[currentLesson.id]);
  const activeWeaknesses = getActiveWeaknesses(state.coachMemory);
  const weaknessCatalog = getWeaknessCatalog(locale);
  const highlightedGearIds = new Set(
    activeWeaknesses
      .map((w) => weaknessCatalog[w.id].gearCheckId)
      .filter((id): id is string => Boolean(id))
  );
  const primaryWeaknessMeta = activeWeaknesses[0] ? weaknessCatalog[activeWeaknesses[0].id] : null;

  return (
    <div className="space-y-5 animate-pop">
      {/* Dual-Role Coach Guidance */}
      <DualCoachCard title={t.prep.coachTitle} script={coaching.PREP_COACHING} />

      {/* Venue Banner */}
      <section className="app-card p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
          <MapPin className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-slate-500">{t.prep.venueLabel}</div>
          <div className="text-sm font-extrabold text-slate-900 truncate">
            {currentLesson.venue}
          </div>
        </div>
      </section>

      {/* Step 1: Off-Skates Warm-up FIRST (before lacing skates & wrist guards) */}
      <section data-testid="prep-warmup-section" className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-rose-600 uppercase tracking-wider">
            {locale === 'en' ? '1. Off-Skates Warmup (5 min)' : '1. 先脱鞋热身（5 分钟）'}
          </h3>
          <span className="text-[11px] font-bold text-slate-500">
            {locale === 'en' ? 'Skates & wrist guards OFF' : '不穿鞋、不戴护腕进行'}
          </span>
        </div>

        <div className="app-card p-3.5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setWarmupSheetOpen(true)}
            className="flex-1 min-w-0 flex items-center gap-3 text-left active:opacity-80 transition"
          >
            <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-extrabold text-slate-900 truncate">
                {t.prep.warmupVideoTitle}
              </div>
              <div className="text-xs text-slate-600 mt-0.5 truncate">{t.prep.warmupVideoSub}</div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => startTimerPhase('warmup')}
            className="shrink-0 h-9 px-3 rounded-xl bg-slate-900 text-white text-xs font-extrabold inline-flex items-center gap-1 active:scale-95 transition"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{t.session.standby.prepBtn}</span>
          </button>
        </div>

        {/* Per-lesson Dry-Land Mimic Drill */}
        {currentLesson.dryLandDrill && (
          <div
            data-testid="dryland-drill-card"
            className="app-card p-3.5 bg-rose-50/50 border border-rose-200/80 flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0">
              <Footprints className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="text-xs font-extrabold text-rose-950 truncate">
                {currentLesson.dryLandDrill.title}
              </div>
              <p className="text-[11px] text-slate-700 leading-relaxed">
                {currentLesson.dryLandDrill.cue}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                startCustomTimer(
                  currentLesson.dryLandDrill!.title,
                  currentLesson.dryLandDrill!.durationSec
                )
              }
              className="shrink-0 h-8 px-2.5 rounded-xl bg-rose-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95 transition"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>{currentLesson.dryLandDrill.durationSec}s</span>
            </button>
          </div>
        )}
      </section>

      {/* Step 2: Put On Gear & Daily Safety Checklist */}
      <section data-testid="prep-safety-section" className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            {locale === 'en' ? '2. ' : '2. '}
            {t.prep.safetyTitle} ({state.safetyChecks.length}/{safetyItems.length})
          </h3>
          {!allSafetyChecked && (
            <button
              type="button"
              onClick={checkAllSafety}
              className="text-xs font-bold text-indigo-600 active:opacity-70"
            >
              {t.prep.checkAll}
            </button>
          )}
        </div>

        {allSafetyChecked && !safetyExpanded ? (
          <button
            type="button"
            onClick={() => setSafetyExpanded(true)}
            className="w-full app-card p-3.5 bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span className="text-xs font-extrabold text-emerald-900 truncate">
                {t.prep.safetyDoneSummary}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-emerald-600 shrink-0" />
          </button>
        ) : (
          <div className="app-card divide-y divide-slate-100 overflow-hidden">
            {allSafetyChecked && (
              <button
                type="button"
                onClick={() => setSafetyExpanded(false)}
                className="w-full px-4 py-2 bg-emerald-50/60 text-emerald-800 text-[11px] font-bold flex items-center justify-between"
              >
                <span>{t.prep.safetyDoneSummary}</span>
                <ChevronDown className="w-3.5 h-3.5 rotate-180" />
              </button>
            )}
            {safetyItems.map((item) => {
              const checked = state.safetyChecks.includes(item.id);
              const coachHighlight = highlightedGearIds.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleSafety(item.id)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 text-left active:bg-slate-50 transition ${
                    coachHighlight && !checked ? 'bg-amber-50/70' : ''
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition ${
                      checked
                        ? 'bg-emerald-500 text-white'
                        : 'border-2 border-slate-300 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-sm font-bold ${
                          checked ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {item.label}
                      </span>
                      {coachHighlight && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold shrink-0">
                          {locale === 'en' ? 'Coach Focus' : '私教重点'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">{item.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Lesson 1 Exclusive: 3-point Hardcore Gear Check */}
      {currentLesson.id === 1 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-amber-700 uppercase tracking-wider">
              {t.prep.l1GearTitle} ({state.l1GearChecks.length}/{l1GearChecks.length})
            </h3>
          </div>
          {allL1GearChecked && !l1GearExpanded ? (
            <button
              type="button"
              onClick={() => setL1GearExpanded(true)}
              className="w-full app-card p-3.5 bg-amber-50/60 border border-amber-200 flex items-center justify-between gap-2 text-left active:scale-[0.99] transition"
            >
              <span className="text-xs font-extrabold text-amber-900">
                ✓ {t.prep.l1GearTitle} (3/3)
              </span>
              <ChevronDown className="w-4 h-4 text-amber-700 shrink-0" />
            </button>
          ) : (
            <div className="app-card divide-y divide-slate-100 overflow-hidden">
              {l1GearChecks.map((item) => {
                const checked = state.l1GearChecks.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleL1Gear(item.id)}
                    className="w-full flex items-start gap-3.5 px-4 py-3 text-left active:bg-slate-50 transition"
                  >
                    <span
                      className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition ${
                        checked
                          ? 'bg-emerald-500 text-white'
                          : 'border-2 border-amber-400 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                    <div>
                      <div
                        className={`text-sm font-bold ${
                          checked ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Lesson 4 Exclusive: Heel-Brake vs No-Brake Skate Mode Switch */}
      {currentLesson.id === 4 && (
        <section data-testid="heel-brake-toggle" className="app-card p-3.5 space-y-2.5">
          <div className="text-xs font-extrabold text-slate-800">
            {locale === 'en' ? 'Skate Brake Setup (Adapts Lesson 4)' : '轮滑鞋刹车配置（自动适配第 4 课动作）'}
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setHasHeelBrake(true)}
              className={`py-2 px-2.5 rounded-lg text-xs font-extrabold transition ${
                hasHeelBrake ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              {locale === 'en' ? 'With Heel Brake' : '带后跟刹车块'}
            </button>
            <button
              type="button"
              onClick={() => setHasHeelBrake(false)}
              className={`py-2 px-2.5 rounded-lg text-xs font-extrabold transition ${
                !hasHeelBrake ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              {locale === 'en' ? 'No Heel Brake' : '无刹车块（平花鞋）'}
            </button>
          </div>
        </section>
      )}

      {/* Step 3: 2-Min Previous-Lesson Recall Card (Lessons 2-12) */}
      {currentLesson.reviewDrill && (
        <section data-testid="review-drill-card" className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
              {locale === 'en' ? '3. 2-Min Previous Lesson Recall' : '3. 旧课 2 分钟唤醒'}
            </h3>
            <span className="text-[11px] font-bold text-slate-500">
              {locale === 'en'
                ? `From Lesson ${currentLesson.reviewDrill.fromLessonId}`
                : `衔接第 ${currentLesson.reviewDrill.fromLessonId} 课`}
            </span>
          </div>
          <div
            className={`app-card p-3.5 flex items-start gap-3 transition ${
              recallDone ? 'bg-emerald-50/70 border border-emerald-200' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => toggleRecall(currentLesson.id)}
              className="flex-1 min-w-0 flex items-start gap-3 text-left"
            >
              <span
                className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition ${
                  recallDone
                    ? 'bg-emerald-500 text-white'
                    : 'bg-indigo-100 text-indigo-600'
                }`}
              >
                {recallDone ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : <History className="w-3.5 h-3.5" />}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div
                  className={`text-sm font-extrabold ${
                    recallDone ? 'text-emerald-900 line-through' : 'text-slate-900'
                  }`}
                >
                  {currentLesson.reviewDrill.title}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {currentLesson.reviewDrill.detail}
                </p>
                {primaryWeaknessMeta && (
                  <p className="text-[11px] font-bold text-indigo-700 pt-0.5">
                    {locale === 'en'
                      ? `Coach Recall Focus: ${primaryWeaknessMeta.remedialDrill.childCue}`
                      : `私教同步唤醒（${primaryWeaknessMeta.shortTag}）：${primaryWeaknessMeta.remedialDrill.childCue}`}
                  </p>
                )}
              </div>
            </button>
            <button
              type="button"
              onClick={() => startCustomTimer(currentLesson.reviewDrill!.title, 120)}
              className="shrink-0 h-8 px-2.5 rounded-xl bg-indigo-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95 transition"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>2:00</span>
            </button>
          </div>
        </section>
      )}

      <BottomSheet
        open={warmupSheetOpen}
        onClose={() => setWarmupSheetOpen(false)}
        title={t.prep.warmupVideoTitle}
        subtitle={t.prep.warmupVideoSub}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                startTimerPhase('warmup');
                setWarmupSheetOpen(false);
              }}
              className="flex-1 h-10 rounded-xl bg-slate-900 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t.session.standby.prepBtn}</span>
            </button>
            <a
              href={`https://www.youtube.com/watch?v=${warmupVideos.warmup.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
            >
              <span>YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {isOnline ? (
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black">
              <iframe
                className="absolute inset-0 w-full h-full"
                src={`https://www.youtube.com/embed/${warmupVideos.warmup.id}?rel=0`}
                title={warmupVideos.warmup.caption}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-100 text-center space-y-1">
              <WifiOff className="w-6 h-6 text-slate-500 mx-auto" />
              <div className="text-xs font-bold text-slate-800">{t.learn.offlineTitle}</div>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {locale === 'en' ? 'Offline 5-Step Warmup Guide' : '离线 5 步热身动作卡片'}
            </div>
            <div className="space-y-2">
              {offlineWarmup.map((card) => (
                <div key={card.id} className="p-3 rounded-2xl bg-slate-50 space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold text-slate-900">
                    <span>{card.title}</span>
                    <span className="text-indigo-600">{card.duration}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{card.cue}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
