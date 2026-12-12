import { useEffect, useState } from 'react';
import { Award, Camera, Check, NotebookPen } from 'lucide-react';
import { useProgressStore } from '../../store/ProgressContext';
import { DualCoachCard } from './DualCoachCard';

export function StepReview() {
  const { state, locale, t, coaching, currentLesson, toggleDrill, toggleCriteria, updateNote, showToast } =
    useProgressStore();
  const [noteSaved, setNoteSaved] = useState(false);

  const doneDrills = state.completedDrills[currentLesson.id] || [];
  const doneCriteria = state.completedCriteria[currentLesson.id] || [];
  const allCriteriaMet =
    currentLesson.passCriteria.length > 0 &&
    doneCriteria.length === currentLesson.passCriteria.length;
  const poseSummary = state.poseSummaries?.[currentLesson.id];

  useEffect(() => {
    setNoteSaved(false);
  }, [currentLesson.id]);

  const appendPoseSummaryToNotes = () => {
    if (!poseSummary) return;
    const line =
      locale === 'en'
        ? `[AI Pose ${poseSummary.date}] Good stance: ${poseSummary.goodRatePct}% (${poseSummary.samples} checks). Top focus: ${poseSummary.topIssue}`
        : `[AI 姿态小结 ${poseSummary.date}] 低重心达标率 ${poseSummary.goodRatePct}%（采样 ${poseSummary.samples} 次），重点关注：${poseSummary.topIssue}`;
    const existing = state.notes[currentLesson.id] || '';
    const next = existing.trim() ? `${existing.trim()}\n${line}` : line;
    updateNote(currentLesson.id, next);
    setNoteSaved(true);
    showToast(locale === 'en' ? 'Added AI summary to notes!' : '已写入本次 AI 姿态小结！');
  };

  return (
    <div className="space-y-5 animate-pop">
      <section className="rounded-[24px] bg-gradient-to-br from-indigo-600 to-cyan-500 p-5 text-white shadow-md space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-indigo-100">
              {locale === 'en' ? `Lesson ${currentLesson.id}` : `第 ${currentLesson.id} 课`} ·{' '}
              {t.review.bannerSub}
            </div>
            <h2 className="text-lg font-extrabold mt-0.5">
              {allCriteriaMet ? t.review.bannerMet : t.review.bannerTodo}
            </h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-50">
          <span className="px-2.5 py-1 rounded-full bg-white/15 tabular-nums">
            {t.home.drillsDone} {doneDrills.length}/{currentLesson.drills.length}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/15 tabular-nums">
            {t.review.criteriaTitle} {doneCriteria.length}/{currentLesson.passCriteria.length}
          </span>
        </div>
      </section>

      {poseSummary && (
        <section className="app-card p-4 space-y-2.5 border border-cyan-200 bg-cyan-50/40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-cyan-800">
              <Camera className="w-4 h-4" />
              <span>{locale === 'en' ? 'Latest AI Pose Summary' : '本次 AI 姿态小结'}</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-[11px] font-extrabold tabular-nums">
              {poseSummary.goodRatePct}% {locale === 'en' ? 'Good' : '达标'}
            </span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            {locale === 'en' ? 'Top focus: ' : '主要改进点：'}
            <span className="font-bold text-slate-900">{poseSummary.topIssue}</span>
          </p>
          <button
            type="button"
            onClick={appendPoseSummaryToNotes}
            className="h-8 px-3 rounded-xl bg-cyan-600 text-white text-xs font-bold active:scale-95 transition"
          >
            {locale === 'en' ? 'Save Summary to Notes' : '一键写入训练笔记'}
          </button>
        </section>
      )}

      <DualCoachCard title={t.review.coachTitle} script={coaching.REVIEW_COACHING} />

      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            {t.review.drillsTitle} ({doneDrills.length}/{currentLesson.drills.length})
          </h3>
          <span className="text-[11px] text-slate-500">{t.review.drillsHint}</span>
        </div>

        <div className="app-card divide-y divide-slate-100 overflow-hidden">
          {currentLesson.drills.map((d) => {
            const checked = doneDrills.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => toggleDrill(d.id)}
                className="w-full flex items-center gap-3.5 px-4 py-3.5 text-left active:bg-slate-50 transition"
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
                    className={`text-sm font-bold truncate ${
                      checked ? 'text-slate-900' : 'text-slate-600'
                    }`}
                  >
                    {d.title}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    checked ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {checked ? t.review.statusDone : t.review.statusTodo}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            {t.review.criteriaTitle} ({doneCriteria.length}/{currentLesson.passCriteria.length})
          </h3>
        </div>
        <div className="app-card divide-y divide-slate-100 overflow-hidden">
          {currentLesson.passCriteria.map((c, idx) => {
            const checked = doneCriteria.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleCriteria(idx)}
                className="w-full flex items-center gap-3.5 px-4 py-3.5 text-left active:bg-slate-50 transition"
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
                <span
                  className={`text-sm font-semibold ${
                    checked ? 'text-emerald-700' : 'text-slate-800'
                  }`}
                >
                  {c}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
            <NotebookPen className="w-3.5 h-3.5" />
            <span>{t.review.notesTitle}</span>
          </h3>
          <span
            className={`text-xs text-emerald-600 font-bold transition-opacity ${
              noteSaved ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {t.review.notesSaved}
          </span>
        </div>
        <div className="app-card p-3.5">
          <textarea
            rows={4}
            value={state.notes[currentLesson.id] || ''}
            onChange={(e) => {
              updateNote(currentLesson.id, e.target.value);
              setNoteSaved(true);
            }}
            placeholder={t.review.notesPlaceholder}
            className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none resize-none leading-relaxed"
          />
        </div>
      </section>
    </div>
  );
}
