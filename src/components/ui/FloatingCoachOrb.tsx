import { Headphones, VolumeX } from 'lucide-react';
import { useSkatingStore } from '../../store/useSkatingStore';

export function FloatingCoachOrb() {
  const {
    state,
    t,
    isSessionOpen,
    voiceEnabled,
    isCoachSpeaking,
    geminiStatus,
    replayPageCoach,
    stopCoachSpeaking,
  } = useSkatingStore();

  if (!state.onboardingDone) return null;

  const isLive = geminiStatus === 'connected';
  const bottomPos = isSessionOpen
    ? 'bottom-[calc(9.5rem+env(safe-area-inset-bottom,0px))]'
    : 'bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))]';

  const handlePress = () => {
    if (isCoachSpeaking) {
      stopCoachSpeaking();
    } else {
      replayPageCoach();
    }
  };

  return (
    <div
      className={`fixed ${bottomPos} inset-x-0 z-30 flex justify-center pointer-events-none`}
    >
      <div className="w-full max-w-[440px] px-3 flex justify-end items-center gap-2">
        {isCoachSpeaking && (
          <button
            type="button"
            onClick={stopCoachSpeaking}
            className="pointer-events-auto px-3 py-1.5 rounded-full bg-slate-900/90 backdrop-blur-md text-white text-[11px] font-bold shadow-lg flex items-center gap-1.5 animate-pop active:scale-95 transition"
          >
            <span className="flex items-end gap-0.5 h-3">
              <span className="w-0.5 h-2 bg-cyan-300 rounded-full animate-pulse" />
              <span className="w-0.5 h-3 bg-cyan-400 rounded-full animate-pulse" />
              <span className="w-0.5 h-1.5 bg-cyan-300 rounded-full animate-pulse" />
            </span>
            <span>{t.coachOrb.speaking}</span>
          </button>
        )}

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
              {!voiceEnabled ? t.coachOrb.muted : isLive ? t.coachOrb.live : t.coachOrb.coach}
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}
