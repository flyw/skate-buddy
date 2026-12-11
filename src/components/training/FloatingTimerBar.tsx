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
    isSessionOpen,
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

  // Position right above the bottom dock (in session) or above BottomNav (in tabs)
  const bottomOffsetClass = isSessionOpen
    ? 'bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))]'
    : 'bottom-[calc(4rem+env(safe-area-inset-bottom,0px))]';

  if (minimized) {
    return (
      <div
        className={`fixed ${bottomOffsetClass} inset-x-0 z-40 flex justify-center pointer-events-none`}
      >
        <div className="w-full max-w-[440px] px-4 flex justify-end">
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-slate-900/92 backdrop-blur-xl text-white shadow-[0_8px_24px_rgba(15,23,42,0.28)] border border-white/10 active:scale-95 transition"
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
      </div>
    );
  }

  return (
    <div
      className={`fixed ${bottomOffsetClass} inset-x-0 z-40 flex justify-center pointer-events-none`}
    >
      <div className="w-full max-w-[440px] px-3 space-y-1.5">
        {/* Optional Phase Switcher Popover */}
        {phaseMenuOpen && (
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-white/10 shadow-xl animate-pop">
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
                    active
                      ? 'bg-cyan-400 text-slate-950'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {timerPhases[p].label}
                </button>
              );
            })}
          </div>
        )}

        {/* Compact Non-blocking Floating Timer Bar */}
        <div className="pointer-events-auto relative overflow-hidden rounded-2xl bg-slate-900/92 backdrop-blur-xl text-white px-3.5 py-2.5 shadow-[0_10px_30px_rgba(15,23,42,0.28)] border border-white/10 flex items-center justify-between gap-2">
          {/* Left: Phase Pill + Countdown */}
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

          {/* Right: Compact Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleTimerRunning}
              className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-90 transition ${
                isTimerRunning
                  ? 'bg-amber-500 text-white'
                  : 'bg-cyan-400 text-slate-950'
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

          {/* Bottom 2px Progress Hairline */}
          <div className="absolute bottom-0 inset-x-0 h-[2.5px] bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-indigo-400 to-cyan-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
