import { ExternalLink, Sparkles, WifiOff } from 'lucide-react';
import { getOfflineStretchCards } from '../../data/offlineGuides';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useProgressStore } from '../../store/ProgressContext';
import { DualCoachCard } from './DualCoachCard';

export function StepCooldown() {
  const { locale, t, warmupVideos, coaching } = useProgressStore();
  const isOnline = useOnlineStatus();

  const stretchVid = warmupVideos.stretch;
  const offlineStretch = getOfflineStretchCards(locale);

  return (
    <div className="space-y-5 animate-pop">
      <DualCoachCard title={t.cooldown.coachTitle} script={coaching.COOLDOWN_COACHING} />

      <section className="app-card p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-extrabold text-slate-900">{t.cooldown.bannerTitle}</div>
          <p className="text-xs text-slate-600 mt-0.5">{t.cooldown.bannerSub}</p>
        </div>
      </section>

      <section className="rounded-[24px] bg-slate-900 text-white p-4 shadow-[0_10px_28px_rgba(15,23,42,0.16)] space-y-3">
        <div className="text-xs font-bold text-cyan-300">{t.cooldown.videoTitle}</div>

        {isOnline ? (
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black">
            <iframe
              className="absolute inset-0 w-full h-full"
              src={`https://www.youtube.com/embed/${stretchVid.id}?rel=0`}
              title={stretchVid.caption}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-white/5 text-center space-y-2">
            <WifiOff className="w-7 h-7 text-slate-400 mx-auto" />
            <div className="text-sm font-bold text-white">{t.learn.offlineTitle}</div>
            <p className="text-xs text-slate-300">{t.cooldown.offlineDesc}</p>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
          <span className="truncate">{stretchVid.caption}</span>
          <a
            href={`https://www.youtube.com/watch?v=${stretchVid.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1 text-cyan-300 font-bold"
          >
            <span>YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* Offline Stretch Guide Cards */}
      <section className="space-y-2">
        <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider px-1">
          {t.cooldown.tipsTitle}
        </h3>
        <div className="app-card divide-y divide-slate-100 overflow-hidden">
          {offlineStretch.map((card) => (
            <div key={card.id} className="p-4 space-y-1">
              <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-slate-900">
                <span>{card.title}</span>
                <span className="text-teal-600 text-xs">{card.duration}</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{card.cue}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
