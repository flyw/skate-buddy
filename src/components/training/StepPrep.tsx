import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, ExternalLink, Flame, MapPin, Play, ShieldCheck, WifiOff } from 'lucide-react';
import { getOfflineWarmupCards } from '../../data/offlineGuides';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useProgressStore } from '../../store/ProgressContext';
import { useTimerStore } from '../../store/TimerContext';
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
  } = useProgressStore();
  const { startTimerPhase } = useTimerStore();

  const [warmupSheetOpen, setWarmupSheetOpen] = useState(false);
  const [safetyExpanded, setSafetyExpanded] = useState(false);
  const [l1GearExpanded, setL1GearExpanded] = useState(false);
  const isOnline = useOnlineStatus();
  const offlineWarmup = getOfflineWarmupCards(locale);
  const allSafetyChecked = state.safetyChecks.length === safetyItems.length;
  const allL1GearChecked = state.l1GearChecks.length === l1GearChecks.length;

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

      {/* Daily Safety Checklist (collapses automatically once all checked) */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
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
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleSafety(item.id)}
                  className="w-full flex items-center gap-3.5 px-4 py-3 text-left active:bg-slate-50 transition"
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
                    <div
                      className={`text-sm font-bold ${
                        checked ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      {item.label}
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

      {/* Inline Warmup Video & Offline Cards (no longer exits session) */}
      <button
        type="button"
        onClick={() => setWarmupSheetOpen(true)}
        className="w-full app-card p-4 flex items-center gap-3.5 text-left active:scale-[0.98] transition"
      >
        <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
          <Flame className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-extrabold text-slate-900">{t.prep.warmupVideoTitle}</div>
          <div className="text-xs text-slate-600 mt-0.5">{t.prep.warmupVideoSub}</div>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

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
