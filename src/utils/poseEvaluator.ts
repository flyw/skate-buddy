import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { CheckpointRuleId, Locale, WeaknessId } from '../types/skating';

export interface MetricResult {
  label: string;
  value: string;
  status: 'good' | 'warn' | 'bad';
  hint: string;
}

export interface PoseEvalResult {
  metrics: MetricResult[];
  summary: string;
  voiceTip: string | null;
  framingHint: string | null;
  fullBodyVisible: boolean;
  kneeAngleDeg: number | null;
  leanDeg: number | null;
  handsUp: boolean;
  detectedWeaknesses: WeaknessId[];
}

export interface CheckpointEvalResult {
  matched: boolean;
  hint: string;
  framingHint: string | null;
}

export function calcAngleDeg(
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

export class PoseAngleSmoother {
  private values = new Map<string, number>();
  private readonly alpha: number;

  constructor(alpha = 0.35) {
    this.alpha = alpha;
  }

  smooth(key: string, next: number): number {
    const prev = this.values.get(key);
    if (prev === undefined) {
      this.values.set(key, next);
      return next;
    }
    const smoothed = prev * (1 - this.alpha) + next * this.alpha;
    this.values.set(key, smoothed);
    return smoothed;
  }

  reset(): void {
    this.values.clear();
  }
}

export class HoldToPassTracker {
  private holdMs = 0;
  private lastTs: number | null = null;
  private missStreakMs = 0;
  private requiredMs: number;
  private readonly wobbleGraceMs: number;

  constructor(requiredMs = 1500, wobbleGraceMs = 400) {
    this.requiredMs = Math.max(400, requiredMs);
    this.wobbleGraceMs = Math.max(0, wobbleGraceMs);
  }

  setRequiredMs(ms: number): void {
    this.requiredMs = Math.max(400, ms);
  }

  update(
    state: boolean | 'matched' | 'close' | 'miss',
    nowMs: number
  ): { progress: number; passed: boolean } {
    if (this.lastTs === null) {
      this.lastTs = nowMs;
      return { progress: 0, passed: false };
    }
    const dt = Math.max(0, Math.min(250, nowMs - this.lastTs));
    this.lastTs = nowMs;

    const normalized =
      typeof state === 'boolean' ? (state ? 'matched' : 'miss') : state;

    if (normalized === 'matched') {
      this.missStreakMs = 0;
      this.holdMs = Math.min(this.requiredMs, this.holdMs + dt);
    } else if (normalized === 'close') {
      // Nearly there: freeze progress without decaying so minor wobble doesn't frustrate
      this.missStreakMs = 0;
    } else {
      this.missStreakMs += dt;
      if (this.missStreakMs > this.wobbleGraceMs) {
        this.holdMs = Math.max(0, this.holdMs - dt * 0.25);
      }
    }

    const progress = Math.min(1, this.holdMs / this.requiredMs);
    return {
      progress,
      passed: this.holdMs >= this.requiredMs,
    };
  }

  reset(): void {
    this.holdMs = 0;
    this.lastTs = null;
    this.missStreakMs = 0;
  }
}

function getLessonFocusTip(lessonId: number, locale: Locale): string | null {
  const isEn = locale === 'en';
  if (lessonId === 1) {
    return isEn
      ? 'Keep knees bent over toes & V-stance steady'
      : '保持屈膝挡鞋尖，稳住低重心';
  }
  if (lessonId >= 5 && lessonId <= 11) {
    return isEn
      ? 'Keep low stance during braking or turns'
      : '刹车与转弯时保持低重心不要起身';
  }
  return null;
}

export function evaluateSkatingPose(
  landmarks: NormalizedLandmark[],
  locale: Locale,
  smoother?: PoseAngleSmoother,
  lessonId = 1
): PoseEvalResult {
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
    const ankleMissing = (ankle?.visibility ?? 0) < 0.45;
    const framingHint = ankleMissing
      ? isEn
        ? 'Step back slightly so both skates are visible in frame'
        : '家长往后退一小步，把宝贝的轮滑鞋也拍进来'
      : isEn
        ? 'Keep full body from helmet to skates in frame'
        : '请让宝贝全身（从头盔到轮滑鞋）都在画面中';

    return {
      metrics: [
        {
          label: isEn ? 'Knee Bend' : '膝盖弯曲',
          value: '--',
          status: 'warn',
          hint: isEn ? 'Full body' : '请拍到全身',
        },
        {
          label: isEn ? 'Torso Lean' : '躯干前倾',
          value: '--',
          status: 'warn',
          hint: isEn ? 'Full body' : '请拍到全身',
        },
        {
          label: isEn ? 'Arm Balance' : '双手平衡',
          value: '--',
          status: 'warn',
          hint: isEn ? 'Full body' : '请拍到全身',
        },
      ],
      summary: framingHint,
      voiceTip: framingHint,
      framingHint,
      fullBodyVisible: false,
      kneeAngleDeg: null,
      leanDeg: null,
      handsUp: false,
      detectedWeaknesses: [],
    };
  }

  const rawKnee = calcAngleDeg(hip, knee, ankle);
  const kneeAngle = Math.round(smoother ? smoother.smooth('knee', rawKnee) : rawKnee);

  let kneeMetric: MetricResult;
  if (kneeAngle > 162) {
    kneeMetric = {
      label: isEn ? 'Knee Bend' : '膝盖弯曲',
      value: `${kneeAngle}°`,
      status: 'bad',
      hint: isEn ? 'Too straight' : '太直了，请蹲低',
    };
  } else if (kneeAngle >= 105) {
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
  const rawLean = (Math.atan2(dx, dy) * 180) / Math.PI;
  const leanDeg = Math.round(smoother ? smoother.smooth('lean', rawLean) : rawLean);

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
  } else if (leanDeg <= 34) {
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
  const handsUp = Boolean(
    wrist && wristVis >= 0.4 && wrist.y < hip.y + 0.04 && wrist.y > shoulder.y - 0.08
  );

  let handMetric: MetricResult;
  if (!wrist || wristVis < 0.4) {
    handMetric = {
      label: isEn ? 'Arm Balance' : '双手平衡',
      value: '--',
      status: 'warn',
      hint: isEn ? 'Hands hidden' : '未看清手部',
    };
  } else if (handsUp) {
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

  const detectedWeaknesses: WeaknessId[] = [];
  if (kneeAngle > 162) {
    detectedWeaknesses.push('straight_knees');
  }
  if (hip.y > shoulder.y) {
    if (leanDeg < 6) detectedWeaknesses.push('upright_torso');
    else if (leanDeg > 34) detectedWeaknesses.push('hunched_back');
  }
  if (wrist && wristVis >= 0.4 && !handsUp) {
    detectedWeaknesses.push('low_hands');
  }

  // Bilateral frontal inward-ankle/knee valgus check
  const lHip = landmarks[23];
  const rHip = landmarks[24];
  const lKnee = landmarks[25];
  const rKnee = landmarks[26];
  const lAnkle = landmarks[27];
  const rAnkle = landmarks[28];
  const bilateralVis =
    lHip &&
    rHip &&
    lKnee &&
    rKnee &&
    lAnkle &&
    rAnkle &&
    Math.min(
      lHip.visibility ?? 0,
      rHip.visibility ?? 0,
      lKnee.visibility ?? 0,
      rKnee.visibility ?? 0,
      lAnkle.visibility ?? 0,
      rAnkle.visibility ?? 0
    ) >= 0.5;
  if (bilateralVis && Math.abs(lHip.x - rHip.x) > 0.08) {
    const midX = (lAnkle.x + rAnkle.x) / 2;
    const leftValgus =
      lAnkle.x < midX
        ? lKnee.x - lAnkle.x > 0.035
        : lAnkle.x - lKnee.x > 0.035;
    const rightValgus =
      rAnkle.x > midX
        ? rAnkle.x - rKnee.x > 0.035
        : rKnee.x - rAnkle.x > 0.035;
    if (leftValgus) detectedWeaknesses.push('left_ankle_in');
    if (rightValgus) detectedWeaknesses.push('right_ankle_in');
  }

  const focusTip = getLessonFocusTip(lessonId, locale);
  let summary = isEn
    ? `✅ Great posture! ${focusTip || 'Keep that low stance!'}`
    : `✅ 姿态很棒！${focusTip || '继续保持低重心滑行！'}`;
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
    framingHint: null,
    fullBodyVisible: true,
    kneeAngleDeg: kneeAngle,
    leanDeg,
    handsUp,
    detectedWeaknesses,
  };
}

export function evaluateCheckpoint(
  ruleId: CheckpointRuleId,
  landmarks: NormalizedLandmark[],
  locale: Locale,
  smoother?: PoseAngleSmoother
): CheckpointEvalResult {
  const isEn = locale === 'en';
  const pose = evaluateSkatingPose(landmarks, locale, smoother);

  if (!pose.fullBodyVisible) {
    return {
      matched: false,
      hint: pose.summary,
      framingHint: pose.framingHint,
    };
  }

  const lHip = landmarks[23];
  const rHip = landmarks[24];
  const lKnee = landmarks[25];
  const rKnee = landmarks[26];
  const lAnkle = landmarks[27];
  const rAnkle = landmarks[28];
  const lWrist = landmarks[15];
  const rWrist = landmarks[16];

  const kneeAngle = pose.kneeAngleDeg ?? 180;
  const leanDeg = pose.leanDeg ?? 0;

  switch (ruleId) {
    case 'kneel_both': {
      // Both knees bent deeply (< 120 deg) and knees close to ankle level
      const kneesLow =
        lKnee && rKnee && lAnkle && rAnkle && Math.abs(lKnee.y - lAnkle.y) < 0.12;
      const matched = kneeAngle < 125 || Boolean(kneesLow);
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Steady kneel! Hold it...'
            : '双膝跪稳啦，保持一下…'
          : isEn
            ? 'Kneel down on the grass with both knees'
            : '双膝跪在草地上，双手扶稳',
        framingHint: null,
      };
    }

    case 'single_knee_up': {
      // One knee clearly higher than the other (y difference > 0.05)
      const kneeDiff = lKnee && rKnee ? Math.abs(lKnee.y - rKnee.y) : 0;
      const matched = kneeDiff > 0.05;
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Great single-knee stance! Keep steady...'
            : '单膝立稳了！继续保持…'
          : isEn
            ? 'Plant one foot flat in front so one knee is up'
            : '抬起一只脚踩实草地，做成单膝跪姿',
        framingHint: null,
      };
    }

    case 'hands_on_thigh_lean': {
      const matched = leanDeg >= 8 && kneeAngle <= 160;
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Good forward press! Rising up...'
            : '重心前压到位，准备借力站起！'
          : isEn
            ? 'Press hands on front thigh and lean weight forward'
            : '双手扶前脚大腿，重心往前压',
        framingHint: null,
      };
    }

    case 'low_v_stance':
    case 'general_low_stance': {
      const matched = kneeAngle >= 105 && kneeAngle <= 160 && leanDeg >= 4 && leanDeg <= 36;
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Golden low stance locked! Hold steady...'
            : '低重心姿态标准！稳住保持…'
          : kneeAngle > 160
            ? isEn
              ? 'Bend knees lower until they cover your toes'
              : '膝盖再蹲低一点，挡住鞋尖'
            : isEn
              ? 'Keep chest up and lean slightly forward'
              : '背部挺直，略微前倾稳住',
        framingHint: null,
      };
    }

    case 'squat_ready': {
      const matched = kneeAngle < 142;
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Good low squat! Hold...'
            : '下蹲降低高度到位，保持…'
          : isEn
            ? 'Squat down lower to protect against falling'
            : '遇失衡先屈膝蹲低，降低高度',
        framingHint: null,
      };
    }

    case 'forward_fall_tuck': {
      const matched = kneeAngle < 135 && leanDeg >= 12;
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Great forward protective tuck!'
            : '向前缓冲姿势很标准！'
          : isEn
            ? 'Lean forward with bent knees & slightly bent arms'
            : '屈膝向前下方倾倒，手臂微弯保护',
        framingHint: null,
      };
    }

    case 'weight_shift_lift': {
      const ankleDiff = lAnkle && rAnkle ? Math.abs(lAnkle.y - rAnkle.y) : 0;
      const matched = kneeAngle <= 162 && ankleDiff > 0.025;
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Clean foot lift! Hold balance...'
            : '单脚抬起稳住啦！保持…'
          : isEn
            ? 'Shift weight to one skate and lift the other foot slightly'
            : '重心压稳一侧，另一只脚垂直轻抬 2-3 厘米',
        framingHint: null,
      };
    }

    case 'hands_on_knees_squat': {
      const handsNearKnees =
        lWrist &&
        rWrist &&
        lKnee &&
        rKnee &&
        lHip &&
        (lWrist.y > lHip.y || rWrist.y > (rHip?.y ?? lHip.y));
      const matched = kneeAngle < 148 && Boolean(handsNearKnees);
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Awesome emergency stop squat!'
            : '急停扶膝下蹲动作达标！'
          : isEn
            ? 'Squat low and place both hands on your knees'
            : '快速下蹲并双手扶住膝盖稳住',
        framingHint: null,
      };
    }

    case 'wide_stance_squat': {
      const spreadX = lAnkle && rAnkle ? Math.abs(lAnkle.x - rAnkle.x) : 0;
      const matched = kneeAngle <= 155 && (spreadX > 0.14 || kneeAngle <= 148);
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Great wide lemon squat! Now squeeze toes in!'
            : '宽距下蹲到位！准备脚尖内扣收拢！'
          : isEn
            ? 'Spread feet slightly wider than shoulders and bend knees'
            : '双脚分开略宽于肩，屈膝蹲低',
        framingHint: null,
      };
    }

    case 'heel_brake_stance': {
      const staggerX = lAnkle && rAnkle ? Math.abs(lAnkle.x - rAnkle.x) : 0;
      const matched =
        kneeAngle <= 152 &&
        leanDeg >= 6 &&
        leanDeg <= 36 &&
        (staggerX > 0.06 || kneeAngle <= 145);
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Solid heel-brake stance! Weight on back leg!'
            : '后跟刹车姿势标准！重心稳坐后脚！'
          : leanDeg < 6
            ? isEn
              ? 'Lean slightly forward—never lean back!'
              : '上身微前倾，千万别向后仰！'
            : isEn
              ? 'Sit weight onto bent back leg and extend brake foot half a step'
              : '后腿深蹲承重，刹车脚向前伸出半步',
        framingHint: null,
      };
    }

    case 'side_push_extend': {
      const lateralSpread = lAnkle && rAnkle ? Math.abs(lAnkle.x - rAnkle.x) : 0;
      const matched = kneeAngle <= 158 && (lateralSpread > 0.12 || leanDeg >= 6);
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Strong side push! Pull skate back in!'
            : '侧后蹬地有力！迅速收脚并拢！'
          : isEn
            ? 'Bend support knee and push other skate out to the side-back'
            : '支撑腿屈膝，另一脚向侧后方蹬出',
        framingHint: null,
      };
    }

    case 'scissor_stance': {
      const staggerX = lAnkle && rAnkle ? Math.abs(lAnkle.x - rAnkle.x) : 0;
      const matched =
        kneeAngle <= 156 &&
        leanDeg >= 4 &&
        leanDeg <= 36 &&
        (staggerX > 0.05 || kneeAngle <= 148);
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Solid scissor stance! Lean knees into the turn!'
            : '剪刀步稳了！双膝向弯内微倾！'
          : isEn
            ? 'Stagger one skate half a boot ahead and bend both knees'
            : '双脚一前一后错开半个鞋位，同时屈膝下蹲',
        framingHint: null,
      };
    }

    case 'single_foot_straight': {
      const ankleDiff = lAnkle && rAnkle ? Math.abs(lAnkle.y - rAnkle.y) : 0;
      const matched = kneeAngle <= 162 && leanDeg <= 28 && ankleDiff > 0.022;
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Clean single-foot balance! Keep ankle upright!'
            : '单脚直滑稳住啦！保持脚踝挺直！'
          : isEn
            ? 'Stack weight over support skate and lift the other foot 1–2 cm'
            : '重心完全压到支撑脚，另一只脚轻抬离地 1–2 厘米',
        framingHint: null,
      };
    }

    case 't_stop_stance': {
      const offsetX = lAnkle && rAnkle ? Math.abs(lAnkle.x - rAnkle.x) : 0;
      const matched =
        kneeAngle <= 156 &&
        leanDeg >= 4 &&
        leanDeg <= 34 &&
        (offsetX > 0.06 || kneeAngle <= 148);
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Great T-stop alignment! 90% weight on front skate!'
            : 'T 刹姿势标准！重心 90% 留在前脚！'
          : isEn
            ? 'Keep 90% weight on bent front leg and place rear skate perpendicular behind heel'
            : '前脚屈膝承重 90%，后脚垂直贴近前脚后跟呈 T 字',
        framingHint: null,
      };
    }

    case 'ready_roll_parallel': {
      const spreadX = lAnkle && rAnkle ? Math.abs(lAnkle.x - rAnkle.x) : 0;
      const matched =
        kneeAngle >= 110 && kneeAngle <= 162 && leanDeg >= 4 && leanDeg <= 34 && spreadX < 0.18;
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Smooth parallel Ready Roll! Keep knees bent!'
            : '双脚平行滑行（Ready Roll）很稳！保持屈膝！'
          : isEn
            ? 'Bring skates parallel hip-width apart and bend knees over toes'
            : '双脚平行并拢约与髋同宽，膝盖弯曲挡住鞋尖',
        framingHint: null,
      };
    }

    case 'a_frame_turn_lean': {
      const spreadX = lAnkle && rAnkle ? Math.abs(lAnkle.x - rAnkle.x) : 0;
      const matched =
        kneeAngle <= 156 && leanDeg >= 5 && (spreadX > 0.13 || kneeAngle <= 148);
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Great wide A-frame turn! Press that outer inside edge!'
            : 'A 字宽站姿转弯标准！压住外侧脚内刃画弧！'
          : isEn
            ? 'Widen skates past shoulders, bend knees, and lean gently into the turn'
            : '双脚分开略宽于肩，深屈膝并向弯道内侧倾斜重心',
        framingHint: null,
      };
    }

    case 'grass_jog_stop': {
      const ankleDiff = lAnkle && rAnkle ? Math.abs(lAnkle.y - rAnkle.y) : 0;
      const staggerX = lAnkle && rAnkle ? Math.abs(lAnkle.x - rAnkle.x) : 0;
      const matched =
        kneeAngle <= 158 &&
        leanDeg >= 5 &&
        (ankleDiff > 0.015 || staggerX > 0.04 || kneeAngle <= 148);
      return {
        matched,
        hint: matched
          ? isEn
            ? 'Great low grass jog-stop! Keep knees soft!'
            : '草地小碎步跑停很稳！保持低重心缓冲！'
          : isEn
            ? 'Keep knees bent and lean slightly forward while taking quick light steps'
            : '保持屈膝微前倾，踩入草地用小碎步缓冲停下',
        framingHint: null,
      };
    }
  }
}
