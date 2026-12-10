import { useState } from 'react';
import { Check, ExternalLink, Play, RotateCcw, WifiOff } from 'lucide-react';
import { useSkatingStore } from '../../store/useSkatingStore';
import { triggerHaptic } from '../../utils/audio';

export function PrepToolkitView() {
  const {
    state,
    t,
    safetyItems,
    warmupVideos,
    toggleSafety,
    checkAllSafety,
    resetSafety,
    startTimerPhase,
  } = useSkatingStore();
  const [videoMode, setVideoMode] = useState<'warmup' | 'stretch'>('warmup');
  const [isOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const activeVid = warmupVideos[videoMode];
  const allChecked = state.safetyChecks.length === safetyItems.length;

  return (
    <div className="space-y-5 animate-pop">
      <div className="flex items-end justify-between pt-2 px-1">
        <div>
          <div className="text-xs font-semibold text-slate-500">{t.toolkit.sub}</div>
          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-slate-900">
            {t.toolkit.title}
          </h1>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-extrabold ${
            allChecked ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
          }`}
        >
          {state.safetyChecks.length}/{safetyItems.length}
        </span>
      </div>

      <section className="rounded-[24px] bg-slate-900 text-white p-4 shadow-[0_10px_28px_rgba(15,23,42,0.16)] space-y-3">
        <div className="grid grid-cols-2 p-1 rounded-xl bg-white/10">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setVideoMode('warmup');
            }}
            className={`py-1.5 rounded-lg text-xs font-bold transition ${
              videoMode === 'warmup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300'
            }`}
          >
            {warmupVideos.warmup.tab}
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setVideoMode('stretch');
            }}
            className={`py-1.5 rounded-lg text-xs font-bold transition ${
              videoMode === 'stretch' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300'
            }`}
          >
            {warmupVideos.stretch.tab}
          </button>
        </div>

        {isOnline ? (
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black">
            <iframe
              className="absolute inset-0 w-full h-full"
              src={`https://www.youtube.com/embed/${activeVid.id}?rel=0`}
              title={activeVid.caption}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-white/5 text-center space-y-2">
            <WifiOff className="w-7 h-7 text-slate-400 mx-auto" />
            <div className="text-sm font-bold text-white">{t.learn.offlineTitle}</div>
            <p className="text-xs text-slate-400">{t.toolkit.offlineDesc}</p>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
          <span className="truncate">{activeVid.caption}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => startTimerPhase(videoMode === 'warmup' ? 'warmup' : 'cooldown')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-400 text-slate-950 font-extrabold active:scale-95 transition"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>5:00</span>
            </button>
            <a
              href={`https://www.youtube.com/watch?v=${activeVid.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-cyan-300 font-bold"
            >
              <span>YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {t.toolkit.checklistTitle}
          </h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetSafety}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 active:opacity-70"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t.toolkit.reset}</span>
            </button>
            {!allChecked && (
              <button
                type="button"
                onClick={checkAllSafety}
                className="text-xs font-bold text-indigo-600 active:opacity-70"
              >
                {t.toolkit.confirmAll}
              </button>
            )}
          </div>
        </div>

        <div className="app-card divide-y divide-slate-100 overflow-hidden">
          {safetyItems.map((item) => {
            const checked = state.safetyChecks.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleSafety(item.id)}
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
                <div>
                  <div
                    className={`text-sm font-bold ${
                      checked ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {item.label}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
