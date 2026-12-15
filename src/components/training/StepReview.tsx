import { useEffect, useState } from 'react';
import { Award, Camera, Check, NotebookPen, Sparkles } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useCoachVoiceStore } from '../../store/CoachVoiceContext';
import { useProgressStore } from '../../store/ProgressContext';
import { generateAiReviewAndFocus } from '../../utils/aiCoachPlanner';
import {
  EMPTY_COACH_MEMORY,
  getActiveWeaknesses,
  getMasteredWeaknesses,
  getWeaknessCatalog,
} from '../../utils/coachMemory';
import { DualCoachCard } from './DualCoachCard';

export function StepReview() {
  const {
    state,
    locale,
    t,
    coaching,
    currentLesson,
    toggleDrill,
    toggleCriteria,
    updateNote,
    applyAiNextFocus,
    resolveWeakness,
    showToast,
  } = useProgressStore();
  const { apiKey } = useCoachVoiceStore();
  const isOnline = useOnlineStatus();
  const [noteSaved, setNoteSaved] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);

  const doneDrills = state.completedDrills[currentLesson.id] || [];
  const doneCriteria = state.completedCriteria[currentLesson.id] || [];
  const allCriteriaMet =
    currentLesson.passCriteria.length > 0 &&
    doneCriteria.length === currentLesson.passCriteria.length;
  const poseSummary = state.poseSummaries?.[currentLesson.id];
  const coachMemory = state.coachMemory || EMPTY_COACH_MEMORY;
  const activeWeaknesses = getActiveWeaknesses(coachMemory);
  const masteredWeaknesses = getMasteredWeaknesses(coachMemory);
  const weaknessCatalog = getWeaknessCatalog(locale);
  const nextFocus = coachMemory.nextSessionFocus;

  useEffect(() => {
    setNoteSaved(false);
  }, [currentLesson.id]);

  const handleRefineWithGemini = async () => {
    if (!apiKey.trim() || !isOnline || aiGenerating) return;
    setAiGenerating(true);
    try {
      const summaryForAi = poseSummary || {
        lessonId: currentLesson.id,
        date: new Date().toISOString().slice(0, 10),
        goodRatePct: allCriteriaMet ? 85 : 65,
        topIssue: locale === 'en' ? 'General balance practice' : '常规平衡与控速练习',
        samples: 10,
      };
      const focus = await generateAiReviewAndFocus({
        apiKey,
        locale,
        childName: state.childProfile?.name,
        lesson: currentLesson,
        summary: summaryForAi,
        memory: coachMemory,
      });
      applyAiNextFocus(focus);
      showToast(
        locale === 'en'
          ? '✨ AI Coach updated next-session focus!'
          : '✨ AI 私教已生成下节课专属重点！'
      );
    } finally {
      setAiGenerating(false);
    }
  };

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

      <section
        data-testid="kid-reward-box"
        className="app-card p-4 border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/70 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl leading-none">🌟</span>
            <div>
              <div className="text-xs font-extrabold text-amber-900">
                {locale === 'en' ? "Today's Sticker Jar" : '宝贝的小红花罐'}
              </div>
              <div className="text-[11px] text-amber-700">
                {locale === 'en'
                  ? 'Show this to your little skater after practice!'
                  : '练完给宝贝看看自己攒下的星星和贴纸吧'}
              </div>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-400/30 text-amber-900 text-sm font-black tabular-nums">
            ⭐ {state.rewardStars || 0}
          </span>
        </div>

        {(state.rewardStickers || []).length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {(state.rewardStickers || []).slice(-6).reverse().map((st) => (
              <div
                key={`${st.id}-${st.date}`}
                className="px-2.5 py-1 rounded-xl bg-white border border-amber-200 shadow-2xs inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800"
              >
                <span className="text-base leading-none">{st.emoji}</span>
                <span className="truncate max-w-[140px]">
                  {locale === 'en' ? st.titleEn : st.titleZh}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-amber-800/80">
            {locale === 'en'
              ? 'Pass a micro-gate or checkpoint in AI Pose Coach to earn stars and stickers!'
              : '在「AI 镜头纠错」每通过一个动作步骤即可攒星星、解锁贴纸！'}
          </p>
        )}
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

      {/* AI Coach Personalized Growth & Next-Session Focus Card (Slot 3) */}
      {(nextFocus || activeWeaknesses.length > 0 || masteredWeaknesses.length > 0) && (
        <section
          data-testid="ai-review-card"
          className="app-card p-4 border border-indigo-200 bg-indigo-50/40 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-900">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>
                {locale === 'en'
                  ? 'AI Coach Growth Report & Next Focus'
                  : 'AI 私教成长复盘与下课重点'}
              </span>
            </div>
            {nextFocus && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  nextFocus.decision === 'advance'
                    ? 'bg-emerald-100 text-emerald-800'
                    : nextFocus.decision === 'consolidate'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-indigo-100 text-indigo-800'
                }`}
              >
                {nextFocus.decision === 'advance'
                  ? locale === 'en'
                    ? 'Ready to Advance'
                    : '达标晋级'
                  : nextFocus.decision === 'consolidate'
                    ? locale === 'en'
                      ? 'Consolidate Once'
                      : '建议巩固 1 次'
                    : locale === 'en'
                      ? 'Advance with Focus'
                      : '带重点晋级'}
              </span>
            )}
          </div>

          {nextFocus && (
            <div className="p-3 rounded-2xl bg-white border border-indigo-100 space-y-1.5">
              <div className="text-xs font-extrabold text-slate-900">{nextFocus.headline}</div>
              <p className="text-xs text-slate-700 leading-relaxed">
                <span className="font-bold text-indigo-700">
                  {locale === 'en' ? 'Child: ' : '宝贝：'}
                </span>
                {nextFocus.childTip}
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                <span className="font-bold text-slate-900">
                  {locale === 'en' ? 'Parent: ' : '家长：'}
                </span>
                {nextFocus.parentTip}
              </p>
            </div>
          )}

          {activeWeaknesses.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-500">
                {locale === 'en' ? 'Tracked Focus Areas' : '持续追踪短板（达标后自动毕业）'}
              </div>
              <div className="space-y-1.5">
                {activeWeaknesses.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200/70"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {weaknessCatalog[w.id].label}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {w.status === 'improving'
                          ? locale === 'en'
                            ? `Improving (${w.goodStreak}/2)`
                            : `改善中 (${w.goodStreak}/2 次即可毕业)`
                          : locale === 'en'
                            ? `Active (${w.lastRatePct}%)`
                            : `待纠正（最近占比 ${w.lastRatePct}%）`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => resolveWeakness(w.id, 'mastered')}
                      className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold active:scale-95"
                    >
                      {locale === 'en' ? 'Solved' : '已攻克'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {masteredWeaknesses.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {masteredWeaknesses.slice(0, 3).map((w) => (
                <span
                  key={w.id}
                  className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold"
                >
                  ⭐ {weaknessCatalog[w.id].shortTag}
                </span>
              ))}
            </div>
          )}

          {apiKey.trim() && isOnline && (
            <button
              type="button"
              disabled={aiGenerating}
              onClick={() => void handleRefineWithGemini()}
              className="w-full h-9 rounded-xl bg-indigo-600 text-white text-xs font-extrabold disabled:opacity-60 active:scale-95 transition"
            >
              {aiGenerating
                ? locale === 'en'
                  ? 'Generating Personalized Focus...'
                  : '正在生成 Gemini 深度复盘…'
                : locale === 'en'
                  ? 'Refine Review with Gemini'
                  : '用 Gemini 生成深度专属复盘'}
            </button>
          )}
        </section>
      )}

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
