import { Check, Gamepad2, Play, Sparkles } from 'lucide-react';
import { useProgressStore } from '../../store/ProgressContext';
import { useTimerStore } from '../../store/TimerContext';
import { DualCoachCard } from './DualCoachCard';

export function StepGame() {
  const { state, locale, currentLesson, toggleGameDone } = useProgressStore();
  const { startCustomTimer } = useTimerStore();

  const game = currentLesson.gameDrill;
  const isDone = Boolean(state.completedGames?.[currentLesson.id]);

  if (!game) return null;

  const gameScript = {
    learnerCue: game.rules,
    helperCue: game.parentRole,
    voiceStart:
      locale === 'en'
        ? `Game time! ${game.title}. ${game.rules}`
        : `趣味游戏时间到！${game.title}。${game.rules}`,
  };

  return (
    <div data-testid="step-game-root" className="space-y-4 animate-pop">
      <section className="rounded-[24px] bg-gradient-to-br from-emerald-500 to-teal-600 p-5 text-white shadow-md space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold text-emerald-50">
              <Sparkles className="w-3 h-3" />
              <span>
                {locale === 'en'
                  ? `Application Game · ${game.durationMin} min`
                  : `趣味巩固游戏 · 建议 ${game.durationMin} 分钟`}
              </span>
            </div>
            <h2 className="text-lg font-extrabold leading-snug">{game.title}</h2>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <Gamepad2 className="w-6 h-6" />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => startCustomTimer(game.title, game.durationMin * 60)}
            className="flex-1 h-11 rounded-2xl bg-slate-900 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>
              {locale === 'en'
                ? `Start ${game.durationMin}:00 Game Timer`
                : `开始 ${game.durationMin}:00 游戏计时`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => toggleGameDone(currentLesson.id)}
            className={`h-11 px-4 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition shrink-0 ${
              isDone
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'bg-white/20 text-white border border-white/30'
            }`}
          >
            <Check className="w-4 h-4" strokeWidth={2.8} />
            <span>
              {isDone
                ? locale === 'en'
                  ? 'Played'
                  : '已玩过'
                : locale === 'en'
                  ? 'Check In'
                  : '游戏打卡'}
            </span>
          </button>
        </div>
      </section>

      <section className="app-card p-4 space-y-3">
        <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1">
          <div className="text-xs font-extrabold text-emerald-900">
            {locale === 'en' ? 'How to Play' : '游戏玩法'}
          </div>
          <p className="text-xs text-slate-800 leading-relaxed">{game.rules}</p>
        </div>

        <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-1">
          <div className="text-xs font-extrabold text-indigo-900">
            {locale === 'en' ? 'Parent Role' : '家长配合'}
          </div>
          <p className="text-xs text-slate-800 leading-relaxed">{game.parentRole}</p>
        </div>
      </section>

      <DualCoachCard
        title={locale === 'en' ? 'Game Dual Guidance' : '游戏双人配合指南'}
        script={gameScript}
      />
    </div>
  );
}
