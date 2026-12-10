import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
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
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { useSkatingStore } from '../../store/useSkatingStore';
import type { Locale } from '../../types/skating';
import { triggerHaptic } from '../../utils/audio';
import { coachSpeak } from '../../utils/coachVoice';
import { geminiLive } from '../../utils/geminiLive';

interface MetricResult {
  label: string;
  value: string;
  status: 'good' | 'warn' | 'bad';
  hint: string;
}

function calcAngleDeg(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  c: NormalizedLandmark
): number {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const dot = abx * cbx + aby * cby;
  const mag = Math.hypot(abx, aby) * Math.hypot(cbx, cby);
  if (mag < 1e-6) return 180;
  const cos = Math.max(-1, Math.min(1, dot / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

function evaluateSkatingPose(
  landmarks: NormalizedLandmark[],
  locale: Locale
): {
  metrics: MetricResult[];
  summary: string;
  voiceTip: string | null;
} {
  const isEn = locale === 'en';
  const leftVis =
    (landmarks[23]?.visibility ?? 0) +
    (landmarks[25]?.visibility ?? 0) +
    (landmarks[27]?.visibility ?? 0);
  const rightVis =
    (landmarks[24]?.visibility ?? 0) +
    (landmarks[26]?.visibility ?? 0) +
    (landmarks[28]?.visibility ?? 0);
  const useLeft = leftVis >= rightVis;

  const shoulder = landmarks[useLeft ? 11 : 12];
  const wrist = landmarks[useLeft ? 15 : 16];
  const hip = landmarks[useLeft ? 23 : 24];
  const knee = landmarks[useLeft ? 25 : 26];
  const ankle = landmarks[useLeft ? 27 : 28];

  const minVis = Math.min(
    shoulder?.visibility ?? 0,
    hip?.visibility ?? 0,
    knee?.visibility ?? 0,
    ankle?.visibility ?? 0
  );

  if (!shoulder || !hip || !knee || !ankle || minVis < 0.45) {
    return {
      metrics: [
        { label: isEn ? 'Knee Bend' : '膝盖弯曲', value: '--', status: 'warn', hint: isEn ? 'Full body' : '请拍到全身' },
        { label: isEn ? 'Torso Lean' : '躯干前倾', value: '--', status: 'warn', hint: isEn ? 'Full body' : '请拍到全身' },
        { label: isEn ? 'Arm Balance' : '双手平衡', value: '--', status: 'warn', hint: isEn ? 'Full body' : '请拍到全身' },
      ],
      summary: isEn
        ? 'Keep full body (helmet to skates) in frame'
        : '请让宝贝全身（从头盔到轮滑鞋）都在画面中',
      voiceTip: null,
    };
  }

  const kneeAngle = Math.round(calcAngleDeg(hip, knee, ankle));
  let kneeMetric: MetricResult;
  if (kneeAngle > 162) {
    kneeMetric = {
      label: isEn ? 'Knee Bend' : '膝盖弯曲',
      value: `${kneeAngle}°`,
      status: 'bad',
      hint: isEn ? 'Too straight' : '太直了，请蹲低',
    };
  } else if (kneeAngle >= 110) {
    kneeMetric = {
      label: isEn ? 'Knee Bend' : '膝盖弯曲',
      value: `${kneeAngle}°`,
      status: 'good',
      hint: isEn ? 'Great low stance' : '低重心达标',
    };
  } else {
    kneeMetric = {
      label: isEn ? 'Knee Bend' : '膝盖弯曲',
      value: `${kneeAngle}°`,
      status: 'warn',
      hint: isEn ? 'Deep squat' : '蹲得很深，保持平衡',
    };
  }

  const dx = Math.abs(shoulder.x - hip.x);
  const dy = Math.max(0.01, hip.y - shoulder.y);
  const leanDeg = Math.round((Math.atan2(dx, dy) * 180) / Math.PI);
  let torsoMetric: MetricResult;
  if (hip.y <= shoulder.y) {
    torsoMetric = {
      label: isEn ? 'Torso Lean' : '躯干姿态',
      value: '--',
      status: 'warn',
      hint: isEn ? 'Upright view' : '请保持直立视角',
    };
  } else if (leanDeg < 6) {
    torsoMetric = {
      label: isEn ? 'Torso Lean' : '躯干前倾',
      value: `${leanDeg}°`,
      status: 'warn',
      hint: isEn ? 'Lean slightly' : '略直，可微前倾',
    };
  } else if (leanDeg <= 32) {
    torsoMetric = {
      label: isEn ? 'Torso Lean' : '躯干前倾',
      value: `${leanDeg}°`,
      status: 'good',
      hint: isEn ? 'Good forward lean' : '前倾角度标准',
    };
  } else {
    torsoMetric = {
      label: isEn ? 'Torso Lean' : '躯干前倾',
      value: `${leanDeg}°`,
      status: 'bad',
      hint: isEn ? 'Hunched forward' : '弯腰过多，请挺背',
    };
  }

  const wristVis = wrist?.visibility ?? 0;
  let handMetric: MetricResult;
  if (!wrist || wristVis < 0.4) {
    handMetric = {
      label: isEn ? 'Arm Balance' : '双手平衡',
      value: '--',
      status: 'warn',
      hint: isEn ? 'Hands hidden' : '未看清手部',
    };
  } else if (wrist.y < hip.y + 0.04 && wrist.y > shoulder.y - 0.08) {
    handMetric = {
      label: isEn ? 'Arm Balance' : '双手平衡',
      value: isEn ? 'Up' : '已举起',
      status: 'good',
      hint: isEn ? 'Steady balance' : '像端箱子一样稳',
    };
  } else {
    handMetric = {
      label: isEn ? 'Arm Balance' : '双手平衡',
      value: isEn ? 'Low' : '偏低',
      status: 'warn',
      hint: isEn ? 'Hands forward' : '双手前平举保持平衡',
    };
  }

  let summary = isEn
    ? '✅ Great posture! Keep that low stance!'
    : '✅ 姿态很棒！继续保持低重心滑行！';
  let voiceTip: string | null = null;

  if (kneeMetric.status === 'bad') {
    summary = isEn
      ? '⚠️ Knees too straight! Bend low so knees cover toes'
      : '⚠️ 膝盖太直了！容易往后摔，请屈膝蹲低挡住鞋尖';
    voiceTip = isEn
      ? 'Knees are too straight! Bend down so your knees cover your toes!'
      : '宝贝，膝盖太直了！快蹲下去一点，让膝盖挡住鞋尖！';
  } else if (torsoMetric.status === 'bad') {
    summary = isEn
      ? '⚠️ Leaning too far forward — chest up and eyes ahead'
      : '⚠️ 弯腰过多，请抬头看前方 5 米、背部挺直';
    voiceTip = isEn
      ? 'Chest up and look ahead! Don’t hunch over your skates.'
      : '宝贝注意抬头挺胸，不要低头弯腰看脚哦！';
  } else if (handMetric.status === 'warn' && wristVis >= 0.4) {
    summary = isEn
      ? '💡 Hold both hands out in front like carrying a box'
      : '💡 双手可以自然前平举，像端着一个大箱子';
    voiceTip = isEn
      ? 'Hold your hands out in front for steady balance!'
      : '双手往前平举，像端大箱子一样更稳哦！';
  }

  return {
    metrics: [kneeMetric, torsoMetric, handMetric],
    summary,
    voiceTip,
  };
}

export function PoseAnalyzer() {
  const { locale, t, voiceEnabled, geminiStatus, currentLesson } = useSkatingStore();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const lastVoiceTsRef = useRef<number>(0);
  const lastFrameSentTsRef = useRef<number>(0);
  const lastVisualAskTsRef = useRef<number>(0);
  const latestSummaryRef = useRef<string>('');
  const localeRef = useRef<Locale>(locale);
  localeRef.current = locale;

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [aiVoiceOn, setAiVoiceOn] = useState<boolean>(true);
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

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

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
        ? `Lesson: ${currentLesson.title}. MediaPipe metrics: ${metricsDesc}. Look at the live camera frame and give 1–2 encouraging sentences guiding both child and parent right now.`
        : `当前课程：${currentLesson.title}。本地 MediaPipe 检测提示：${metricsDesc}。请结合刚才的实时画面，用 1 到 2 句话同时指导宝贝和家长现在该怎么调整，语气鼓励为主。`;
    geminiLive.askVisualFeedback(prompt);
  }, [captureAndSendFrame, currentLesson.title]);

  const startAnalysis = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCamera();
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
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm'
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

        setStatus('ready');
        if (voiceEnabled) {
          coachSpeak(
            localeRef.current === 'en'
              ? 'Camera is ready! Parent, keep the skater’s full body in frame for live feedback.'
              : '镜头已开启！家长请把宝贝全身拍进画面里，我来实时帮你们看动作。',
            { locale: localeRef.current }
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
              }
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.clearRect(0, 0, w, h);
                const result = landmarker.detectForVideo(vid, performance.now());
                const now = Date.now();

                if (result.landmarks && result.landmarks.length > 0) {
                  const lm = result.landmarks[0];
                  const drawingUtils = new DrawingUtils(ctx);
                  drawingUtils.drawConnectors(lm, PoseLandmarker.POSE_CONNECTIONS, {
                    color: '#22d3ee',
                    lineWidth: 3,
                  });
                  drawingUtils.drawLandmarks(lm, {
                    color: '#f97316',
                    radius: 3.5,
                  });

                  const evaluated = evaluateSkatingPose(lm, localeRef.current);
                  latestSummaryRef.current = `${evaluated.metrics
                    .map((m) => `${m.label}:${m.value}(${m.hint})`)
                    .join(', ')}. ${evaluated.summary}`;

                  setAnalysis({
                    metrics: evaluated.metrics,
                    summary: evaluated.summary,
                  });

                  if (geminiLive.isConnected() && now - lastFrameSentTsRef.current > 2500) {
                    lastFrameSentTsRef.current = now;
                    captureAndSendFrame(vid);
                  }

                  if (voiceEnabled && aiVoiceOn) {
                    if (
                      geminiLive.isConnected() &&
                      now - lastVisualAskTsRef.current > 11000
                    ) {
                      lastVisualAskTsRef.current = now;
                      lastVoiceTsRef.current = now;
                      const prompt =
                        localeRef.current === 'en'
                          ? `Lesson: ${currentLesson.title}. MediaPipe: ${latestSummaryRef.current}. Look at the live frame and give a short, warm tip for both skater and parent.`
                          : `当前课程：${currentLesson.title}。MediaPipe 实时检测：${latestSummaryRef.current}。请结合刚才发给你的实时画面，用简短温暖的教练口吻点评宝贝姿势和家长辅助站位。`;
                      geminiLive.askVisualFeedback(prompt);
                    } else if (
                      !geminiLive.isConnected() &&
                      evaluated.voiceTip &&
                      now - lastVoiceTsRef.current > 6500
                    ) {
                      lastVoiceTsRef.current = now;
                      coachSpeak(evaluated.voiceTip, {
                        interrupt: false,
                        locale: localeRef.current,
                      });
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
      aiVoiceOn,
      captureAndSendFrame,
      currentLesson.title,
      stopCamera,
      t.pose.loadFailed,
      t.pose.needHttps,
      t.pose.permDenied,
      voiceEnabled,
    ]
  );

  useEffect(() => {
    return () => {
      stopCamera();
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
                startAnalysis(next);
              }}
              className="h-8 px-2.5 rounded-full bg-white/15 text-white text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{facingMode === 'environment' ? t.pose.rear : t.pose.front}</span>
            </button>
          )}
        </div>
      </div>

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

        {status === 'idle' && (
          <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center p-5 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
              <Camera className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-white">{t.pose.idleTitle}</div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {geminiStatus === 'connected' ? t.pose.idleSubLive : t.pose.idleSubLocal}
              </p>
            </div>
            <button
              type="button"
              onClick={() => startAnalysis(facingMode)}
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
              onClick={() => startAnalysis(facingMode)}
              className="px-4 py-2 rounded-full bg-white/15 text-white text-xs font-bold active:scale-95 transition"
            >
              {t.pose.retry}
            </button>
          </div>
        )}

        {status === 'ready' && (
          <div className="absolute bottom-2 left-2 right-2 px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-xs text-white text-[11px] font-bold truncate">
            {analysis.summary}
          </div>
        )}
      </div>

      {status === 'ready' && geminiStatus === 'connected' && (
        <button
          type="button"
          onClick={requestVisualFeedbackNow}
          className="w-full h-9 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/30 text-indigo-100 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
        >
          <MessageSquareHeart className="w-3.5 h-3.5 text-cyan-300" />
          <span>{t.pose.askNow}</span>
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
            <div className="text-[10px] opacity-80">{m.label}</div>
            <div className="text-sm font-extrabold tabular-nums mt-0.5">{m.value}</div>
            <div className="text-[10px] opacity-90 truncate mt-0.5">{m.hint}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
