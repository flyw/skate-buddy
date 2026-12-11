import { FastForward, Headphones, Mic, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useCoachVoiceStore } from '../../store/CoachVoiceContext';
import { useProgressStore } from '../../store/ProgressContext';

export function FloatingCoachOrb() {
  const { state, locale, t, isSessionOpen } = useProgressStore();
  const {
    voiceEnabled,
    coachVerbosity,
    cycleCoachVerbosity,
    isCoachSpeaking,
    currentSubtitle,
    isMicListening,
    startPushToTalk,
    stopPushToTalk,
    geminiStatus,
    replayPageCoach,
    stopCoachSpeaking,
    skipCoachSegment,
  } = useCoachVoiceStore();

  if (!state.onboardingDone) return null;

  const isLive = geminiStatus === 'connected';
  const bottomPos = isSessionOpen
    ? 'bottom-[calc(9.75rem+env(safe-area-inset-bottom,0px))]'
    : 'bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))]';

  const handlePress = () => {
    if (isCoachSpeaking) {
      stopCoachSpeaking();
    } else {
      replayPageCoach();
    }
  };

  const verbosityLabel =
    locale === 'en'
      ? coachVerbosity === 'full'
        ? 'Full'
        : coachVerbosity === 'brief'
          ? 'Brief'
          : 'Muted'
      : coachVerbosity === 'full'
        ? '全量'
        : coachVerbosity === 'brief'
          ? '精简'
          : '静音';

  return (
    <div
      className={`fixed ${bottomPos} inset-x-0 z-30 flex justify-center pointer-events-none`}
    >
      <div className="w-full max-w-[440px] px-3 flex flex-col items-end gap-2">
        {/* Live 1-line Subtitle Pill when Coach is speaking */}
        {isCoachSpeaking && currentSubtitle && (
          <div className="pointer-events-auto w-full rounded-2xl bg-slate-900/92 backdrop-blur-md text-white px-3.5 py-2.5 shadow-xl border border-white/10 flex items-center justify-between gap-2 animate-pop">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex items-end gap-0.5 h-3 shrink-0">
                <span className="w-0.5 h-2 bg-cyan-300 rounded-full animate-pulse" />
                <span className="w-0.5 h-3 bg-cyan-400 rounded-full animate-pulse" />
                <span className="w-0.5 h-1.5 bg-cyan-300 rounded-full animate-pulse" />
              </span>
              <span className="text-xs font-medium text-slate-100 line-clamp-2 leading-snug">
                {currentSubtitle}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={skipCoachSegment}
                className="px-2 py-1 rounded-lg bg-white/15 text-[11px] font-bold text-cyan-300 inline-flex items-center gap-1 active:scale-95"
                aria-label={locale === 'en' ? 'Skip' : '跳过'}
              >
                <FastForward className="w-3 h-3" />
                <span>{locale === 'en' ? 'Skip' : '跳过'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Unified Coach Control Dock */}
        <div className="flex items-center gap-1.5">
          {/* Verbosity 3-mode cycler */}
          <button
            type="button"
            onClick={cycleCoachVerbosity}
            className="pointer-events-auto h-9 px-2.5 rounded-full bg-white/95 backdrop-blur-md shadow-md border border-slate-200/80 text-[11px] font-extrabold text-slate-700 inline-flex items-center gap-1 active:scale-95 transition"
            aria-label={locale === 'en' ? 'Switch coach verbosity' : '切换私教话量'}
          >
            {coachVerbosity === 'muted' ? (
              <VolumeX className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-indigo-600" />
            )}
            <span>{verbosityLabel}</span>
          </button>

          {/* Push-to-Talk for Gemini Live */}
          {isLive && (
            <button
              type="button"
              onPointerDown={() => {
                void startPushToTalk();
              }}
              onPointerUp={stopPushToTalk}
              onPointerCancel={stopPushToTalk}
              onPointerLeave={stopPushToTalk}
              className={`pointer-events-auto h-9 px-3 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 shadow-md border transition active:scale-95 ${
                isMicListening
                  ? 'bg-rose-500 text-white border-rose-400 animate-pulse'
                  : 'bg-slate-900/90 text-cyan-300 border-white/10'
              }`}
              aria-label={locale === 'en' ? 'Hold to ask coach' : '按住问私教'}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>
                {isMicListening
                  ? locale === 'en'
                    ? 'Listening...'
                    : '松开提问'
                  : locale === 'en'
                    ? 'Hold to Ask'
                    : '按住提问'}
              </span>
            </button>
          )}

          {/* Replay shortcut when idle inside session */}
          {!isCoachSpeaking && isSessionOpen && (
            <button
              type="button"
              onClick={replayPageCoach}
              className="pointer-events-auto w-9 h-9 rounded-full bg-white/95 shadow-md border border-slate-200/80 text-slate-700 flex items-center justify-center active:scale-90 transition"
              aria-label={locale === 'en' ? 'Replay coach' : '重听本页'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Main Floating Coach Orb */}
          <button
            type="button"
            onClick={handlePress}
            className="pointer-events-auto relative group active:scale-90 transition"
            aria-label={t.coachOrb.speaking}
          >
            {isCoachSpeaking && (
              <span className="absolute -inset-1.5 rounded-full bg-cyan-400/40 animate-ping pointer-events-none" />
            )}

            <div
              className={`relative w-12 h-12 rounded-full flex items-center justify-center shadow-[0_8px_22px_rgba(15,23,42,0.22)] border-2 border-white transition ${
                !voiceEnabled
                  ? 'bg-slate-400 text-white'
                  : isCoachSpeaking
                    ? 'bg-gradient-to-br from-indigo-600 via-cyan-500 to-teal-400 text-white'
                    : 'bg-gradient-to-br from-slate-900 to-indigo-900 text-white'
              }`}
            >
              {!voiceEnabled ? (
                <VolumeX className="w-5 h-5" />
              ) : isCoachSpeaking ? (
                <div className="flex items-end gap-1 h-4">
                  <span className="w-1 h-2.5 bg-white rounded-full animate-bounce" />
                  <span
                    className="w-1 h-4 bg-cyan-200 rounded-full animate-bounce"
                    style={{ animationDelay: '0.12s' }}
                  />
                  <span
                    className="w-1 h-2 bg-white rounded-full animate-bounce"
                    style={{ animationDelay: '0.24s' }}
                  />
                </div>
              ) : (
                <Headphones className="w-5 h-5 text-cyan-300" />
              )}

              {voiceEnabled && (
                <span
                  className={`absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                    isLive ? 'bg-emerald-500' : 'bg-cyan-400'
                  }`}
                />
              )}

              <span className="absolute -bottom-1.5 px-1.5 py-0.5 rounded-full bg-white text-slate-900 text-[9px] font-extrabold shadow-xs leading-none">
                {!voiceEnabled
                  ? t.coachOrb.muted
                  : isLive
                    ? t.coachOrb.live
                    : t.coachOrb.coach}
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
