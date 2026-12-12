import { useEffect, useState } from 'react';
import { ChevronDown, ExternalLink, Flame, Pause, Play, RotateCcw, Shield, Timer, WifiOff } from 'lucide-react';
import {
  getOfflineStretchCards,
  getOfflineWarmupCards,
  getToolkitGuides,
} from '../../data/offlineGuides';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useProgressStore } from '../../store/ProgressContext';
import { useTimerStore } from '../../store/TimerContext';
import { triggerHaptic } from '../../utils/audio';

export function PrepToolkitView() {
  const { locale, t, warmupVideos } = useProgressStore();
  const { startTimerPhase } = useTimerStore();
  const isOnline = useOnlineStatus();

  const [guideMode, setGuideMode] = useState<'warmup' | 'stretch'>('warmup');
  const [guidesExpanded, setGuidesExpanded] = useState(false);
  const [swSeconds, setSwSeconds] = useState(0);
  const [swRunning, setSwRunning] = useState(false);

  useEffect(() => {
    if (!swRunning) return;
    const id = window.setInterval(() => {
      setSwSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [swRunning]);

  const swMins = String(Math.floor(swSeconds / 60)).padStart(2, '0');
  const swSecs = String(swSeconds % 60).padStart(2, '0');

  const activeVid = warmupVideos[guideMode];
  const moveCards =
    guideMode === 'warmup' ? getOfflineWarmupCards(locale) : getOfflineStretchCards(locale);
  const guides = getToolkitGuides(locale);

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-[calc(0.85rem+env(safe-area-inset-top,0px))] pb-3 bg-[#F2F2F7] border-b border-black/[0.05]">
        <div className="text-xs font-semibold text-slate-600">
          {locale === 'en'
            ? 'Outdoor Stopwatch · Gear Fit · Safety Guides'
            : '户外实用工具箱 · 秒表 · 护具指南 · 急救速查'}
        </div>
        <h1 className="text-[26px] leading-tight font-extrabold tracking-tight text-slate-900">
          {t.toolkit.title}
        </h1>
      </div>

      {/* Free Outdoor Stopwatch */}
      <section className="app-card p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <Timer className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500">
              {locale === 'en' ? 'Free Stopwatch' : '自由计时秒表'}
            </div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {swMins}:{swSecs}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              setSwRunning((r) => !r);
            }}
            className={`h-9 px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 active:scale-95 transition ${
              swRunning ? 'bg-amber-500 text-white' : 'bg-slate-900 text-white'
            }`}
          >
            {swRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{swRunning ? t.learn.pause : locale === 'en' ? 'Start' : '开始'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setSwRunning(false);
              setSwSeconds(0);
            }}
            className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center active:scale-95"
            aria-label={t.toolkit.reset}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Independent Practical Outdoor Guides (prominent at top) */}
      <section className="space-y-3">
        {guides.map((g) => (
          <div key={g.id} className="app-card p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-indigo-600 shrink-0" />
                <h2 className="text-sm font-extrabold text-slate-900">{g.title}</h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                {g.badge}
              </span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed list-disc list-inside">
              {g.items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {/* Collapsible Warmup & Stretch Offline Cards + Video */}
      <section className="app-card overflow-hidden">
        <button
          type="button"
          onClick={() => setGuidesExpanded((o) => !o)}
          className="w-full p-4 flex items-center justify-between gap-3 text-left active:bg-slate-50 transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-slate-900">
                {locale === 'en' ? 'Warmup & Stretch Reference' : '热身与拉伸参考卡片'}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {locale === 'en' ? 'Offline cards + guided video' : '离线动作卡片 + 跟练视频'}
              </div>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
              guidesExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        {guidesExpanded && (
          <div className="bg-slate-900 text-white p-4 space-y-3">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-white/10">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setGuideMode('warmup');
                }}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${
                  guideMode === 'warmup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300'
                }`}
              >
                {warmupVideos.warmup.tab}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setGuideMode('stretch');
                }}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${
                  guideMode === 'stretch' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300'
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
              <div className="p-4 rounded-2xl bg-white/5 text-center space-y-1.5">
                <WifiOff className="w-6 h-6 text-slate-400 mx-auto" />
                <div className="text-xs font-bold text-white">{t.learn.offlineTitle}</div>
                <p className="text-xs text-slate-300">{t.toolkit.offlineDesc}</p>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
              <span className="truncate">{activeVid.caption}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startTimerPhase(guideMode === 'warmup' ? 'warmup' : 'cooldown')}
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

            <div className="space-y-2 pt-1">
              {moveCards.map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-white/8 space-y-0.5">
                  <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
                    <span>{c.title}</span>
                    <span>{c.duration}</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{c.cue}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
