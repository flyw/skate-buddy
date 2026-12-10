import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { renderAnimationFrame } from '../../canvas/drawAnimations';
import { useSkatingStore } from '../../store/useSkatingStore';
import type { AnimType, L1HotspotId } from '../../types/skating';
import { triggerHaptic } from '../../utils/audio';

interface TechniqueCanvasProps {
  animType: AnimType;
  l1ActiveHotspot: L1HotspotId;
  lockedStepIdx?: number | null;
  title: string;
  durationBadge?: string;
  caption: string;
}

export function TechniqueCanvas({
  animType,
  l1ActiveHotspot,
  lockedStepIdx = null,
  title,
  durationBadge,
  caption,
}: TechniqueCanvasProps) {
  const { locale, t } = useSkatingStore();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<1.0 | 0.5>(1.0);
  const [phaseText, setPhaseText] = useState<string>(t.learn.animTitleDefault);

  const animTimeRef = useRef(0);
  const lastTsRef = useRef(0);
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  const animTypeRef = useRef(animType);
  const hotspotRef = useRef(l1ActiveHotspot);
  const lockedStepRef = useRef(lockedStepIdx);
  const localeRef = useRef(locale);

  playingRef.current = playing;
  speedRef.current = speed;
  localeRef.current = locale;

  useEffect(() => {
    animTypeRef.current = animType;
    animTimeRef.current = 0;
  }, [animType]);

  useEffect(() => {
    hotspotRef.current = l1ActiveHotspot;
  }, [l1ActiveHotspot]);

  useEffect(() => {
    lockedStepRef.current = lockedStepIdx;
  }, [lockedStepIdx]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);

    let rafId = 0;
    let lastLabel = '';

    const loop = (ts: number) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      const dt = Math.min((ts - lastTsRef.current) / 1000, 0.1);
      lastTsRef.current = ts;

      if (playingRef.current) {
        animTimeRef.current += dt * speedRef.current;
      }

      const rect = wrapper.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nextLabel = renderAnimationFrame({
          ctx,
          w: rect.width,
          h: rect.height,
          type: animTypeRef.current,
          animTime: animTimeRef.current,
          l1ActiveHotspot: hotspotRef.current,
          lockedStepIdx: lockedStepRef.current,
          locale: localeRef.current,
        });
        if (nextLabel !== lastLabel) {
          lastLabel = nextLabel;
          setPhaseText(nextLabel);
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      ro.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
          <span className="text-xs font-bold text-slate-200 truncate">{title}</span>
          {durationBadge && (
            <span className="px-2 py-0.5 rounded-full bg-white/15 text-cyan-300 text-[10px] font-bold shrink-0">
              {durationBadge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setSpeed((s) => (s === 1.0 ? 0.5 : 1.0));
            }}
            className="h-8 px-2.5 rounded-full bg-white/15 text-white text-[11px] font-bold active:scale-95 transition"
          >
            {speed === 0.5 ? t.learn.speedSlow : t.learn.speedNormal}
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              setPlaying((p) => !p);
            }}
            className="w-8 h-8 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center active:scale-90 transition"
            aria-label={playing ? '暂停' : '播放'}
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>
        </div>
      </div>

      <div
        ref={wrapperRef}
        className="relative w-full aspect-[16/10] bg-slate-50 rounded-2xl overflow-hidden"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2 pointer-events-none">
          <span className="px-2.5 py-1 rounded-full bg-slate-900/85 backdrop-blur-xs text-white text-[11px] font-semibold truncate">
            {phaseText}
          </span>
          <span className="px-2 py-1 rounded-full bg-white/95 text-slate-600 text-[10px] font-bold shrink-0">
            {t.learn.cogLegend}
          </span>
        </div>
      </div>

      {caption && (
        <p className="text-xs text-slate-300 leading-relaxed">{caption}</p>
      )}
    </div>
  );
}
