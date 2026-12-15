import { useState } from 'react';
import { Check, ChevronRight, MapPin, Play, ShieldAlert } from 'lucide-react';
import { useSkatingStore } from '../../store/useSkatingStore';
import { BottomSheet } from '../ui/BottomSheet';

export function CurriculumView() {
  const { state, locale, t, lessons, selectLesson } = useSkatingStore();
  const [previewLessonId, setPreviewLessonId] = useState<number | null>(null);

  const doneCount = state.completedLessons.length;
  const pct = Math.round((doneCount / lessons.length) * 100);

  const previewLesson = lessons.find((l) => l.id === previewLessonId) || null;
  const previewDoneDrills = previewLesson ? state.completedDrills[previewLesson.id] || [] : [];
  const missingPrereqs = previewLesson
    ? (previewLesson.requiredLessonIds || []).filter(
        (reqId) => !state.completedLessons.includes(reqId)
      )
    : [];

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-[calc(0.85rem+env(safe-area-inset-top,0px))] pb-3 bg-[#F2F2F7] border-b border-black/[0.05] flex items-end justify-between">
        <div>
          <div className="text-xs font-semibold text-slate-500">{t.curriculum.sub}</div>
          <h1 className="text-[26px] leading-tight font-extrabold tracking-tight text-slate-900">
            {t.curriculum.title}
          </h1>
        </div>
        <span className="px-3 py-1 rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] text-xs font-extrabold text-indigo-600 tabular-nums">
          {doneCount}/{lessons.length} · {pct}%
        </span>
      </div>

      {[1, 2, 3, 4].map((w) => {
        const weekLessons = lessons.filter((l) => l.week === w);
        const weekDone = weekLessons.filter((l) => state.completedLessons.includes(l.id)).length;
        return (
          <section key={w} className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {weekLessons[0].weekTitle}
              </h2>
              <span
                className={`text-xs font-bold ${
                  weekDone === 3 ? 'text-emerald-600' : 'text-slate-400'
                }`}
              >
                {weekDone}/3
              </span>
            </div>

            <div className="app-card p-4 space-y-0">
              {weekLessons.map((l, idx) => {
                const isActive = l.id === state.currentLessonId;
                const isDone = state.completedLessons.includes(l.id);
                const doneDrills = (state.completedDrills[l.id] || []).length;
                const isLast = idx === weekLessons.length - 1;

                return (
                  <div key={l.id} className="relative flex gap-3.5">
                    {!isLast && (
                      <div
                        className={`absolute left-[15px] top-9 bottom-0 w-0.5 ${
                          isDone ? 'bg-emerald-300' : 'bg-slate-200'
                        }`}
                      />
                    )}

                    <div className="relative z-10 pt-1 shrink-0">
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold transition ${
                          isDone
                            ? 'bg-emerald-500 text-white'
                            : isActive
                              ? 'bg-indigo-600 text-white ring-4 ring-indigo-100'
                              : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {isDone ? <Check className="w-4 h-4" strokeWidth={2.8} /> : l.id}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewLessonId(l.id)}
                      className={`flex-1 min-w-0 min-h-[52px] text-left pb-4 ${
                        !isLast ? 'mb-3 border-b border-slate-100' : 'pb-0.5'
                      } flex items-center justify-between gap-2 active:opacity-70 transition`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-slate-900 truncate">
                            {l.title.replace(/^(第 \d+ 课：|Lesson \d+: )/, '')}
                          </span>
                          {isActive && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[10px] font-extrabold shrink-0">
                              {t.curriculum.activeBadge}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5 mt-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            {l.venue}
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {doneDrills}/{l.drills.length} {t.curriculum.drillsUnit}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Lesson Preview BottomSheet */}
      <BottomSheet
        open={Boolean(previewLesson)}
        onClose={() => setPreviewLessonId(null)}
        title={
          previewLesson
            ? previewLesson.title.replace(/^(第 \d+ 课：|Lesson \d+: )/, '')
            : ''
        }
        subtitle={
          previewLesson
            ? `${previewLesson.weekTitle} · ${previewLesson.venue}`
            : undefined
        }
      >
        {previewLesson && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">{previewLesson.subtitle}</p>

            {missingPrereqs.length > 0 && (
              <div
                data-testid="prereq-warning"
                className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-2"
              >
                <div className="flex items-start gap-2 text-xs text-amber-900 leading-relaxed">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    {locale === 'en'
                      ? `Recommended prerequisite not yet passed: ${missingPrereqs
                          .map((id) => `Lesson ${id}`)
                          .join(', ')}. Mastering safe falling and braking first makes this lesson much safer!`
                      : `建议先通关前置安全课（${missingPrereqs
                          .map((id) => `第 ${id} 课`)
                          .join('、')}），掌握防摔与刹车后再练本课更安全！`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const firstMissing = missingPrereqs[0];
                    setPreviewLessonId(null);
                    selectLesson(firstMissing, true, 'prep');
                  }}
                  className="h-8 px-3 rounded-xl bg-amber-600 text-white text-[11px] font-extrabold active:scale-95 transition"
                >
                  {locale === 'en'
                    ? `Go to Lesson ${missingPrereqs[0]} First`
                    : `先去学第 ${missingPrereqs[0]} 课`}
                </button>
              </div>
            )}

            <div className="bg-slate-50 rounded-2xl divide-y divide-slate-200/60 overflow-hidden">
              {previewLesson.drills.map((d, idx) => {
                const done = previewDoneDrills.includes(d.id);
                return (
                  <div key={d.id} className="px-3.5 py-2.5 flex items-center gap-2.5">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${
                        done ? 'bg-emerald-500 text-white' : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {done ? <Check className="w-3 h-3" strokeWidth={3} /> : idx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-800 truncate">{d.title}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  selectLesson(previewLesson.id, false, 'prep');
                  setPreviewLessonId(null);
                }}
                className="h-11 px-4 rounded-2xl bg-slate-100 text-slate-800 text-xs font-bold active:scale-95 transition shrink-0"
              >
                {t.curriculum.setCurrent}
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = previewLesson.id;
                  setPreviewLessonId(null);
                  selectLesson(id, true, 'prep');
                }}
                className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-md shadow-indigo-500/20 active:scale-[0.98] transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>
                  {locale === 'en'
                    ? `${t.curriculum.previewStart} (L${previewLesson.id})`
                    : `${t.curriculum.previewStart} (第 ${previewLesson.id} 课)`}
                </span>
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
