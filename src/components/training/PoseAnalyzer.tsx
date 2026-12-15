import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  CheckCircle2,
  Eye,
  KeyRound,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  RefreshCw,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DrawingUtils,
  PoseLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { useCoachVoiceStore } from '../../store/CoachVoiceContext';
import { useProgressStore } from '../../store/ProgressContext';
import type { AnimType, L1HotspotId, Locale, StepCheckpoint, WeaknessId } from '../../types/skating';
import {
  playCelebrationFanfare,
  playHalfwaySparkle,
  playPassChime,
  triggerHaptic,
} from '../../utils/audio';
import {
  CoachInterventionDirector,
  buildCoachEventPrompt,
  shouldSendSilentWatchFrame,
} from '../../utils/aiCoachDirector';
import { geminiLive } from '../../utils/geminiLive';
import {
  evaluateSkatingPose,
  HoldToPassTracker,
  PoseAngleSmoother,
  type MetricResult,
} from '../../utils/poseEvaluator';
import {
  buildMicroGatesForCheckpoint,
  evaluateMicroGate,
  type MicroGate,
} from '../../utils/poseMicroGates';
import {
  getOrCreatePoseLandmarker,
  isPoseModelCachedInMemory,
} from '../../utils/poseModelCache';
import { ChildPoseTracker, extractPoseBox } from '../../utils/poseTargetTracker';
import { requestWakeLock, releaseWakeLock } from '../../utils/wakeLock';
import { AiStudioBindPanel } from '../settings/AiStudioBindPanel';
import { BottomSheet } from '../ui/BottomSheet';
import { TechniqueCanvas } from './TechniqueCanvas';

interface PoseAnalyzerProps {
  checkpoints?: StepCheckpoint[];
  activeCheckpointIdx?: number;
  passedCheckpointIds?: string[];
  onSelectCheckpoint?: (idx: number) => void;
  onCheckpointPassed?: (checkpoint: StepCheckpoint) => void;
  onClose?: () => void;
  refAnimType?: AnimType;
  refHotspot?: L1HotspotId;
  refTitle?: string;
  autoStart?: boolean;
}

export function PoseAnalyzer({
  checkpoints = [],
  activeCheckpointIdx = 0,
  passedCheckpointIds = [],
  onSelectCheckpoint,
  onCheckpointPassed,
  onClose,
  refAnimType,
  refHotspot,
  refTitle,
  autoStart = true,
}: PoseAnalyzerProps) {
  const { locale, t, currentLesson, savePoseSummary, awardPracticeReward } = useProgressStore();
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
  const targetTrackerRef = useRef<ChildPoseTracker>(new ChildPoseTracker());
  const directorRef = useRef<CoachInterventionDirector>(new CoachInterventionDirector());
  const latestPosesRef = useRef<NormalizedLandmark[][]>([]);
  const childZoneRef = useRef<'left' | 'center' | 'right'>('center');
  const detectedPoseCountRef = useRef<number>(0);
  const lastUiSyncTsRef = useRef<number>(0);
  const lastSilentFrameTsRef = useRef<number>(0);
  const setupCompletedRef = useRef<boolean>(false);
  const halfwaySparkledRef = useRef<boolean>(false);
  const relaxedAppliedRef = useRef<boolean>(false);
  const latestSummaryRef = useRef<string>('');
  const checkpointPassedLockRef = useRef<boolean>(false);
  const unmountedRef = useRef<boolean>(false);
  const autoStartedRef = useRef<boolean>(false);

  // Session summary accumulators
  const sessionStatsRef = useRef<{
    samples: number;
    goodSamples: number;
    issueCounts: Record<string, number>;
    weaknessCounts: Partial<Record<WeaknessId, number>>;
  }>({ samples: 0, goodSamples: 0, issueCounts: {}, weaknessCounts: {} });

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [aiVoiceOn, setAiVoiceOn] = useState<boolean>(true);
  const [bindSheetOpen, setBindSheetOpen] = useState<boolean>(false);
  const [holdProgress, setHoldProgress] = useState<number>(0);
  const [fullBodyReady, setFullBodyReady] = useState<boolean>(false);
  const [checkpointHint, setCheckpointHint] = useState<string>('');
  const [showParentRescue, setShowParentRescue] = useState<boolean>(false);
  const [refLayout, setRefLayout] = useState<'pip' | 'split' | 'hidden'>('pip');
  const [detectedPoseCount, setDetectedPoseCount] = useState<number>(0);
  const [microGateIdx, setMicroGateIdx] = useState<number>(0);
  const [activeGateMetric, setActiveGateMetric] = useState<string>('--');
  const [micListening, setMicListening] = useState<boolean>(false);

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
  const lockedStepIdx = activeCheckpoint ? activeCheckpoint.stepIdx : null;
  const activeCheckpointRef = useRef<StepCheckpoint | null>(activeCheckpoint);
  activeCheckpointRef.current = activeCheckpoint;
  const onCheckpointPassedRef = useRef(onCheckpointPassed);
  onCheckpointPassedRef.current = onCheckpointPassed;
  const awardPracticeRewardRef = useRef(awardPracticeReward);
  awardPracticeRewardRef.current = awardPracticeReward;

  const microGates = useMemo(
    () =>
      activeCheckpoint
        ? buildMicroGatesForCheckpoint(activeCheckpoint, locale, setupCompletedRef.current)
        : [],
    // Rebuild only when checkpoint identity or locale changes so mid-checkpoint setup completion doesn't shift indices
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeCheckpoint?.id, locale]
  );
  const activeMicroGate = microGates[microGateIdx] ?? null;
  const microGatesRef = useRef<MicroGate[]>(microGates);
  microGatesRef.current = microGates;
  const microGateIdxRef = useRef<number>(microGateIdx);
  microGateIdxRef.current = microGateIdx;
  const activeMicroGateRef = useRef<MicroGate | null>(activeMicroGate);
  activeMicroGateRef.current = activeMicroGate;

  // Reset micro-gate index & rescue timer whenever checkpoint changes
  useEffect(() => {
    checkpointPassedLockRef.current = false;
    setMicroGateIdx(0);
    setShowParentRescue(false);

    if (status !== 'ready' || !activeCheckpoint) return;
    const timer = window.setTimeout(() => {
      setShowParentRescue(true);
    }, 8000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCheckpoint?.id, status]);

  // Subscribe to Gemini Live speaking state so director enforces post-speech digestion cooldown
  useEffect(() => {
    return geminiLive.subscribeSpeaking((speaking) => {
      directorRef.current.onSpeakingStateChange(speaking, performance.now());
    });
  }, []);

  // Reset hold tracker & speak 1-sentence intro whenever the active micro-gate changes
  useEffect(() => {
    const gate = microGates[microGateIdx] ?? null;
    const reqMs = Math.round((gate?.holdSeconds ?? activeCheckpoint?.holdSeconds ?? 1.5) * 1000);
    holdTrackerRef.current = new HoldToPassTracker(reqMs);
    directorRef.current.resetForGate(performance.now());
    halfwaySparkledRef.current = false;
    relaxedAppliedRef.current = false;
    setHoldProgress(0);
    setActiveGateMetric('--');
    setCheckpointHint(gate?.title || activeCheckpoint?.voiceIntro || '');

    if (
      status === 'ready' &&
      gate &&
      voiceEnabledRef.current &&
      aiVoiceOnRef.current &&
      (!geminiLive.isConnected() || microGateIdx === 0)
    ) {
      speakCoachLine(gate.voiceIntro, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCheckpoint?.id, microGateIdx, status]);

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
      weaknessCounts: { ...stats.weaknessCounts },
    });
    sessionStatsRef.current = { samples: 0, goodSamples: 0, issueCounts: {}, weaknessCounts: {} };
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
    geminiLive.stopMicInput(false);
    setMicListening(false);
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
    const srcW = vid.videoWidth > 0 ? vid.videoWidth : 640;
    const srcH = vid.videoHeight > 0 ? vid.videoHeight : 480;
    const maxDim = 768;
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    off.width = Math.max(1, Math.round(srcW * scale));
    off.height = Math.max(1, Math.round(srcH * scale));
    const octx = off.getContext('2d');
    if (!octx) return false;
    octx.drawImage(vid, 0, 0, off.width, off.height);
    const dataUrl = off.toDataURL('image/jpeg', 0.78);
    const base64 = dataUrl.split(',')[1];
    if (!base64) return false;
    return geminiLive.sendVideoFrame(base64);
  }, []);

  const toggleParentMic = useCallback(async () => {
    if (!geminiLive.isConnected()) return;
    triggerHaptic(12);
    if (micListening) {
      geminiLive.stopMicInput(true);
      setMicListening(false);
    } else {
      const ok = await geminiLive.startMicInput();
      setMicListening(ok);
    }
  }, [micListening]);

  const triggerManualCheckpointPass = useCallback(() => {
    const cp = activeCheckpointRef.current;
    if (!cp || checkpointPassedLockRef.current) return;
    const gate = activeMicroGateRef.current;
    if (gate && microGateIdxRef.current < microGatesRef.current.length - 1) {
      if (gate.id === 'parent_spot') {
        setupCompletedRef.current = true;
      }
      playPassChime();
      triggerHaptic(20);
      const nextIdx = microGateIdxRef.current + 1;
      microGateIdxRef.current = nextIdx;
      setMicroGateIdx(nextIdx);
      return;
    }
    checkpointPassedLockRef.current = true;
    playCelebrationFanfare();
    triggerHaptic(35);
    awardPracticeRewardRef.current({
      stars: 3,
      sticker: {
        id: cp.id,
        emoji: '🌟',
        titleZh: cp.title,
        titleEn: cp.title,
        lessonId: currentLessonRef.current.id,
        tier: 'trophy',
      },
    });
    if (voiceEnabledRef.current && aiVoiceOnRef.current) {
      speakCoachLine(cp.voicePass, true);
    }
    onCheckpointPassedRef.current?.(cp);
  }, [speakCoachLine]);

  const startAnalysis = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCamera();
      smootherRef.current.reset();
      targetTrackerRef.current.reset();
      latestPosesRef.current = [];
      detectedPoseCountRef.current = 0;
      setDetectedPoseCount(0);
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
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;

        if (unmountedRef.current) {
          stream.getTracks().forEach((tr) => tr.stop());
          streamRef.current = null;
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        if (!landmarkerRef.current) {
          landmarkerRef.current = await getOrCreatePoseLandmarker();
        }

        if (unmountedRef.current) {
          stopCamera();
          return;
        }

        void requestWakeLock();
        setStatus('ready');
        if (voiceEnabledRef.current && aiVoiceOnRef.current && !activeCheckpointRef.current) {
          speakCoachLine(
            localeRef.current === 'en'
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
                  latestPosesRef.current = result.landmarks;
                  detectedPoseCountRef.current = result.landmarks.length;

                  const trackedTarget = targetTrackerRef.current.select(result.landmarks);
                  childZoneRef.current = trackedTarget.childHorizontalZone;
                  if (trackedTarget.switched) {
                    smootherRef.current.reset();
                    const reqMs = Math.round((activeCheckpointRef.current?.holdSeconds ?? 1.5) * 1000);
                    holdTrackerRef.current = new HoldToPassTracker(reqMs);
                  }

                  const drawPoseTag = (
                    landmarks: NormalizedLandmark[],
                    tag: string,
                    bgColor: string,
                    textColor: string
                  ) => {
                    const box = extractPoseBox(landmarks);
                    const tx = Math.max(44, Math.min(w - 44, box.centerX * w));
                    const ty = Math.max(20, box.headY * h - 22);
                    ctx.save();
                    if (facingMode === 'user') {
                      ctx.translate(tx, ty);
                      ctx.scale(-1, 1);
                      ctx.translate(-tx, -ty);
                    }
                    ctx.font = 'bold 11px Inter, sans-serif';
                    const tw = ctx.measureText(tag).width + 14;
                    ctx.fillStyle = bgColor;
                    ctx.beginPath();
                    ctx.roundRect(tx - tw / 2, ty - 11, tw, 22, 11);
                    ctx.fill();
                    ctx.fillStyle = textColor;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(tag, tx, ty);
                    ctx.restore();
                  };

                  // Draw helper/adult spotter skeletons in muted translucent slate
                  for (const hIdx of trackedTarget.helperIndices) {
                    const hLm = result.landmarks[hIdx];
                    if (!hLm) continue;
                    drawingUtilsRef.current.drawConnectors(hLm, PoseLandmarker.POSE_CONNECTIONS, {
                      color: 'rgba(203, 213, 225, 0.55)',
                      lineWidth: 2,
                    });
                    drawingUtilsRef.current.drawLandmarks(hLm, {
                      color: 'rgba(148, 163, 184, 0.65)',
                      radius: 2.5,
                    });
                    drawPoseTag(
                      hLm,
                      localeRef.current === 'en' ? 'Parent' : '爸爸辅助',
                      'rgba(15, 23, 42, 0.72)',
                      '#cbd5e1'
                    );
                  }

                  const lm = result.landmarks[trackedTarget.childIndex] || result.landmarks[0];
                  drawingUtilsRef.current.drawConnectors(lm, PoseLandmarker.POSE_CONNECTIONS, {
                    color: '#22d3ee',
                    lineWidth: 3,
                  });
                  drawingUtilsRef.current.drawLandmarks(lm, {
                    color: '#f97316',
                    radius: 3.5,
                  });
                  drawPoseTag(
                    lm,
                    localeRef.current === 'en' ? 'Child ★' : '宝贝(已锁定)',
                    '#0891b2',
                    '#ffffff'
                  );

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
                    evaluated.detectedWeaknesses.forEach((wid) => {
                      sessionStatsRef.current.weaknessCounts[wid] =
                        (sessionStatsRef.current.weaknessCounts[wid] || 0) + 1;
                    });
                  }

                  latestSummaryRef.current = `${evaluated.metrics
                    .map((m) => `${m.label}:${m.value}(${m.hint})`)
                    .join(', ')}. ${evaluated.summary}`;

                  // 1. Silent 0.5 FPS background visual stream so Gemini always sees recent motion context
                  if (
                    geminiLive.isConnected() &&
                    shouldSendSilentWatchFrame(now, lastSilentFrameTsRef.current)
                  ) {
                    lastSilentFrameTsRef.current = now;
                    captureAndSendFrame(vid);
                  }

                  // 2. Evaluate active micro-gate sequentially + AI-Native intervention timing
                  const cp = activeCheckpointRef.current;
                  const activeGate = activeMicroGateRef.current;
                  let nextProgress = 0;
                  let cpHint = evaluated.summary;
                  let gateMetric = '--';
                  if (cp && activeGate && !checkpointPassedLockRef.current) {
                    const isRelaxed = directorRef.current.isRelaxedMode(now);
                    if (isRelaxed && !relaxedAppliedRef.current) {
                      relaxedAppliedRef.current = true;
                      holdTrackerRef.current.setRequiredMs(
                        Math.max(600, Math.round(activeGate.holdSeconds * 600))
                      );
                    }
                    const gateRes = evaluateMicroGate(activeGate, {
                      landmarks: lm,
                      evalResult: evaluated,
                      detectedPoseCount: result.landmarks.length,
                      locale: localeRef.current,
                      smoother: smootherRef.current,
                      relaxed: isRelaxed,
                    });
                    cpHint = gateRes.hint;
                    gateMetric = gateRes.metricValue ?? '--';
                    const tracked = holdTrackerRef.current.update(
                      gateRes.status ?? gateRes.matched,
                      now
                    );
                    nextProgress = tracked.progress;

                    if (tracked.progress >= 0.55 && !tracked.passed && !halfwaySparkledRef.current) {
                      halfwaySparkledRef.current = true;
                      playHalfwaySparkle();
                    }

                    if (tracked.passed) {
                      if (activeGate.id === 'parent_spot') {
                        setupCompletedRef.current = true;
                      }
                      if (microGateIdxRef.current < microGatesRef.current.length - 1) {
                        playPassChime();
                        triggerHaptic(20);
                        awardPracticeRewardRef.current({ stars: 1 });
                        const nextIdx = microGateIdxRef.current + 1;
                        const nextGate = microGatesRef.current[nextIdx] ?? null;
                        microGateIdxRef.current = nextIdx;
                        setMicroGateIdx(nextIdx);
                        if (
                          voiceEnabledRef.current &&
                          aiVoiceOnRef.current &&
                          geminiLive.isConnected()
                        ) {
                          captureAndSendFrame(vid);
                          geminiLive.askVisualFeedback(
                            buildCoachEventPrompt({
                              event: 'gate_passed_transition',
                              locale: localeRef.current,
                              lessonTitle: currentLessonRef.current.title,
                              checkpointTitle: cp.title,
                              childZone: childZoneRef.current,
                              multiPerson: detectedPoseCountRef.current > 1,
                              metricsSummary: latestSummaryRef.current,
                              gate: activeGate,
                              nextGate,
                            }),
                            true
                          );
                          directorRef.current.markCoachSpoke(now);
                        }
                      } else {
                        checkpointPassedLockRef.current = true;
                        playCelebrationFanfare();
                        triggerHaptic(35);
                        awardPracticeRewardRef.current({
                          stars: 3,
                          sticker: {
                            id: cp.id,
                            emoji: '🌟',
                            titleZh: cp.title,
                            titleEn: cp.title,
                            lessonId: currentLessonRef.current.id,
                            tier: 'trophy',
                          },
                        });
                        if (voiceEnabledRef.current && aiVoiceOnRef.current) {
                          if (geminiLive.isConnected()) {
                            captureAndSendFrame(vid);
                            geminiLive.askVisualFeedback(
                              buildCoachEventPrompt({
                                event: 'checkpoint_passed',
                                locale: localeRef.current,
                                lessonTitle: currentLessonRef.current.title,
                                checkpointTitle: cp.title,
                                childZone: childZoneRef.current,
                                multiPerson: detectedPoseCountRef.current > 1,
                                metricsSummary: latestSummaryRef.current,
                                gate: activeGate,
                              }),
                              true
                            );
                            directorRef.current.markCoachSpoke(now);
                          } else {
                            speakCoachLine(cp.voicePass, true);
                          }
                        }
                        onCheckpointPassedRef.current?.(cp);
                      }
                    } else {
                      const isStandingGate =
                        activeGate.id === 'knee_bend' ||
                        activeGate.id === 'torso_lean' ||
                        activeGate.id === 'arm_balance' ||
                        activeGate.id === 'core_action';
                      const intervention = directorRef.current.evaluateFrame({
                        nowMs: now,
                        gateId: activeGate.id,
                        gateMatched: gateRes.matched,
                        fullBodyVisible: evaluated.fullBodyVisible,
                        leanDeg: evaluated.leanDeg,
                        isStandingGate,
                      });

                      if (
                        intervention === 'safety_alert' &&
                        voiceEnabledRef.current &&
                        aiVoiceOnRef.current
                      ) {
                        const hazardReason = !evaluated.fullBodyVisible
                          ? 'out_of_frame'
                          : 'backward_lean';
                        if (geminiLive.isConnected()) {
                          captureAndSendFrame(vid);
                          geminiLive.askVisualFeedback(
                            buildCoachEventPrompt({
                              event: 'safety_alert',
                              locale: localeRef.current,
                              lessonTitle: currentLessonRef.current.title,
                              checkpointTitle: cp.title,
                              childZone: childZoneRef.current,
                              multiPerson: detectedPoseCountRef.current > 1,
                              metricsSummary: latestSummaryRef.current,
                              gate: activeGate,
                              hazardReason,
                            }),
                            true
                          );
                        } else {
                          const safetyLine =
                            hazardReason === 'out_of_frame'
                              ? localeRef.current === 'en'
                                ? 'Child stepped out of frame, keep full body inside the view.'
                                : '宝贝走出镜头了，妈妈稍微跟着拍进全身哦。'
                              : localeRef.current === 'en'
                                ? 'Careful leaning back! Dad, gently guide the waist forward.'
                                : '小心别往后仰！爸爸轻扶腰部往前带一点。';
                          speakCoachLine(safetyLine, true);
                        }
                      } else if (
                        intervention === 'stuck_coaching' &&
                        voiceEnabledRef.current &&
                        aiVoiceOnRef.current
                      ) {
                        if (geminiLive.isConnected()) {
                          captureAndSendFrame(vid);
                          geminiLive.askVisualFeedback(
                            buildCoachEventPrompt({
                              event: 'stuck_coaching',
                              locale: localeRef.current,
                              lessonTitle: currentLessonRef.current.title,
                              checkpointTitle: cp.title,
                              childZone: childZoneRef.current,
                              multiPerson: detectedPoseCountRef.current > 1,
                              metricsSummary: latestSummaryRef.current,
                              gate: activeGate,
                            }),
                            false
                          );
                        } else {
                          speakCoachLine(activeGate.voiceFix, false);
                        }
                      } else if (
                        intervention === 'encourage_relaxed' &&
                        voiceEnabledRef.current &&
                        aiVoiceOnRef.current
                      ) {
                        if (geminiLive.isConnected()) {
                          captureAndSendFrame(vid);
                          geminiLive.askVisualFeedback(
                            buildCoachEventPrompt({
                              event: 'encourage_relaxed',
                              locale: localeRef.current,
                              lessonTitle: currentLessonRef.current.title,
                              checkpointTitle: cp.title,
                              childZone: childZoneRef.current,
                              multiPerson: detectedPoseCountRef.current > 1,
                              metricsSummary: latestSummaryRef.current,
                              gate: activeGate,
                            }),
                            false
                          );
                        } else {
                          speakCoachLine(
                            localeRef.current === 'en'
                              ? "You're doing awesome! Pretend to sit on a tiny stool with Dad's help and count to two!"
                              : '宝贝已经很努力啦！假装坐小板凳，爸爸轻轻扶着数到 2 就通关！',
                            false
                          );
                        }
                      }
                    }
                  }

                  // Throttle React UI state updates (~180ms)
                  if (now - lastUiSyncTsRef.current >= 180) {
                    lastUiSyncTsRef.current = now;
                    setFullBodyReady(evaluated.fullBodyVisible);
                    setDetectedPoseCount(result.landmarks.length);
                    setAnalysis({
                      metrics: evaluated.metrics,
                      summary: evaluated.summary,
                    });
                    setHoldProgress(nextProgress);
                    setCheckpointHint(cpHint);
                    setActiveGateMetric(gateMetric);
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

  // Auto-start rear camera on mount so user doesn't need an extra tap
  useEffect(() => {
    unmountedRef.current = false;
    if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      void startAnalysis('environment');
    }
    return () => {
      unmountedRef.current = true;
      stopCamera();
      // Keep the singleton PoseLandmarker warm in memory; do NOT call close()
      landmarkerRef.current = null;
    };
  }, [autoStart, startAnalysis, stopCamera]);

  const content = (
    <div className="fixed inset-0 z-[100] w-full h-[100dvh] max-h-full flex justify-center bg-black overflow-hidden">
      <div
        data-testid="pose-camera-container"
        className="w-full md:max-w-[480px] h-full bg-black flex flex-col overflow-hidden relative select-none"
      >
        {/* Top Compact Camera Bar */}
        <header className="shrink-0 z-20 px-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-2 bg-slate-950 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {onClose && (
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  onClose();
                }}
                className="w-8 h-8 rounded-full bg-white/12 text-white flex items-center justify-center active:scale-90 transition shrink-0"
                aria-label={locale === 'en' ? 'Close AI Lens' : '关闭 AI 镜头'}
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <span className="text-xs font-extrabold text-white truncate">
              {refTitle || (geminiStatus === 'connected' ? t.pose.titleLive : t.pose.titleLocal)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setAiVoiceOn((v) => !v);
              }}
              className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition ${
                aiVoiceOn ? 'bg-cyan-400 text-slate-950' : 'bg-white/15 text-slate-300'
              }`}
              aria-label={aiVoiceOn ? t.pose.voiceOn : t.pose.voiceOff}
            >
              {aiVoiceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {status === 'ready' && (
              <button
                type="button"
                onClick={() => {
                  const next = facingMode === 'environment' ? 'user' : 'environment';
                  setFacingMode(next);
                  void startAnalysis(next);
                }}
                className="w-8 h-8 rounded-full bg-white/15 text-white flex items-center justify-center active:scale-90 transition"
                aria-label={facingMode === 'environment' ? t.pose.rear : t.pose.front}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}

            {status === 'ready' && geminiStatus === 'connected' ? (
              <button
                type="button"
                onClick={() => {
                  void toggleParentMic();
                }}
                className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition ${
                  micListening
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-indigo-500 text-white'
                }`}
                aria-label={
                  micListening
                    ? locale === 'en'
                      ? 'Finish asking coach'
                      : '说完提问'
                    : locale === 'en'
                      ? 'Ask AI coach by voice'
                      : '语音问私教'
                }
                title={
                  micListening
                    ? locale === 'en'
                      ? 'Finish asking coach'
                      : '说完提问'
                    : locale === 'en'
                      ? 'Ask AI coach by voice'
                      : '语音问私教'
                }
              >
                {micListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setBindSheetOpen(true)}
                className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition ${
                  geminiStatus === 'connected'
                    ? 'bg-emerald-500/25 text-emerald-300'
                    : 'bg-white/15 text-cyan-300'
                }`}
                aria-label={t.profile.geminiBind}
                title={t.profile.geminiBind}
              >
                <KeyRound className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Split-Screen Standard Pose Reference */}
        {refAnimType && refLayout === 'split' && (
          <div
            data-testid="pose-ref-split"
            className="shrink-0 h-[34%] w-full relative bg-slate-50 border-b-2 border-cyan-400/70 overflow-hidden"
          >
          <TechniqueCanvas
            animType={refAnimType}
            l1ActiveHotspot={refHotspot || 'knees'}
            lockedStepIdx={lockedStepIdx}
            title={refTitle || ''}
            caption=""
            compact
          />
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/80 text-cyan-300 text-[10px] font-bold pointer-events-none">
            {locale === 'en' ? 'Standard Pose' : '标准动作参考'}
          </span>
          <div className="absolute top-2 right-2 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setRefLayout('pip')}
              className="w-7 h-7 rounded-full bg-slate-900/75 text-white flex items-center justify-center active:scale-90 transition"
              aria-label={locale === 'en' ? 'Switch to PiP' : '切回画中画'}
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setRefLayout('hidden')}
              className="w-7 h-7 rounded-full bg-slate-900/75 text-slate-200 flex items-center justify-center active:scale-90 transition"
              aria-label={locale === 'en' ? 'Hide reference' : '隐藏标准动画'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Camera Viewport (fills remaining height cleanly) */}
      <div className="flex-1 min-h-0 relative bg-black overflow-hidden flex items-center justify-center">
        {refAnimType && refLayout === 'pip' && (
          <div
            data-testid="pose-ref-pip"
            role="button"
            tabIndex={0}
            onClick={() => setRefLayout('split')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setRefLayout('split');
              }
            }}
            aria-label={locale === 'en' ? 'Expand standard pose comparison' : '展开上下分屏对照'}
            className="absolute top-2.5 left-2.5 z-20 w-[120px] h-[88px] rounded-xl overflow-hidden border-2 border-cyan-400/85 shadow-lg bg-slate-50 cursor-pointer active:scale-95 transition"
          >
            <TechniqueCanvas
              animType={refAnimType}
              l1ActiveHotspot={refHotspot || 'knees'}
              lockedStepIdx={lockedStepIdx}
              title={refTitle || ''}
              caption=""
              compact
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setRefLayout('hidden');
              }}
              className="absolute top-1 left-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center"
              aria-label={locale === 'en' ? 'Hide reference' : '隐藏标准动画'}
            >
              <X className="w-3 h-3" />
            </button>
            <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-cyan-300 flex items-center justify-center pointer-events-none">
              <Maximize2 className="w-3 h-3" />
            </span>
          </div>
        )}

        {refAnimType && refLayout === 'hidden' && (
          <button
            type="button"
            onClick={() => setRefLayout('pip')}
            className="absolute top-2.5 left-2.5 z-20 px-2.5 py-1 rounded-full bg-slate-900/80 text-cyan-300 text-[11px] font-bold backdrop-blur-xs inline-flex items-center gap-1 active:scale-95 transition"
          >
            <Eye className="w-3 h-3" />
            <span>{locale === 'en' ? 'Show Demo' : '标准动画'}</span>
          </button>
        )}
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
          onClick={(e) => {
            if (status !== 'ready' || latestPosesRef.current.length <= 1) return;
            const rect = e.currentTarget.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;
            let nx = (e.clientX - rect.left) / rect.width;
            const ny = (e.clientY - rect.top) / rect.height;
            if (facingMode === 'user') nx = 1 - nx;
            const res = targetTrackerRef.current.lockAtNormalizedPoint(
              nx,
              ny,
              latestPosesRef.current
            );
            childZoneRef.current = res.childHorizontalZone;
            smootherRef.current.reset();
            const reqMs = Math.round((activeCheckpointRef.current?.holdSeconds ?? 1.5) * 1000);
            holdTrackerRef.current = new HoldToPassTracker(reqMs);
            triggerHaptic(18);
            setCheckpointHint(
              locale === 'en' ? 'Locked onto selected skater!' : '已点选锁定宝贝骨架！'
            );
          }}
          className={`absolute inset-0 w-full h-full object-cover ${
            status === 'ready' && detectedPoseCount > 1 ? 'cursor-pointer' : 'pointer-events-none'
          } ${facingMode === 'user' ? '-scale-x-100' : ''}`}
        />

        {status === 'ready' && (
          <div className="absolute top-2.5 right-2.5 z-20 flex flex-col items-end gap-1.5">
            {geminiStatus === 'connected' && (
              <div className="px-2.5 py-0.5 rounded-full bg-indigo-500/80 text-white text-[10px] font-bold backdrop-blur-xs flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                <span>{locale === 'en' ? 'AI Watching' : 'AI 观察中'}</span>
              </div>
            )}
            <div
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-xs transition-opacity duration-500 ${
                fullBodyReady
                  ? 'bg-emerald-500/80 text-white opacity-80'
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

            {detectedPoseCount > 1 && (
              <button
                type="button"
                data-testid="switch-pose-target-btn"
                onClick={() => {
                  const res = targetTrackerRef.current.cycleTarget(latestPosesRef.current);
                  childZoneRef.current = res.childHorizontalZone;
                  smootherRef.current.reset();
                  const reqMs = Math.round((activeCheckpointRef.current?.holdSeconds ?? 1.5) * 1000);
                  holdTrackerRef.current = new HoldToPassTracker(reqMs);
                  triggerHaptic(18);
                  setCheckpointHint(
                    locale === 'en'
                      ? 'Switched locked skater target!'
                      : '已切换锁定目标（也可直接点屏幕选娃）'
                  );
                }}
                className="px-2.5 py-1 rounded-full bg-slate-900/80 text-cyan-300 text-[11px] font-extrabold backdrop-blur-xs border border-cyan-400/50 active:scale-95 transition"
              >
                {locale === 'en' ? 'Switch Target' : '切换锁定'}
              </button>
            )}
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
          <div className="absolute inset-0 bg-slate-900/85 flex flex-col items-center justify-center p-5 text-center space-y-2 pb-32">
            <div className="w-8 h-8 rounded-full border-3 border-cyan-400 border-t-transparent animate-spin" />
            <div className="text-xs font-bold text-slate-200">
              {isPoseModelCachedInMemory()
                ? locale === 'en'
                  ? 'Starting camera...'
                  : '正在开启镜头…'
                : locale === 'en'
                  ? 'Starting camera & caching AI model (first time only)...'
                  : '正在开启镜头并缓存 AI 模型（仅首次下载）…'}
            </div>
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

        {/* Bottom Translucent HUD Overlay (Checkpoint + Sequential Micro-Gate Director) */}
        <div className="absolute bottom-0 inset-x-0 z-20 px-3 pt-6 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] bg-gradient-to-t from-black/92 via-black/75 to-transparent space-y-2">
          {activeCheckpoint ? (
            <>
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  {checkpoints.length > 1 && (
                    <div className="flex items-center gap-1 shrink-0">
                      {checkpoints.map((cp, idx) => {
                        const isPassed = passedCheckpointIds.includes(cp.id);
                        const isAct = idx === activeCheckpointIdx;
                        return (
                          <button
                            key={cp.id}
                            type="button"
                            onClick={() => onSelectCheckpoint?.(idx)}
                            className={`w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center transition ${
                              isPassed
                                ? 'bg-emerald-500 text-white'
                                : isAct
                                  ? 'bg-cyan-400 text-slate-950'
                                  : 'bg-white/15 text-slate-300'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <span className="text-xs font-extrabold text-white truncate">
                    {activeCheckpoint.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={triggerManualCheckpointPass}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 active:scale-95 transition shrink-0 ${
                    showParentRescue
                      ? 'bg-emerald-400 text-slate-950 animate-pulse'
                      : 'bg-white/15 text-emerald-300'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>
                    {showParentRescue
                      ? locale === 'en'
                        ? 'Encourage Pass ⭐'
                        : '鼓励通过 ⭐'
                      : locale === 'en'
                        ? 'Parent Pass →'
                        : '家长判过 →'}
                  </span>
                </button>
              </div>

              {microGates.length > 0 && (
                <div
                  data-testid="micro-gate-strip"
                  className="flex items-center gap-1 overflow-x-auto no-scrollbar px-0.5"
                >
                  {microGates.map((gate, idx) => {
                    const done = idx < microGateIdx;
                    const active = idx === microGateIdx;
                    return (
                      <div
                        key={gate.id}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 shrink-0 border transition ${
                          done
                            ? 'bg-emerald-500/25 border-emerald-400/40 text-emerald-200'
                            : active
                              ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow-sm'
                              : 'bg-white/10 border-white/10 text-slate-400'
                        }`}
                      >
                        {done && <CheckCircle2 className="w-2.5 h-2.5 text-emerald-300" />}
                        <span>{gate.shortLabel}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeMicroGate && (
                <div
                  data-testid="active-micro-gate"
                  className="p-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                          activeMicroGate.role === 'mom'
                            ? 'bg-violet-400/25 text-violet-200'
                            : activeMicroGate.role === 'dad'
                              ? 'bg-amber-400/25 text-amber-200'
                              : 'bg-cyan-400/25 text-cyan-200'
                        }`}
                      >
                        {activeMicroGate.role === 'mom'
                          ? locale === 'en'
                            ? 'Mom'
                            : '妈妈'
                          : activeMicroGate.role === 'dad'
                            ? locale === 'en'
                              ? 'Dad'
                              : '爸爸'
                            : locale === 'en'
                              ? 'Child'
                              : '小朋友'}
                      </span>
                      <span className="text-xs font-extrabold text-white truncate">
                        {activeMicroGate.title}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-black/40 text-cyan-300 text-[11px] font-extrabold tabular-nums shrink-0">
                      {activeGateMetric}
                    </span>
                  </div>

                  <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-150"
                      style={{ width: `${Math.round(holdProgress * 100)}%` }}
                    />
                  </div>

                  <div className="text-[11px] text-slate-200 truncate">
                    {checkpointHint || activeMicroGate.voiceIntro}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-[11px] text-slate-200 truncate">
              {analysis.summary}
            </div>
          )}
        </div>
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
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }
  return content;
}
