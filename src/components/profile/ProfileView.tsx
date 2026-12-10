import { useState } from 'react';
import { ChevronRight, Compass, Globe, KeyRound, RotateCcw } from 'lucide-react';
import { useSkatingStore } from '../../store/useSkatingStore';
import { AiStudioBindPanel } from '../settings/AiStudioBindPanel';
import { BottomSheet } from '../ui/BottomSheet';

export function ProfileView() {
  const {
    state,
    locale,
    toggleLocale,
    t,
    lessons,
    geminiStatus,
    apiKey,
    selectLesson,
    reopenOnboarding,
    resetAllProgress,
  } = useSkatingStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const [bindSheetOpen, setBindSheetOpen] = useState(false);

  const doneCount = state.completedLessons.length;
  const pct = Math.round((doneCount / lessons.length) * 100);
  const notedLessons = lessons.filter((l) => (state.notes[l.id] || '').trim().length > 0);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct / 100);

  return (
    <div className="space-y-5 animate-pop">
      <div className="pt-2 px-1">
        <div className="text-xs font-semibold text-slate-500">{t.profile.sub}</div>
        <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-slate-900">
          {t.profile.title}
        </h1>
      </div>

      {/* Circular Summary Card */}
      <section className="app-card p-5 space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative w-22 h-22 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
              <circle cx="48" cy="48" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="8" />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="url(#profileGrad)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
              <defs>
                <linearGradient id="profileGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#4f46e5" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute text-base font-extrabold text-slate-900 tabular-nums">
              {pct}%
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-indigo-600">{t.profile.bootcamp}</div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">
              {t.profile.passedCount} {doneCount} / {lessons.length} {t.profile.lessonsUnit}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {doneCount === 12 ? t.profile.graduated : t.profile.keepGoing}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1">
          {[1, 2, 3, 4].map((w) => {
            const weekLessons = lessons.filter((l) => l.week === w);
            const weekDone = weekLessons.filter((l) =>
              state.completedLessons.includes(l.id)
            ).length;
            return (
              <div key={w} className="p-2.5 rounded-2xl bg-slate-50 text-center">
                <div className="text-[11px] font-bold text-slate-400">
                  {locale === 'en' ? `${t.profile.weekPrefix} ${w}` : `第 ${w} 周`}
                </div>
                <div className="text-sm font-extrabold text-slate-900 mt-0.5 tabular-nums">
                  {weekDone}/3
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Notes Grouped List */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {t.profile.notesTitle} ({notedLessons.length})
          </h2>
        </div>
        {notedLessons.length === 0 ? (
          <div className="app-card p-5 text-center text-xs text-slate-400">
            {t.profile.notesEmpty}
          </div>
        ) : (
          <div className="app-card divide-y divide-slate-100 overflow-hidden">
            {notedLessons.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => selectLesson(l.id, true, 'review')}
                className="w-full text-left px-4 py-3.5 flex items-start justify-between gap-2 active:bg-slate-50 transition"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-extrabold text-indigo-600">
                    {locale === 'en' ? `Lesson ${l.id}` : `第 ${l.id} 课`}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {state.notes[l.id]}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 mt-1" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* iOS Settings Grouped Actions */}
      <section className="space-y-2">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
          {t.profile.settingsTitle}
        </h2>
        <div className="app-card divide-y divide-slate-100 overflow-hidden">
          <button
            type="button"
            onClick={toggleLocale}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-slate-50 transition"
          >
            <span className="flex items-center gap-3 text-sm font-bold text-slate-800">
              <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Globe className="w-4 h-4" />
              </span>
              <span>{t.profile.language}</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-extrabold text-slate-700">
              {locale === 'en' ? 'English → 中文' : '中文 → English'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBindSheetOpen(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-slate-50 transition"
          >
            <span className="flex items-center gap-3 text-sm font-bold text-slate-800">
              <span className="w-7 h-7 rounded-lg bg-cyan-100 text-cyan-700 flex items-center justify-center">
                <KeyRound className="w-4 h-4" />
              </span>
              <span>{t.profile.geminiBind}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className={`text-xs font-bold ${
                  geminiStatus === 'connected'
                    ? 'text-emerald-600'
                    : apiKey
                      ? 'text-amber-600'
                      : 'text-slate-400'
                }`}
              >
                {geminiStatus === 'connected'
                  ? t.profile.connected
                  : apiKey
                    ? t.profile.reconnect
                    : t.profile.unbound}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-300" />
            </span>
          </button>

          <button
            type="button"
            onClick={reopenOnboarding}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-slate-50 transition"
          >
            <span className="flex items-center gap-3 text-sm font-bold text-slate-800">
              <span className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <Compass className="w-4 h-4" />
              </span>
              <span>{t.profile.reopenOnboarding}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-300" />
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between text-left active:bg-slate-50 transition"
            >
              <span className="flex items-center gap-3 text-sm font-bold text-rose-600">
                <span className="w-7 h-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                  <RotateCcw className="w-4 h-4" />
                </span>
                <span>{t.profile.resetAll}</span>
              </span>
            </button>
          ) : (
            <div className="p-4 bg-rose-50/70 space-y-2.5 animate-pop">
              <div className="text-xs font-bold text-rose-900">{t.profile.resetConfirm}</div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetAllProgress();
                    setConfirmReset(false);
                  }}
                  className="flex-1 h-10 rounded-xl bg-rose-600 text-white text-xs font-bold active:scale-95 transition"
                >
                  {t.profile.confirmReset}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 h-10 rounded-xl bg-white text-slate-700 text-xs font-bold shadow-xs active:scale-95 transition"
                >
                  {t.profile.cancel}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <BottomSheet
        open={bindSheetOpen}
        onClose={() => setBindSheetOpen(false)}
        title={t.profile.bindSheetTitle}
        subtitle={t.profile.bindSheetSub}
      >
        <AiStudioBindPanel onBound={() => setBindSheetOpen(false)} />
      </BottomSheet>
    </div>
  );
}
