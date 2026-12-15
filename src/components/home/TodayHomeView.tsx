import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  MapPin,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useProgressStore } from '../../store/ProgressContext';
import { getActiveWeaknesses, getWeaknessCatalog } from '../../utils/coachMemory';
import { BottomSheet } from '../ui/BottomSheet';

export function TodayHomeView() {
  const {
    state,
    locale,
    t,
    lessons,
    lessonModules,
    safetyItems,
    currentLesson,
    openSession,
    selectLesson,
  } = useProgressStore();

  const [pickerOpen, setPickerOpen] = useState(false);

  const doneCount = state.completedLessons.length;
  const doneDrills = state.completedDrills[currentLesson.id] || [];
  const lessonDone = state.completedLessons.includes(currentLesson.id);
  const totalModules = lessonModules.length;
  const progressPct = totalModules > 0 ? Math.round((doneDrills.length / totalModules) * 100) : 0;
  const totalEstMinutes =
    5 +
    lessonModules.reduce((acc, m) => acc + m.durationMin, 0) +
    (currentLesson.gameDrill?.durationMin || 0) +
    5;
  const approxDurationLabel =
    locale === 'en' ? `~${totalEstMinutes} min` : `约 ${totalEstMinutes} 分钟`;

  const safetyCount = state.safetyChecks.length;
  const safetyAllDone = safetyCount === safetyItems.length;

  const lessonPill =
    locale === 'en' ? `L${currentLesson.id}` : `第 ${currentLesson.id} 课`;
  const childName = state.childProfile?.name?.trim();
  const childAvatar = state.childProfile?.avatar || '🐧';

  const firstUnfinishedIdx = Math.max(
    0,
    lessonModules.findIndex((m) => !doneDrills.includes(m.id))
  );
  const coachFocus = state.coachMemory?.nextSessionFocus;
  const activeWeaknesses = getActiveWeaknesses(state.coachMemory);
  const weaknessCatalog = getWeaknessCatalog(locale);

  const primaryCta = (() => {
    if (lessonDone) {
      return {
        label: t.home.practiceAgain,
        onClick: () => openSession('prep'),
      };
    }
    if (totalModules > 0 && doneDrills.length >= totalModules) {
      return {
        label: t.home.reviewSession,
        onClick: () => openSession('review'),
      };
    }
    if (doneDrills.length > 0) {
      return {
        label: t.home.continueSession,
        onClick: () => openSession(safetyAllDone ? 'learn' : 'prep', firstUnfinishedIdx),
      };
    }
    return {
      label: t.home.startSession,
      onClick: () => openSession('prep'),
    };
  })();

  return (
    <div className="space-y-4">
      {/* Solid Native App Bar */}
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-[calc(0.85rem+env(safe-area-inset-top,0px))] pb-3 bg-[#F2F2F7] border-b border-black/[0.05] flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold text-slate-600">
            {childName
              ? locale === 'en'
                ? `${childAvatar} Ready to skate, ${childName}?`
                : `${childAvatar} ${childName}，今天一起滑行吧！`
              : t.brandSub}
          </div>
          <h1 className="text-[26px] leading-tight font-extrabold tracking-tight text-slate-900">
            {t.home.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="h-9 px-3.5 rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] flex items-center gap-1.5 text-xs font-bold text-slate-800 active:scale-95 transition"
        >
          <span>{lessonPill}</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
        </button>
      </div>

      {/* Hero Workout Card — Single Primary Entry Point */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.18)]">
        <div className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-cyan-500/20 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-10 w-36 h-36 rounded-full bg-indigo-500/25 blur-2xl pointer-events-none" />

        <div className="relative space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full bg-white/12 backdrop-blur-xs text-[11px] font-bold text-cyan-300">
              {currentLesson.weekTitle}
            </span>
            {lessonDone ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                <Check className="w-3 h-3" /> {t.home.passed}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300">
                <Clock className="w-3.5 h-3.5" /> {approxDurationLabel}
              </span>
            )}
          </div>

          <div>
            <h2 className="text-xl font-extrabold leading-snug tracking-tight">
              {currentLesson.title.replace(/^(第 \d+ 课：|Lesson \d+: )/, '')}
            </h2>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed line-clamp-2">
              {currentLesson.subtitle}
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10">
                <MapPin className="w-3.5 h-3.5 text-cyan-300" />
                <span>{currentLesson.venue}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
                <ShieldCheck
                  className={`w-3.5 h-3.5 ${
                    safetyAllDone ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                />
                <span>
                  {safetyCount}/{safetyItems.length}
                </span>
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                <span>{t.home.drillsDone}</span>
                <span className="tabular-nums">
                  {doneDrills.length}/{totalModules}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/12 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={primaryCta.onClick}
            className="w-full h-13 rounded-2xl bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 font-extrabold text-base shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 active:scale-[0.97] active:opacity-90 transition"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{primaryCta.label}</span>
          </button>
        </div>
      </section>

      {/* Personalized Coach Focus Card (Slot 1) */}
      {(coachFocus || activeWeaknesses.length > 0) && (
        <section
          data-testid="coach-focus-card"
          className="app-card p-4 border border-indigo-200 bg-indigo-50/50 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-800">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>{locale === 'en' ? "Coach's Focus for Today" : '私教为你记着的今日重点'}</span>
            </div>
            {coachFocus?.recentWin && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                ⭐ {locale === 'en' ? 'Recent Win' : '近期攻克'}
              </span>
            )}
          </div>
          <div className="text-sm font-extrabold text-slate-900">
            {coachFocus?.headline ||
              (activeWeaknesses[0]
                ? weaknessCatalog[activeWeaknesses[0].id].label
                : '')}
          </div>
          {coachFocus && (
            <div className="space-y-1 text-xs text-slate-700 leading-relaxed">
              <p>
                <span className="font-bold text-indigo-700">
                  {locale === 'en' ? 'Child: ' : '宝贝：'}
                </span>
                {coachFocus.childTip}
              </p>
              <p>
                <span className="font-bold text-slate-900">
                  {locale === 'en' ? 'Parent: ' : '家长：'}
                </span>
                {coachFocus.parentTip}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Compact Lesson Modules List — directly opens clicked moduleIdx */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            {t.home.lessonDrills} ({doneDrills.length}/{totalModules})
          </h3>
          <button
            type="button"
            onClick={() => openSession('review')}
            className="text-xs font-bold text-indigo-600"
          >
            {t.home.adjust}
          </button>
        </div>

        <div className="app-card divide-y divide-slate-100 overflow-hidden">
          {lessonModules.map((m, idx) => {
            const checked = doneDrills.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => openSession('learn', idx)}
                className="w-full min-h-[52px] flex items-center gap-3 px-4 py-3 text-left active:bg-slate-100 transition"
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                    checked
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {checked ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : idx + 1}
                </span>
                <span
                  className={`text-sm font-semibold flex-1 truncate ${
                    checked ? 'text-slate-400 line-through' : 'text-slate-800'
                  }`}
                >
                  {m.title}
                </span>
                <span className="text-[11px] font-bold text-slate-400 tabular-nums shrink-0">
                  {m.durationMin}m
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Lesson Picker Sheet */}
      <BottomSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={t.home.switchLesson}
        subtitle={`${t.home.totalProgress}: ${doneCount}/${lessons.length}`}
      >
        <div className="space-y-4">
          {[1, 2, 3, 4].map((w) => {
            const weekLessons = lessons.filter((l) => l.week === w);
            return (
              <div key={w} className="space-y-1.5">
                <div className="text-xs font-bold text-slate-500 px-1">
                  {weekLessons[0].weekTitle}
                </div>
                <div className="bg-slate-50 rounded-2xl divide-y divide-slate-200/60 overflow-hidden">
                  {weekLessons.map((l) => {
                    const isActive = l.id === currentLesson.id;
                    const isDone = state.completedLessons.includes(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          selectLesson(l.id, false, 'prep');
                          setPickerOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3.5 py-3 text-left transition active:bg-slate-100 ${
                          isActive ? 'bg-indigo-50/70' : ''
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            isDone
                              ? 'bg-emerald-500 text-white'
                              : isActive
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-600'
                          }`}
                        >
                          {isDone ? <Check className="w-4 h-4" /> : l.id}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {l.title.replace(/^(第 \d+ 课：|Lesson \d+: )/, '')}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">{l.venue}</div>
                        </div>
                        {isActive && (
                          <span className="text-[11px] font-bold text-indigo-600 shrink-0">
                            {t.home.current}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
}
