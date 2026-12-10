import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { DualCoachScript } from '../../data/coaching';
import { useSkatingStore } from '../../store/useSkatingStore';
import { triggerHaptic } from '../../utils/audio';
import { coachSpeak, stopCoachVoice } from '../../utils/coachVoice';

interface DualCoachCardProps {
  title?: string;
  script: DualCoachScript;
}

export function DualCoachCard({ title, script }: DualCoachCardProps) {
  const { locale, t } = useSkatingStore();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSpeaking(false);
    return () => {
      if (speaking) {
        stopCoachVoice();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [script]);

  const handleToggleSpeak = () => {
    triggerHaptic(10);
    if (speaking) {
      stopCoachVoice();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    const fullText =
      locale === 'en'
        ? `Learner: ${script.learnerCue} Helper: ${script.helperCue}`
        : `宝贝这样做：${script.learnerCue} 家长这样帮：${script.helperCue}`;
    coachSpeak(fullText, {
      interrupt: true,
      locale,
      onEnd: () => setSpeaking(false),
    });
  };

  return (
    <section className="app-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-500" />
          <h3 className="text-xs font-extrabold text-slate-900">
            {title || t.learn.coachTitle}
          </h3>
        </div>
        <button
          type="button"
          onClick={handleToggleSpeak}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold active:scale-95 transition ${
            speaking
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
          }`}
        >
          {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span>{speaking ? t.coachCard.stop : t.coachCard.listen}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        <div className="p-3 rounded-2xl bg-cyan-50/80 border border-cyan-200/60 space-y-1">
          <div className="text-[11px] font-extrabold text-cyan-800">{t.coachCard.learner}</div>
          <p className="text-xs text-slate-800 leading-relaxed">{script.learnerCue}</p>
        </div>

        <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/60 space-y-1">
          <div className="text-[11px] font-extrabold text-amber-800">{t.coachCard.helper}</div>
          <p className="text-xs text-slate-800 leading-relaxed">{script.helperCue}</p>
        </div>
      </div>
    </section>
  );
}
