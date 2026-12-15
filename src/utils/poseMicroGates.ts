import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { CheckpointRuleId, Locale, StepCheckpoint } from '../types/skating';
import {
  evaluateCheckpoint,
  type PoseAngleSmoother,
  type PoseEvalResult,
} from './poseEvaluator';

export type MicroGateId =
  | 'camera_frame'
  | 'parent_spot'
  | 'knee_bend'
  | 'torso_lean'
  | 'arm_balance'
  | 'core_action';

export type MicroGateRole = 'mom' | 'dad' | 'child';

export interface MicroGate {
  id: MicroGateId;
  role: MicroGateRole;
  shortLabel: string;
  title: string;
  holdSeconds: number;
  voiceIntro: string;
  voicePass: string;
  voiceFix: string;
  checkpointRuleId?: CheckpointRuleId;
}

export interface MicroGateEvalContext {
  landmarks: NormalizedLandmark[];
  evalResult: PoseEvalResult;
  detectedPoseCount: number;
  locale: Locale;
  smoother?: PoseAngleSmoother;
  relaxed?: boolean;
}

export interface MicroGateEvalResult {
  matched: boolean;
  status?: 'matched' | 'close' | 'miss';
  hint: string;
  metricValue?: string;
}

const GROUND_OR_KNEEL_RULES = new Set<CheckpointRuleId>([
  'kneel_both',
  'single_knee_up',
  'hands_on_thigh_lean',
  'squat_ready',
  'forward_fall_tuck',
  'hands_on_knees_squat',
]);

function buildGateCopy(
  id: Exclude<MicroGateId, 'core_action'>,
  locale: Locale
): Omit<MicroGate, 'id' | 'checkpointRuleId'> {
  const zh = locale === 'zh';
  switch (id) {
    case 'camera_frame':
      return {
        role: 'mom',
        shortLabel: zh ? '机位' : 'Frame',
        title: zh ? '妈妈退后到 2 米，拍进孩子全身' : 'Mom: step back ~2m for full body',
        holdSeconds: 0.8,
        voiceIntro: zh
          ? '第一步，请妈妈退后到两米左右，把小朋友从头到轮滑鞋完整拍进画面。'
          : 'Step one: Mom, step back about two meters so the full body and skates fit in frame.',
        voicePass: zh ? '机位很好，全身都在画面里了！' : 'Great framing, full body is in view!',
        voiceFix: zh
          ? '请妈妈再退后一点或把手机稍微压低，让轮滑鞋和头顶都完整入镜。'
          : 'Step back slightly or tilt the phone down so both head and skates are visible.',
      };
    case 'parent_spot':
      return {
        role: 'dad',
        shortLabel: zh ? '搀扶' : 'Spot',
        title: zh ? '爸爸站到孩子斜侧方，轻扶腰部或手肘' : 'Dad: stand to the side, lightly spot',
        holdSeconds: 1.0,
        voiceIntro: zh
          ? '请爸爸站到小朋友斜侧方，轻扶腰部或手肘保护，不要挡住正面镜头。'
          : 'Dad, step to the side to lightly spot the waist or elbow without blocking the camera.',
        voicePass: zh ? '保护位置很好，我们开始看孩子动作！' : 'Great spotting position, ready for the child!',
        voiceFix: zh
          ? '请爸爸站到小朋友侧面，保持镜头能看清小朋友全身。'
          : 'Move to the side of the child so the camera keeps a clear view of their full body.',
      };
    case 'knee_bend':
      return {
        role: 'child',
        shortLabel: zh ? '屈膝' : 'Knees',
        title: zh ? '小朋友双膝微弯，像坐小板凳一样蹲低一点' : 'Child: bend both knees slightly',
        holdSeconds: 1.0,
        voiceIntro: zh
          ? '现在看小朋友的膝盖，双脚与肩同宽，轻轻弯膝盖，像坐小板凳。'
          : 'Now knees: feet shoulder-width apart, bend both knees like sitting on a low stool.',
        voicePass: zh ? '屈膝高度达标了！' : 'Knee bend looks great!',
        voiceFix: zh
          ? '膝盖再弯一点点，重心降下来更稳哦。'
          : 'Bend the knees a little deeper to lower your center of gravity.',
      };
    case 'torso_lean':
      return {
        role: 'child',
        shortLabel: zh ? '前倾' : 'Lean',
        title: zh ? '上身微微前倾，重心压到前脚掌，不要后仰' : 'Child: lean torso slightly forward',
        holdSeconds: 1.0,
        voiceIntro: zh
          ? '膝盖保持弯着，上身轻轻向前倾，肚子微微收紧，千万别往后仰。'
          : 'Keep knees bent and lean the chest slightly forward over the toes, not backward.',
        voicePass: zh ? '前倾重心非常稳！' : 'Forward lean balance is locked in!',
        voiceFix: zh
          ? '上身往前倾一点，爸爸可以轻扶腰部帮他找前倾感觉。'
          : 'Lean slightly more forward; Dad can lightly guide the waist to help.',
      };
    case 'arm_balance':
      return {
        role: 'child',
        shortLabel: zh ? '双臂' : 'Arms',
        title: zh ? '双手前伸到胸前或斜前方保持平衡' : 'Child: hold arms forward for balance',
        holdSeconds: 0.9,
        voiceIntro: zh
          ? '双手向前平举在胸前高度，像端着小方向盘一样保持平衡。'
          : 'Bring both arms up in front at chest level to balance like holding a small steering wheel.',
        voicePass: zh ? '手臂平衡姿势太棒了！' : 'Arm balance looks super steady!',
        voiceFix: zh
          ? '双手抬高一点放到胸前，帮身体稳住平衡。'
          : 'Lift both hands up in front of the chest for balance.',
      };
  }
}

/**
 * Build the ordered list of micro-gates for a step checkpoint.
 * - Setup gates (`camera_frame`, `parent_spot`) are skipped once completed in the session.
 * - Ground/kneel/fall checkpoints skip standing posture gates (`knee_bend`, `torso_lean`, `arm_balance`)
 *   and go straight to `core_action`.
 */
export function buildMicroGatesForCheckpoint(
  cp: StepCheckpoint,
  locale: Locale,
  skipSetupGates = false
): MicroGate[] {
  const gates: MicroGate[] = [];

  if (!skipSetupGates) {
    gates.push({ id: 'camera_frame', ...buildGateCopy('camera_frame', locale) });
    gates.push({ id: 'parent_spot', ...buildGateCopy('parent_spot', locale) });
  }

  if (!GROUND_OR_KNEEL_RULES.has(cp.ruleId)) {
    gates.push({ id: 'knee_bend', ...buildGateCopy('knee_bend', locale) });
    gates.push({ id: 'torso_lean', ...buildGateCopy('torso_lean', locale) });
    gates.push({ id: 'arm_balance', ...buildGateCopy('arm_balance', locale) });
  }

  const zh = locale === 'zh';
  gates.push({
    id: 'core_action',
    role: 'child',
    shortLabel: zh ? '达标' : 'Goal',
    title: cp.title,
    holdSeconds: cp.holdSeconds,
    voiceIntro: cp.voiceIntro,
    voicePass: cp.voicePass,
    voiceFix: cp.voiceFix,
    checkpointRuleId: cp.ruleId,
  });

  return gates;
}

/**
 * Evaluate a single active micro-gate against the current pose frame.
 */
export function evaluateMicroGate(
  gate: MicroGate,
  ctx: MicroGateEvalContext
): MicroGateEvalResult {
  const { landmarks, evalResult, detectedPoseCount, locale, smoother } = ctx;
  const zh = locale === 'zh';

  if (gate.id === 'camera_frame') {
    if (evalResult.fullBodyVisible) {
      return {
        matched: true,
        status: 'matched',
        hint: gate.voicePass,
        metricValue: zh ? '全身入镜' : 'Full body',
      };
    }
    return {
      matched: false,
      status: 'miss',
      hint: evalResult.framingHint || gate.voiceFix,
      metricValue: zh ? '调整机位' : 'Adjust',
    };
  }

  if (gate.id === 'parent_spot') {
    if (!evalResult.fullBodyVisible) {
      return {
        matched: false,
        status: 'miss',
        hint: evalResult.framingHint || (zh ? '保持孩子全身在画面中' : 'Keep child full body in frame'),
        metricValue: zh ? '待入镜' : 'Framing',
      };
    }
    // Pass if child is cleanly visible alone or alongside parent (<= 2+ poses without occlusion)
    if (detectedPoseCount >= 1) {
      return {
        matched: true,
        status: 'matched',
        hint: gate.voicePass,
        metricValue: detectedPoseCount >= 2 ? (zh ? '双人同框' : 'Spotting') : (zh ? '已就位' : 'Ready'),
      };
    }
    return {
      matched: false,
      status: 'miss',
      hint: gate.voiceFix,
      metricValue: zh ? '等待就位' : 'Waiting',
    };
  }

  if (!evalResult.fullBodyVisible) {
    return {
      matched: false,
      status: 'miss',
      hint: evalResult.framingHint || (zh ? '请保持全身入镜' : 'Keep full body visible'),
      metricValue: '--',
    };
  }

  if (gate.id === 'knee_bend') {
    const knee = evalResult.kneeAngleDeg;
    if (knee == null) {
      return {
        matched: false,
        status: 'miss',
        hint: zh ? '侧身或正面露清楚双腿膝盖' : 'Keep both knees clearly visible',
        metricValue: '--',
      };
    }
    const minDeg = ctx.relaxed ? 90 : 95;
    const maxDeg = ctx.relaxed ? 172 : 165;
    const matched = knee >= minDeg && knee <= maxDeg;
    const isClose = !matched && knee >= 85 && knee <= 174;
    return {
      matched,
      status: matched ? 'matched' : isClose ? 'close' : 'miss',
      hint: matched
        ? gate.voicePass
        : isClose
          ? zh
            ? '就差一点点，膝盖再弯一点！'
            : 'Almost there, bend knees just a bit more!'
          : gate.voiceFix,
      metricValue: `${Math.round(knee)}°`,
    };
  }

  if (gate.id === 'torso_lean') {
    const lean = evalResult.leanDeg;
    if (lean == null) {
      return {
        matched: false,
        status: 'miss',
        hint: zh ? '请把肩膀和髋部完整露在画面中' : 'Keep shoulders and hips visible',
        metricValue: '--',
      };
    }
    const minLean = ctx.relaxed ? 2 : 4;
    const maxLean = ctx.relaxed ? 45 : 42;
    const matched = lean >= minLean && lean <= maxLean;
    const isClose = !matched && lean >= 1.5 && lean <= 48;
    return {
      matched,
      status: matched ? 'matched' : isClose ? 'close' : 'miss',
      hint: matched
        ? gate.voicePass
        : isClose
          ? zh
            ? '很接近了，上身再往前探一点点！'
            : 'So close, lean chest forward just a tiny bit!'
          : gate.voiceFix,
      metricValue: `${Math.round(lean)}°`,
    };
  }

  if (gate.id === 'arm_balance') {
    const matched = evalResult.handsUp;
    return {
      matched,
      status: matched ? 'matched' : 'miss',
      hint: matched ? gate.voicePass : gate.voiceFix,
      metricValue: matched ? (zh ? '已前举' : 'Up') : (zh ? '偏低' : 'Low'),
    };
  }

  // core_action
  const ruleId = gate.checkpointRuleId ?? 'general_low_stance';
  const cpRes = evaluateCheckpoint(ruleId, landmarks, locale, smoother);
  const closeRelaxed =
    !cpRes.matched &&
    Boolean(ctx.relaxed) &&
    evalResult.fullBodyVisible &&
    (evalResult.kneeAngleDeg ?? 180) <= 170;
  return {
    matched: cpRes.matched,
    status: cpRes.matched ? 'matched' : closeRelaxed ? 'close' : 'miss',
    hint: cpRes.matched ? gate.voicePass : cpRes.framingHint || cpRes.hint,
    metricValue: cpRes.matched ? '✓' : '…',
  };
}
