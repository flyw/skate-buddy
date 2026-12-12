import { useState } from 'react';
import { ChevronDown, Minimize2, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import { useSkatingStore } from '../../store/useSkatingStore';
import type { TimerPhase } from '../../types/skating';

export function FloatingTimerBar() {
  const { locale } = useSkatingStore();
  const {
    timerPhases,
    timerPhase,
    timerLabel,
    timerTotalSeconds,
    remainingSeconds,
    isTimerRunning,
    isTimerVisible,
    switchTimerPhase,
    toggleTimerRunning,
    resetTimer,
    hideTimer,
  } = useSkatingStore();

  const [minimized, setMinimized] = useState(false);
  const [phaseMenuOpen, setPhaseMenuOpen] = useState(false);

  if (!isTimerVisible) return null;

  const totalSec = Math.max(1, timerTotalSeconds);
  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secs = String(remainingSeconds % 60).padStart(2, '0');
  const pct = Math.min(100, Math.round(((totalSec - remainingSeconds) / totalSec) * 100));

  if (minimized) {
    return (
      <div className="shrink-0 z-30 px-3 py-1.5 bg-[#F2F2F7]/95 border-t border-black/[0.06] flex justify-end">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 text-white shadow-sm active:scale-95 transition"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isTimerRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`}
          />
          <Timer className="w-3.5 h-3.5 text-cyan-300" />
          <span className="text-xs font-extrabold tabular-nums">
            {mins}:{secs}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="shrink-0 z-30 relative px-3 py-2 bg-[#F2F2F7]/95 border-t border-black/[0.06]">
      {/* Phase Switcher Popover opening upward */}
      {phaseMenuOpen && (
        <div className="absolute bottom-full left-3 right-3 mb-1.5 grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-white/10 shadow-xl animate-pop">
          {(['warmup', 'core', 'cooldown'] as TimerPhase[]).map((p) => {
            const active = p === timerPhase;
            return (
              <button
                key={p}
                type="button"
                onClick={() => {
                  switchTimerPhase(p);
                  setPhaseMenuOpen(false);
                }}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold transition ${
                  active ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                {timerPhases[p].label}
              </button>
            );
          })}
        </div>
      )}

      {/* Docked Compact Timer Bar */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 text-white px-3.5 py-2.5 shadow-md flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setPhaseMenuOpen((o) => !o)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/12 text-cyan-300 text-[11px] font-bold active:scale-95 transition shrink-0 max-w-[100px]"
          >
            <span className="truncate">{timerLabel}</span>
            <ChevronDown
              className={`w-3 h-3 shrink-0 transition-transform ${phaseMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <span className="text-xl font-extrabold tracking-tight tabular-nums">
            {mins}:{secs}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleTimerRunning}
            className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-90 transition ${
              isTimerRunning ? 'bg-amber-500 text-white' : 'bg-cyan-400 text-slate-950'
            }`}
            aria-label={
              isTimerRunning
                ? locale === 'en'
                  ? 'Pause timer'
                  : '暂停计时'
                : locale === 'en'
                  ? 'Resume timer'
                  : '继续计时'
            }
          >
            {isTimerRunning ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={resetTimer}
            className="w-8 h-8 rounded-full bg-white/10 text-slate-200 flex items-center justify-center active:scale-90 transition"
            aria-label={locale === 'en' ? 'Reset timer' : '重置计时'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPhaseMenuOpen(false);
              setMinimized(true);
            }}
            className="w-8 h-8 rounded-full bg-white/10 text-slate-200 flex items-center justify-center active:scale-90 transition"
            aria-label={locale === 'en' ? 'Minimize timer' : '最小化计时条'}
            title={locale === 'en' ? 'Minimize to corner pill' : '收起为角落胶囊'}
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPhaseMenuOpen(false);
              hideTimer();
            }}
            className="w-8 h-8 rounded-full bg-white/10 text-slate-300 flex items-center justify-center active:scale-90 transition"
            aria-label={locale === 'en' ? 'Close timer' : '关闭计时器'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="absolute bottom-0 inset-x-0 h-[2.5px] bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-indigo-400 to-cyan-400 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
