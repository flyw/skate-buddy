import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { renderAnimationFrame } from '../../canvas/drawAnimations';
import { useProgressStore } from '../../store/ProgressContext';
import type { AnimType, L1HotspotId } from '../../types/skating';
import { triggerHaptic } from '../../utils/audio';

interface TechniqueCanvasProps {
  animType: AnimType;
  l1ActiveHotspot: L1HotspotId;
  lockedStepIdx?: number | null;
  title: string;
  durationBadge?: string;
  caption: string;
  compact?: boolean;
  stageCompact?: boolean;
}

const LOOP_CYCLE_SECONDS = 8;

export function TechniqueCanvas({
  animType,
  l1ActiveHotspot,
  lockedStepIdx = null,
  title,
  durationBadge,
  caption,
  compact = false,
  stageCompact = false,
}: TechniqueCanvasProps) {
  const { locale, t } = useProgressStore();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<1.0 | 0.5>(1.0);
  const [phaseText, setPhaseText] = useState<string>(t.learn.animTitleDefault);
  const [scrubSec, setScrubSec] = useState<number>(0);

  const animTimeRef = useRef(0);
  const lastTsRef = useRef(0);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  const animTypeRef = useRef(animType);
  const hotspotRef = useRef(l1ActiveHotspot);
  const lockedStepRef = useRef(lockedStepIdx);
  const localeRef = useRef(locale);
  const lastLabelRef = useRef('');

  playingRef.current = playing;
  speedRef.current = speed;
  localeRef.current = locale;

  const drawSingleFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { w, h } = sizeRef.current;
    if (!ctx || w <= 0 || h <= 0) return;

    const nextLabel = renderAnimationFrame({
      ctx,
      w,
      h,
      type: animTypeRef.current,
      animTime: animTimeRef.current,
      l1ActiveHotspot: hotspotRef.current,
      lockedStepIdx: lockedStepRef.current,
      locale: localeRef.current,
    });
    if (nextLabel !== lastLabelRef.current) {
      lastLabelRef.current = nextLabel;
      setPhaseText(nextLabel);
    }
  }, []);

  useEffect(() => {
    animTypeRef.current = animType;
    animTimeRef.current = 0;
    setScrubSec(0);
    drawSingleFrame();
  }, [animType, drawSingleFrame]);

  useEffect(() => {
    hotspotRef.current = l1ActiveHotspot;
    drawSingleFrame();
  }, [l1ActiveHotspot, drawSingleFrame]);

  useEffect(() => {
    lockedStepRef.current = lockedStepIdx;
    drawSingleFrame();
  }, [lockedStepIdx, drawSingleFrame]);

  // ResizeObserver caches canvas dimensions so rAF never triggers layout thrashing
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      sizeRef.current = { w: rect.width, h: rect.height };
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawSingleFrame();
    };

    resize();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);

    return () => {
      ro.disconnect();
    };
  }, [drawSingleFrame]);

  // Only run rAF when playing and tab is visible
  useEffect(() => {
    if (!playing) {
      drawSingleFrame();
      return;
    }

    let rafId = 0;
    let lastScrubSync = 0;
    lastTsRef.current = 0;

    const loop = (ts: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        lastTsRef.current = 0;
        rafId = window.requestAnimationFrame(loop);
        return;
      }

      if (!lastTsRef.current) lastTsRef.current = ts;
      const dt = Math.min((ts - lastTsRef.current) / 1000, 0.1);
      lastTsRef.current = ts;

      animTimeRef.current += dt * speedRef.current;
      drawSingleFrame();

      if (ts - lastScrubSync > 120) {
        lastScrubSync = ts;
        setScrubSec(animTimeRef.current % LOOP_CYCLE_SECONDS);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [playing, drawSingleFrame]);

  if (compact) {
    return (
      <div ref={wrapperRef} className="relative w-full h-full bg-slate-50 overflow-hidden">
        <canvas ref={canvasRef} className="block w-full h-full" />
        <div className="absolute bottom-1 left-1 right-1 pointer-events-none">
          <span className="inline-block max-w-full px-1.5 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-semibold truncate">
            {phaseText}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={stageCompact ? 'space-y-2' : 'space-y-2.5'}>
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
            className="h-7 px-2.5 rounded-full bg-white/15 text-white text-[11px] font-bold active:scale-95 transition"
          >
            {speed === 0.5 ? t.learn.speedSlow : t.learn.speedNormal}
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              setPlaying((p) => !p);
            }}
            className="w-7 h-7 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center active:scale-90 transition"
            aria-label={
              playing
                ? locale === 'en'
                  ? 'Pause animation'
                  : '暂停动画'
                : locale === 'en'
                  ? 'Play animation'
                  : '播放动画'
            }
          >
            {playing ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
          </button>
        </div>
      </div>

      <div
        ref={wrapperRef}
        className={`relative w-full ${
          stageCompact ? 'aspect-[16/9]' : 'aspect-[16/10]'
        } bg-slate-50 rounded-2xl overflow-hidden`}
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

      {/* Interactive scrubber to freeze & inspect any moment */}
      <div className="flex items-center gap-2 px-1">
        <span className="text-[10px] font-bold text-slate-400 tabular-nums shrink-0">
          {scrubSec.toFixed(1)}s
        </span>
        <input
          type="range"
          min={0}
          max={LOOP_CYCLE_SECONDS}
          step={0.1}
          value={scrubSec}
          aria-label={locale === 'en' ? 'Scrub animation timeline' : '拖动动作时间轴'}
          onChange={(e) => {
            const val = Number(e.target.value);
            setPlaying(false);
            animTimeRef.current = val;
            setScrubSec(val);
            drawSingleFrame();
          }}
          className="flex-1 h-1.5 accent-cyan-400 cursor-pointer"
        />
      </div>

      {!stageCompact && caption && <p className="text-xs text-slate-300 leading-relaxed">{caption}</p>}
    </div>
  );
}
