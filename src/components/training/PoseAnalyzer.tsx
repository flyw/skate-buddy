import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  KeyRound,
  MessageSquareHeart,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DrawingUtils,
  FilesetResolver,
  PoseLandmarker,
} from '@mediapipe/tasks-vision';
import { useCoachVoiceStore } from '../../store/CoachVoiceContext';
import { useProgressStore } from '../../store/ProgressContext';
import type { Locale, StepCheckpoint } from '../../types/skating';
import { playPassChime, triggerHaptic } from '../../utils/audio';
import { geminiLive } from '../../utils/geminiLive';
import {
  evaluateCheckpoint,
  evaluateSkatingPose,
  HoldToPassTracker,
  PoseAngleSmoother,
  type MetricResult,
} from '../../utils/poseEvaluator';
import { requestWakeLock, releaseWakeLock } from '../../utils/wakeLock';
import { AiStudioBindPanel } from '../settings/AiStudioBindPanel';
import { BottomSheet } from '../ui/BottomSheet';

interface PoseAnalyzerProps {
  checkpoints?: StepCheckpoint[];
  activeCheckpointIdx?: number;
  onCheckpointPassed?: (checkpoint: StepCheckpoint) => void;
}

export function PoseAnalyzer({
  checkpoints = [],
  activeCheckpointIdx = 0,
  onCheckpointPassed,
}: PoseAnalyzerProps) {
  const { locale, t, currentLesson, savePoseSummary } = useProgressStore();
  const { voiceEnabled, geminiStatus, speakCoachLine } = useCoachVoiceStore();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const drawingUtilsRef = useRef<DrawingUtils | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);

  const smootherRef = useRef<PoseAngleSmoother>(new PoseAngleSmoother(0.35));
  const holdTrackerRef = useRef<HoldToPassTracker>(new HoldToPassTracker(1500));
  const lastUiSyncTsRef = useRef<number>(0);
  const lastVoiceTsRef = useRef<number>(0);
  const lastFrameSentTsRef = useRef<number>(0);
  const lastVisualAskTsRef = useRef<number>(0);
  const latestSummaryRef = useRef<string>('');
  const checkpointPassedLockRef = useRef<boolean>(false);

  // Session summary accumulators
  const sessionStatsRef = useRef<{
    samples: number;
    goodSamples: number;
    issueCounts: Record<string, number>;
  }>({ samples: 0, goodSamples: 0, issueCounts: {} });

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [aiVoiceOn, setAiVoiceOn] = useState<boolean>(true);
  const [bindSheetOpen, setBindSheetOpen] = useState<boolean>(false);
  const [holdProgress, setHoldProgress] = useState<number>(0);
  const [fullBodyReady, setFullBodyReady] = useState<boolean>(false);
  const [checkpointHint, setCheckpointHint] = useState<string>('');
  const [showParentRescue, setShowParentRescue] = useState<boolean>(false);

  const [analysis, setAnalysis] = useState<{
    metrics: MetricResult[];
    summary: string;
  }>({
    metrics: [
      { label: t.pose.metrics.knee, value: '--', status: 'warn', hint: t.pose.wait },
      { label: t.pose.metrics.torso, value: '--', status: 'warn', hint: t.pose.wait },
      { label: t.pose.metrics.hands, value: '--', status: 'warn', hint: t.pose.wait },
    ],
    summary: t.pose.fullBodyHint,
  });

  // Keep refs synced so detectLoop never reads stale closures
  const localeRef = useRef<Locale>(locale);
  localeRef.current = locale;
  const aiVoiceOnRef = useRef<boolean>(aiVoiceOn);
  aiVoiceOnRef.current = aiVoiceOn;
  const voiceEnabledRef = useRef<boolean>(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const currentLessonRef = useRef(currentLesson);
  currentLessonRef.current = currentLesson;
  const activeCheckpoint = checkpoints[activeCheckpointIdx] || null;
  const activeCheckpointRef = useRef<StepCheckpoint | null>(activeCheckpoint);
  activeCheckpointRef.current = activeCheckpoint;
  const onCheckpointPassedRef = useRef(onCheckpointPassed);
  onCheckpointPassedRef.current = onCheckpointPassed;

  // Reset hold tracker & rescue timer whenever checkpoint changes
  useEffect(() => {
    checkpointPassedLockRef.current = false;
    const reqMs = Math.round((activeCheckpoint?.holdSeconds ?? 1.5) * 1000);
    holdTrackerRef.current = new HoldToPassTracker(reqMs);
    setHoldProgress(0);
    setShowParentRescue(false);
    setCheckpointHint(activeCheckpoint?.voiceIntro || '');

    if (status === 'ready' && activeCheckpoint && voiceEnabledRef.current && aiVoiceOnRef.current) {
      speakCoachLine(activeCheckpoint.voiceIntro, true);
    }

    if (status !== 'ready' || !activeCheckpoint) return;
    const timer = window.setTimeout(() => {
      setShowParentRescue(true);
    }, 8000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCheckpoint?.id, status]);

  const flushSessionSummary = useCallback(() => {
    const stats = sessionStatsRef.current;
    if (stats.samples < 3) return;
    const goodRatePct = Math.round((stats.goodSamples / stats.samples) * 100);
    let topIssue = localeRef.current === 'en' ? 'None — steady stance!' : '无明显问题，姿态稳健！';
    let maxCount = 0;
    Object.entries(stats.issueCounts).forEach(([issue, count]) => {
      if (count > maxCount) {
        maxCount = count;
        topIssue = issue;
      }
    });
    savePoseSummary({
      lessonId: currentLessonRef.current.id,
      date: new Date().toISOString().slice(0, 10),
      goodRatePct,
      topIssue,
      samples: stats.samples,
    });
    sessionStatsRef.current = { samples: 0, goodSamples: 0, issueCounts: {} };
  }, [savePoseSummary]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    drawingUtilsRef.current = null;
    flushSessionSummary();
    void releaseWakeLock();
  }, [flushSessionSummary]);

  const captureAndSendFrame = useCallback((vid: HTMLVideoElement): boolean => {
    if (!geminiLive.isConnected()) return false;
    if (!captureCanvasRef.current) {
      captureCanvasRef.current = document.createElement('canvas');
    }
    const off = captureCanvasRef.current;
    const targetW = 384;
    const ratio = vid.videoHeight > 0 ? vid.videoHeight / vid.videoWidth : 0.75;
    off.width = targetW;
    off.height = Math.round(targetW * ratio);
    const octx = off.getContext('2d');
    if (!octx) return false;
    octx.drawImage(vid, 0, 0, off.width, off.height);
    const dataUrl = off.toDataURL('image/jpeg', 0.55);
    const base64 = dataUrl.split(',')[1];
    if (!base64) return false;
    return geminiLive.sendVideoFrame(base64);
  }, []);

  const requestVisualFeedbackNow = useCallback(() => {
    const vid = videoRef.current;
    if (!vid || !geminiLive.isConnected()) return;
    triggerHaptic(10);
    captureAndSendFrame(vid);
    const metricsDesc = latestSummaryRef.current || 'Practicing basic stance & glide';
    const prompt =
      localeRef.current === 'en'
        ? `Lesson: ${currentLessonRef.current.title}. MediaPipe metrics: ${metricsDesc}. Look at the live camera frame and give 1–2 encouraging sentences guiding both child and parent right now.`
        : `当前课程：${currentLessonRef.current.title}。本地 MediaPipe 检测提示：${metricsDesc}。请结合刚才的实时画面，用 1 到 2 句话同时指导宝贝和家长现在该怎么调整，语气鼓励为主。`;
    geminiLive.askVisualFeedback(prompt);
  }, [captureAndSendFrame]);

  const triggerManualCheckpointPass = useCallback(() => {
    const cp = activeCheckpointRef.current;
    if (!cp || checkpointPassedLockRef.current) return;
    checkpointPassedLockRef.current = true;
    playPassChime();
    triggerHaptic(35);
    if (voiceEnabledRef.current && aiVoiceOnRef.current) {
      speakCoachLine(cp.voicePass, true);
    }
    onCheckpointPassedRef.current?.(cp);
  }, [speakCoachLine]);

  const startAnalysis = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCamera();
      smootherRef.current.reset();
      setStatus('loading');
      setErrorMsg('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus('error');
        setErrorMsg(t.pose.needHttps);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        if (!landmarkerRef.current) {
          const vision = await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm'
          );
          landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numPoses: 1,
          });
        }

        void requestWakeLock();
        setStatus('ready');
        if (voiceEnabledRef.current && aiVoiceOnRef.current) {
          const cp = activeCheckpointRef.current;
          speakCoachLine(
            cp
              ? cp.voiceIntro
              : localeRef.current === 'en'
                ? 'Camera is ready! Keep the skater in frame for live feedback.'
                : '镜头已开启！把宝贝拍进画面里，我来实时看动作。',
            true
          );
        }

        let lastVideoTime = -1;
        const detectLoop = () => {
          const vid = videoRef.current;
          const canvas = canvasRef.current;
          const landmarker = landmarkerRef.current;
          if (!vid || !canvas || !landmarker || !streamRef.current) return;

          if (vid.readyState >= 2 && vid.currentTime !== lastVideoTime) {
            lastVideoTime = vid.currentTime;
            const w = vid.videoWidth;
            const h = vid.videoHeight;
            if (w > 0 && h > 0) {
              if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
                drawingUtilsRef.current = null;
              }
              const ctx = canvas.getContext('2d');
              if (ctx) {
                if (!drawingUtilsRef.current) {
                  drawingUtilsRef.current = new DrawingUtils(ctx);
                }
                ctx.clearRect(0, 0, w, h);
                const result = landmarker.detectForVideo(vid, performance.now());
                const now = Date.now();

                if (result.landmarks && result.landmarks.length > 0) {
                  const lm = result.landmarks[0];
                  drawingUtilsRef.current.drawConnectors(lm, PoseLandmarker.POSE_CONNECTIONS, {
                    color: '#22d3ee',
                    lineWidth: 3,
                  });
                  drawingUtilsRef.current.drawLandmarks(lm, {
                    color: '#f97316',
                    radius: 3.5,
                  });

                  const evaluated = evaluateSkatingPose(
                    lm,
                    localeRef.current,
                    smootherRef.current,
                    currentLessonRef.current.id
                  );

                  // Accumulate session stats
                  if (evaluated.fullBodyVisible) {
                    sessionStatsRef.current.samples += 1;
                    const kneeGood = evaluated.metrics[0]?.status === 'good';
                    if (kneeGood) {
                      sessionStatsRef.current.goodSamples += 1;
                    } else if (evaluated.metrics[0]) {
                      const k = `${evaluated.metrics[0].label}: ${evaluated.metrics[0].hint}`;
                      sessionStatsRef.current.issueCounts[k] =
                        (sessionStatsRef.current.issueCounts[k] || 0) + 1;
                    }
                  }

                  latestSummaryRef.current = `${evaluated.metrics
                    .map((m) => `${m.label}:${m.value}(${m.hint})`)
                    .join(', ')}. ${evaluated.summary}`;

                  // Evaluate active micro-step checkpoint
                  const cp = activeCheckpointRef.current;
                  let nextProgress = 0;
                  let cpHint = evaluated.summary;
                  if (cp && !checkpointPassedLockRef.current) {
                    const cpRes = evaluateCheckpoint(
                      cp.ruleId,
                      lm,
                      localeRef.current,
                      smootherRef.current
                    );
                    cpHint = cpRes.hint;
                    const tracked = holdTrackerRef.current.update(cpRes.matched, now);
                    nextProgress = tracked.progress;
                    if (tracked.passed) {
                      checkpointPassedLockRef.current = true;
                      playPassChime();
                      triggerHaptic(35);
                      if (voiceEnabledRef.current && aiVoiceOnRef.current) {
                        speakCoachLine(cp.voicePass, true);
                      }
                      onCheckpointPassedRef.current?.(cp);
                    }
                  }

                  // Throttle React UI state updates (~180ms)
                  if (now - lastUiSyncTsRef.current >= 180) {
                    lastUiSyncTsRef.current = now;
                    setFullBodyReady(evaluated.fullBodyVisible);
                    setAnalysis({
                      metrics: evaluated.metrics,
                      summary: evaluated.summary,
                    });
                    setHoldProgress(nextProgress);
                    setCheckpointHint(cpHint);
                  }

                  if (geminiLive.isConnected() && now - lastFrameSentTsRef.current > 2500) {
                    lastFrameSentTsRef.current = now;
                    captureAndSendFrame(vid);
                  }

                  if (voiceEnabledRef.current && aiVoiceOnRef.current) {
                    if (
                      geminiLive.isConnected() &&
                      now - lastVisualAskTsRef.current > 11000
                    ) {
                      lastVisualAskTsRef.current = now;
                      lastVoiceTsRef.current = now;
                      const prompt =
                        localeRef.current === 'en'
                          ? `Lesson: ${currentLessonRef.current.title}. Checkpoint: ${cp?.title || 'stance'}. MediaPipe: ${latestSummaryRef.current}. Give a short, warm tip for skater and parent.`
                          : `当前课程：${currentLessonRef.current.title}，当前步骤：${cp?.title || '基础站姿'}。MediaPipe 实时检测：${latestSummaryRef.current}。请结合画面用 1 句话点评宝贝和家长站位。`;
                      geminiLive.askVisualFeedback(prompt);
                    } else if (
                      !geminiLive.isConnected() &&
                      (evaluated.voiceTip || cp?.voiceFix) &&
                      now - lastVoiceTsRef.current > 6500
                    ) {
                      lastVoiceTsRef.current = now;
                      const msg = cp && !evaluated.framingHint ? cp.voiceFix : evaluated.voiceTip;
                      if (msg) {
                        speakCoachLine(msg, false);
                      }
                    }
                  }
                }
              }
            }
          }

          rafRef.current = window.requestAnimationFrame(detectLoop);
        };

        rafRef.current = window.requestAnimationFrame(detectLoop);
      } catch (err) {
        stopCamera();
        setStatus('error');
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? t.pose.permDenied
            : t.pose.loadFailed;
        setErrorMsg(msg);
      }
    },
    [
      captureAndSendFrame,
      speakCoachLine,
      stopCamera,
      t.pose.loadFailed,
      t.pose.needHttps,
      t.pose.permDenied,
    ]
  );

  // Clean up camera AND MediaPipe WebGL/WASM model on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      try {
        landmarkerRef.current?.close();
      } catch {
        // Ignore close errors
      }
      landmarkerRef.current = null;
    };
  }, [stopCamera]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 min-w-0">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {geminiStatus === 'connected' ? t.pose.titleLive : t.pose.titleLocal}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setAiVoiceOn((v) => !v);
            }}
            className={`h-8 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition ${
              aiVoiceOn ? 'bg-cyan-400 text-slate-950' : 'bg-white/15 text-slate-300'
            }`}
          >
            {aiVoiceOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{aiVoiceOn ? t.pose.voiceOn : t.pose.voiceOff}</span>
          </button>

          {status === 'ready' && (
            <button
              type="button"
              onClick={() => {
                const next = facingMode === 'environment' ? 'user' : 'environment';
                setFacingMode(next);
                void startAnalysis(next);
              }}
              className="h-8 px-2.5 rounded-full bg-white/15 text-white text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{facingMode === 'environment' ? t.pose.rear : t.pose.front}</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Checkpoint Hold-to-Pass HUD */}
      {activeCheckpoint && (
        <div className="p-3 rounded-2xl bg-white/10 border border-white/10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-white truncate">
              {activeCheckpoint.title}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-cyan-400/20 text-cyan-200 text-[11px] font-bold shrink-0">
              {activeCheckpoint.cameraAngle === 'side'
                ? locale === 'en'
                  ? 'Side View'
                  : '侧面拍摄'
                : locale === 'en'
                  ? 'Front View'
                  : '正面拍摄'}
            </span>
          </div>
          <div className="text-[11px] text-slate-200 leading-snug">
            {checkpointHint || activeCheckpoint.passRule}
          </div>
          <div className="h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-150"
              style={{ width: `${Math.round(holdProgress * 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[11px] text-slate-300 tabular-nums">
              {locale === 'en' ? 'Hold Steady' : '达标充能'}: {Math.round(holdProgress * 100)}%
            </span>
            <button
              type="button"
              onClick={triggerManualCheckpointPass}
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95 transition ${
                showParentRescue
                  ? 'bg-emerald-400 text-slate-950 animate-pulse'
                  : 'bg-white/15 text-emerald-300'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? 'Parent Pass →' : '家长判过 →'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Clean Camera View (no rigid silhouette box — natural voice framing + subtle badge) */}
      <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-black flex items-center justify-center">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover ${
            facingMode === 'user' ? '-scale-x-100' : ''
          }`}
        />
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
            facingMode === 'user' ? '-scale-x-100' : ''
          }`}
        />

        {status === 'ready' && (
          <div
            className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-xs transition-opacity duration-500 ${
              fullBodyReady
                ? 'bg-emerald-500/80 text-white opacity-75'
                : 'bg-amber-500/90 text-slate-950 opacity-100'
            }`}
          >
            {fullBodyReady
              ? locale === 'en'
                ? 'Full Body ✓'
                : '全身入画 ✓'
              : locale === 'en'
                ? 'Step back slightly'
                : '退半步拍全身'}
          </div>
        )}

        {status === 'idle' && (
          <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center p-5 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
              <Camera className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-white">{t.pose.idleTitle}</div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {geminiStatus === 'connected' ? t.pose.idleSubLive : t.pose.idleSubLocal}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void startAnalysis(facingMode)}
              className="px-5 py-2.5 rounded-full bg-cyan-400 text-slate-950 text-xs font-extrabold active:scale-95 transition shadow-lg"
            >
              {t.pose.startBtn}
            </button>
          </div>
        )}

        {status === 'loading' && (
          <div className="absolute inset-0 bg-slate-900/85 flex flex-col items-center justify-center p-5 text-center space-y-2">
            <div className="w-8 h-8 rounded-full border-3 border-cyan-400 border-t-transparent animate-spin" />
            <div className="text-xs font-bold text-slate-200">{t.pose.loading}</div>
          </div>
        )}

        {status === 'error' && (
          <div className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center p-5 text-center space-y-3">
            <ShieldAlert className="w-8 h-8 text-amber-400" />
            <div className="text-xs text-slate-200 leading-relaxed max-w-[260px]">
              {errorMsg}
            </div>
            <button
              type="button"
              onClick={() => void startAnalysis(facingMode)}
              className="px-4 py-2 rounded-full bg-white/15 text-white text-xs font-bold active:scale-95 transition"
            >
              {t.pose.retry}
            </button>
          </div>
        )}

        {status === 'ready' && (
          <div className="absolute bottom-2 left-2 right-2 px-3 py-1.5 rounded-xl bg-slate-950/85 backdrop-blur-xs text-white text-xs font-bold truncate">
            {analysis.summary}
          </div>
        )}
      </div>

      {status === 'ready' && geminiStatus === 'connected' && (
        <button
          type="button"
          onClick={requestVisualFeedbackNow}
          className="w-full h-10 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/30 text-indigo-100 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
        >
          <MessageSquareHeart className="w-4 h-4 text-cyan-300" />
          <span>{t.pose.askNow}</span>
        </button>
      )}

      {geminiStatus !== 'connected' && (
        <button
          type="button"
          onClick={() => setBindSheetOpen(true)}
          className="w-full h-9 rounded-xl bg-white/10 hover:bg-white/15 text-cyan-200 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>
            {locale === 'en'
              ? 'Bind AI Studio Key for Live Coach Vision'
              : '绑定 AI Studio Key 解锁真人视觉点评'}
          </span>
        </button>
      )}

      <div className="grid grid-cols-3 gap-2">
        {analysis.metrics.map((m) => (
          <div
            key={m.label}
            className={`p-2.5 rounded-xl border text-center ${
              m.status === 'good'
                ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                : m.status === 'bad'
                  ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                  : 'bg-white/10 border-white/10 text-slate-200'
            }`}
          >
            <div className="text-[11px] opacity-85">{m.label}</div>
            <div className="text-sm font-extrabold tabular-nums mt-0.5">{m.value}</div>
            <div className="text-[11px] opacity-90 truncate mt-0.5">{m.hint}</div>
          </div>
        ))}
      </div>

      <BottomSheet
        open={bindSheetOpen}
        onClose={() => setBindSheetOpen(false)}
        title={t.profile.bindSheetTitle}
        subtitle={t.profile.bindSheetSub}
      >
        <AiStudioBindPanel onBound={() => setBindSheetOpen(false)} />
      </BottomSheet>
    </div>
  );
}
