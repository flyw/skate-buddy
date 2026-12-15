import type { Locale } from '../types/skating';
import type { MicroGate, MicroGateId } from './poseMicroGates';

export const SILENT_WATCH_INTERVAL_MS = 2000;
export const POST_SPEECH_DIGEST_MS = 4500;
export const SAFETY_HAZARD_HOLD_MS = 1500;
export const SAFETY_THROTTLE_MS = 6000;
export const STUCK_INTERVENE_MS = 3500;
export const RELAXED_MODE_MS = 10000;

export type CoachInterventionEvent =
  | 'none'
  | 'safety_alert'
  | 'stuck_coaching'
  | 'encourage_relaxed';

export interface CoachDirectorFrameInput {
  nowMs: number;
  gateId: MicroGateId;
  gateMatched: boolean;
  fullBodyVisible: boolean;
  leanDeg: number | null;
  isStandingGate: boolean;
}

export function shouldSendSilentWatchFrame(nowMs: number, lastSentMs: number): boolean {
  return lastSentMs <= 0 || nowMs - lastSentMs >= SILENT_WATCH_INTERVAL_MS;
}

/**
 * Coordinates when the AI coach speaks vs stays silent so it behaves like a
 * real-time attentive coach:
 * - Never interrupts its own speech or the 4.5s post-speech digestion window.
 * - Fires `safety_alert` after 1.5s continuous backward lean or out-of-frame.
 * - Fires `stuck_coaching` once per gate after 3.5s without passing.
 */
export class CoachInterventionDirector {
  private gateEnteredAtMs = 0;
  private stuckAlertedForGate = false;
  private relaxedEncouragedForGate = false;
  private isCoachSpeaking = false;
  private digestCooldownUntilMs = 0;
  private hazardStartedAtMs: number | null = null;
  private lastSafetyAlertMs = -SAFETY_THROTTLE_MS;

  resetForGate(nowMs: number): void {
    this.gateEnteredAtMs = nowMs;
    this.stuckAlertedForGate = false;
    this.relaxedEncouragedForGate = false;
    this.hazardStartedAtMs = null;
  }

  isRelaxedMode(nowMs: number): boolean {
    return nowMs - this.gateEnteredAtMs >= RELAXED_MODE_MS;
  }

  onSpeakingStateChange(speaking: boolean, nowMs: number): void {
    const wasSpeaking = this.isCoachSpeaking;
    this.isCoachSpeaking = speaking;
    if (wasSpeaking && !speaking) {
      this.digestCooldownUntilMs = Math.max(
        this.digestCooldownUntilMs,
        nowMs + POST_SPEECH_DIGEST_MS
      );
    }
  }

  markCoachSpoke(nowMs: number): void {
    this.digestCooldownUntilMs = Math.max(
      this.digestCooldownUntilMs,
      nowMs + POST_SPEECH_DIGEST_MS
    );
  }

  evaluateFrame(input: CoachDirectorFrameInput): CoachInterventionEvent {
    const { nowMs, gateId, gateMatched, fullBodyVisible, leanDeg, isStandingGate } = input;

    const hasHazard =
      (!fullBodyVisible && gateId !== 'camera_frame') ||
      (isStandingGate && fullBodyVisible && leanDeg !== null && leanDeg < 2);

    if (hasHazard) {
      if (this.hazardStartedAtMs === null) {
        this.hazardStartedAtMs = nowMs;
      }
      const hazardHold = nowMs - this.hazardStartedAtMs;
      if (
        hazardHold >= SAFETY_HAZARD_HOLD_MS &&
        !this.isCoachSpeaking &&
        nowMs - this.lastSafetyAlertMs >= SAFETY_THROTTLE_MS
      ) {
        this.lastSafetyAlertMs = nowMs;
        this.hazardStartedAtMs = null;
        this.markCoachSpoke(nowMs);
        return 'safety_alert';
      }
    } else {
      this.hazardStartedAtMs = null;
    }

    if (this.isCoachSpeaking || nowMs < this.digestCooldownUntilMs) {
      return 'none';
    }

    if (
      !gateMatched &&
      !this.stuckAlertedForGate &&
      nowMs - this.gateEnteredAtMs >= STUCK_INTERVENE_MS
    ) {
      this.stuckAlertedForGate = true;
      this.markCoachSpoke(nowMs);
      return 'stuck_coaching';
    }

    if (
      !gateMatched &&
      !this.relaxedEncouragedForGate &&
      nowMs - this.gateEnteredAtMs >= RELAXED_MODE_MS
    ) {
      this.relaxedEncouragedForGate = true;
      this.markCoachSpoke(nowMs);
      return 'encourage_relaxed';
    }

    return 'none';
  }
}

export interface BuildCoachEventPromptParams {
  event:
    | 'safety_alert'
    | 'stuck_coaching'
    | 'encourage_relaxed'
    | 'gate_passed_transition'
    | 'checkpoint_passed';
  locale: Locale;
  lessonTitle: string;
  checkpointTitle: string;
  childZone: 'left' | 'center' | 'right';
  multiPerson: boolean;
  metricsSummary: string;
  gate?: MicroGate | null;
  nextGate?: MicroGate | null;
  hazardReason?: 'backward_lean' | 'out_of_frame';
}

export function buildCoachEventPrompt(params: BuildCoachEventPromptParams): string {
  const {
    event,
    locale,
    lessonTitle,
    checkpointTitle,
    childZone,
    multiPerson,
    metricsSummary,
    gate,
    nextGate,
    hazardReason,
  } = params;

  const isEn = locale === 'en';
  const zoneText = isEn
    ? childZone === 'left'
      ? 'on the left'
      : childZone === 'right'
        ? 'on the right'
        : 'in the center'
    : childZone === 'left'
      ? '画面左侧'
      : childZone === 'right'
        ? '画面右侧'
        : '画面中间';

  const roleText = gate
    ? isEn
      ? `Current micro-gate (${gate.role}): ${gate.title}.`
      : `当前微步骤（${gate.role === 'mom' ? '妈妈' : gate.role === 'dad' ? '爸爸' : '小朋友'}）：${gate.title}。`
    : '';

  const contextHeader = isEn
    ? `Lesson: ${lessonTitle}. Checkpoint: ${checkpointTitle}. ${roleText} Child is ${zoneText}${multiPerson ? ' (Dad is spotting nearby)' : ''}. MediaPipe (child only): ${metricsSummary}.`
    : `课程：${lessonTitle}，关卡：${checkpointTitle}。${roleText} 5 岁小朋友在${zoneText}${multiPerson ? '（旁边成年人是协助保护的爸爸）' : ''}。MediaPipe（仅小朋友）：${metricsSummary}。`;

  if (event === 'safety_alert') {
    if (isEn) {
      const reason =
        hazardReason === 'out_of_frame'
          ? 'The child stepped out of frame.'
          : 'The child has been leaning backward (<2°) for over 1.5s and risks falling back.';
      return `${contextHeader} URGENT SAFETY CUE: ${reason} Using the continuous video frames you just watched, give 1 short, calm, immediate sentence telling Dad how to spot/steady and the child how to recover.`;
    }
    const reasonZh =
      hazardReason === 'out_of_frame'
        ? '小朋友刚才走出镜头范围了。'
        : '小朋友连续 1.5 秒身体后仰（<2°），有向后坐倒风险。';
    return `${contextHeader} 【安全提醒】${reasonZh}请结合你刚才一直在看的连续画面，用 1 句简短冷静的话立刻提醒爸爸怎么扶腰前带、提醒妈妈或小朋友稳住。`;
  }

  if (event === 'stuck_coaching') {
    if (isEn) {
      return `${contextHeader} STUCK COACHING (3.5s): Based on the continuous video stream you watched over the last few seconds, pinpoint the real root cause (Dad's hand/stance, Mom's framing, or child's posture) in 1 encouraging, concrete sentence.`;
    }
    return `${contextHeader} 【卡点点拨】当前这一步已停留 3.5 秒。请结合你刚才连续观察到的十几秒画面，直接指出真正卡住的原因（爸爸手势/站位、妈妈机位或孩子发力），用 1 句鼓励且具体的话点拨。`;
  }

  if (event === 'encourage_relaxed') {
    if (isEn) {
      return `${contextHeader} ANTI-FRUSTRATION ENCOURAGEMENT (10s+): Praise the 5-year-old's effort first, give a playful metaphor (e.g., little penguin sitting on a tiny stool), and invite Dad to lightly help so the child wins right away—zero criticism, 1 warm sentence.`;
    }
    return `${contextHeader} 【防挫败鼓励模式】5 岁小朋友已经认真尝试 10 秒了。请先表扬小朋友很勇敢、很努力，再用一个童趣比喻（比如“小企鹅坐小板凳”）并邀请爸爸轻扶帮忙，零批评，用 1 句温暖有感染力的话帮他立刻赢一次！`;
  }

  if (event === 'gate_passed_transition') {
    if (isEn) {
      const nextText = nextGate
        ? `Next micro-gate (${nextGate.role}): ${nextGate.title}.`
        : 'Moving to the next step.';
      return `${contextHeader} MICRO-GATE PASSED! ${nextText} Give 1 warm sentence praising what the child/parent just nailed in the video and naturally cueing the next micro-gate.`;
    }
    const nextTextZh = nextGate
      ? `下一步（${nextGate.role === 'mom' ? '妈妈' : nextGate.role === 'dad' ? '爸爸' : '小朋友'}）：${nextGate.title}。`
      : '准备进入下一步。';
    return `${contextHeader} 【微步骤达标】刚才这一步达标了！${nextTextZh}请结合画面用 1 句温暖自然的话夸奖刚做对的地方，并顺势引出下一步该怎么做。`;
  }

  // checkpoint_passed
  if (isEn) {
    return `${contextHeader} CHECKPOINT PASSED! Give 1 enthusiastic, specific celebratory sentence to the 5-year-old and parents referencing what looked solid in the video.`;
  }
  return `${contextHeader} 【本关通关】太棒了！请结合刚才看到的真实画面，用 1 句充满热情的专属表扬祝贺小朋友和爸爸妈妈通关。`;
}
