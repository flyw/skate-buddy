import { useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  MapPin,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useSkatingStore } from '../../store/useSkatingStore';
import { BottomSheet } from '../ui/BottomSheet';

export function TodayHomeView() {
  const {
    state,
    locale,
    t,
    lessons,
    safetyItems,
    currentLesson,
    openSession,
    selectLesson,
    setActiveTab,
    setLearnStageMode,
    reopenOnboarding,
    isTimerRunning,
    remainingSeconds,
  } = useSkatingStore();

  const [pickerOpen, setPickerOpen] = useState(false);

  const doneCount = state.completedLessons.length;
  const totalPct = Math.round((doneCount / lessons.length) * 100);
  const doneDrills = state.completedDrills[currentLesson.id] || [];
  const lessonDone = state.completedLessons.includes(currentLesson.id);

  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secs = String(remainingSeconds % 60).padStart(2, '0');
  const safetyCount = state.safetyChecks.length;
  const safetyAllDone = safetyCount === safetyItems.length;

  const lessonPill =
    locale === 'en' ? `L${currentLesson.id}` : `第 ${currentLesson.id} 课`;

  return (
    <div className="space-y-5 animate-pop">
      {/* Native iOS Large Title Bar */}
      <div className="flex items-center justify-between pt-2 px-1">
        <div>
          <div className="text-xs font-semibold text-slate-500">{t.brandSub}</div>
          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-slate-900">
            {t.home.title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reopenOnboarding}
            className="w-9 h-9 rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] flex items-center justify-center text-slate-600 active:scale-95 transition"
            aria-label="Onboarding"
          >
            <Compass className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="h-9 px-3 rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] flex items-center gap-1 text-xs font-bold text-slate-800 active:scale-95 transition"
          >
            <span>{lessonPill}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="w-9 h-9 rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] flex items-center justify-center text-[11px] font-extrabold text-indigo-600 active:scale-95 transition"
            aria-label={t.home.totalProgress}
          >
            {totalPct}%
          </button>
        </div>
      </div>

      {/* Hero Workout Card */}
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
                <Clock className="w-3.5 h-3.5" /> {t.home.approx35}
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

          <div className="flex items-center justify-between text-xs text-slate-300 pt-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10">
              <MapPin className="w-3.5 h-3.5 text-cyan-300" />
              <span>{currentLesson.venue}</span>
            </span>
            <span className="font-bold text-slate-200 tabular-nums">
              {t.home.drillsDone} {doneDrills.length}/{currentLesson.drills.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => openSession('prep')}
            className="w-full h-13 rounded-2xl bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 font-extrabold text-base shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 active:scale-[0.97] active:opacity-90 transition"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{t.home.startSession}</span>
          </button>
        </div>
      </section>

      {/* 2x2 iOS Quick Widget Grid */}
      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => openSession('prep')}
          className="app-card p-4 text-left active:scale-[0.97] transition space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                safetyAllDone
                  ? 'bg-emerald-100 text-emerald-600'
                  : 'bg-amber-100 text-amber-600'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-xs font-extrabold text-slate-400 tabular-nums">
              {safetyCount}/{safetyItems.length}
            </span>
          </div>
          <div>
            <div className="text-sm font-extrabold text-slate-900">{t.home.safetyTitle}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {safetyAllDone ? t.home.safetyReady : t.home.safetyTodo}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setLearnStageMode('anim');
            openSession('learn');
          }}
          className="app-card p-4 text-left active:scale-[0.97] transition space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-slate-900">{t.home.learnTitle}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{t.home.learnSub}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setLearnStageMode('ai');
            openSession('learn');
          }}
          className={`app-card p-4 text-left active:scale-[0.97] transition space-y-2.5 ${
            isTimerRunning ? 'ring-2 ring-indigo-500' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            {isTimerRunning ? (
              <span className="text-xs font-extrabold text-indigo-600 tabular-nums">
                {mins}:{secs}
              </span>
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-300" />
            )}
          </div>
          <div>
            <div className="text-sm font-extrabold text-slate-900">{t.home.aiTitle}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{t.home.aiSub}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('toolkit')}
          className="app-card p-4 text-left active:scale-[0.97] transition space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-slate-900">{t.home.gearTitle}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{t.home.gearSub}</div>
          </div>
        </button>
      </section>

      {/* iOS Grouped Drills Preview */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {t.home.lessonDrills} ({doneDrills.length}/{currentLesson.drills.length})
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
          {currentLesson.drills.map((d) => {
            const checked = doneDrills.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => openSession('learn')}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-left active:bg-slate-50 transition"
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                    checked
                      ? 'bg-emerald-500 text-white'
                      : 'border-2 border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3" strokeWidth={3} />
                </span>
                <span
                  className={`text-sm font-semibold flex-1 truncate ${
                    checked ? 'text-slate-400 line-through' : 'text-slate-800'
                  }`}
                >
                  {d.title}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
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
                <div className="text-xs font-bold text-slate-400 px-1">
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
                          <div className="text-[11px] text-slate-500 truncate">{l.venue}</div>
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
