import { describe, expect, it } from 'vitest';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { StepCheckpoint } from '../types/skating';
import type { PoseEvalResult } from '../utils/poseEvaluator';
import {
  buildMicroGatesForCheckpoint,
  evaluateMicroGate,
} from '../utils/poseMicroGates';

function makeCheckpoint(
  overrides: Partial<StepCheckpoint> = {}
): StepCheckpoint {
  return {
    id: 'cp-test',
    stepIdx: 0,
    title: '安全稳立站姿',
    cameraAngle: 'front',
    passRule: '双膝微弯，前倾稳住',
    ruleId: 'low_v_stance',
    holdSeconds: 1.5,
    voiceIntro: '开始练习站姿',
    voicePass: '站姿达标！',
    voiceFix: '膝盖再弯一点',
    ...overrides,
  };
}

function makeMockLandmarks(): NormalizedLandmark[] {
  const lm: NormalizedLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.95,
  }));
  // Nose
  lm[0] = { x: 0.5, y: 0.15, z: 0, visibility: 0.99 };
  // Shoulders (slightly forward of hips)
  lm[11] = { x: 0.44, y: 0.3, z: -0.05, visibility: 0.99 };
  lm[12] = { x: 0.56, y: 0.3, z: -0.05, visibility: 0.99 };
  // Wrists (in front of chest)
  lm[15] = { x: 0.42, y: 0.36, z: -0.2, visibility: 0.99 };
  lm[16] = { x: 0.58, y: 0.36, z: -0.2, visibility: 0.99 };
  // Hips
  lm[23] = { x: 0.46, y: 0.55, z: 0, visibility: 0.99 };
  lm[24] = { x: 0.54, y: 0.55, z: 0, visibility: 0.99 };
  // Knees (bent)
  lm[25] = { x: 0.45, y: 0.72, z: -0.1, visibility: 0.99 };
  lm[26] = { x: 0.55, y: 0.72, z: -0.1, visibility: 0.99 };
  // Ankles
  lm[27] = { x: 0.45, y: 0.9, z: 0, visibility: 0.99 };
  lm[28] = { x: 0.55, y: 0.9, z: 0, visibility: 0.99 };
  return lm;
}

function makeEvalResult(overrides: Partial<PoseEvalResult> = {}): PoseEvalResult {
  return {
    metrics: [],
    summary: 'ready',
    voiceTip: null,
    framingHint: null,
    fullBodyVisible: true,
    kneeAngleDeg: 138,
    leanDeg: 14,
    handsUp: true,
    detectedWeaknesses: [],
    ...overrides,
  };
}

describe('buildMicroGatesForCheckpoint', () => {
  it('builds full 6-gate sequence for standing checkpoints on initial setup', () => {
    const gates = buildMicroGatesForCheckpoint(makeCheckpoint(), 'zh', false);
    expect(gates.map((g) => g.id)).toEqual([
      'camera_frame',
      'parent_spot',
      'knee_bend',
      'torso_lean',
      'arm_balance',
      'core_action',
    ]);
    expect(gates[0].role).toBe('mom');
    expect(gates[1].role).toBe('dad');
    expect(gates[2].role).toBe('child');
  });

  it('skips setup gates when skipSetupGates is true', () => {
    const gates = buildMicroGatesForCheckpoint(makeCheckpoint(), 'en', true);
    expect(gates.map((g) => g.id)).toEqual([
      'knee_bend',
      'torso_lean',
      'arm_balance',
      'core_action',
    ]);
  });

  it('skips standing posture gates for ground/kneel/fall checkpoints', () => {
    const gates = buildMicroGatesForCheckpoint(
      makeCheckpoint({ ruleId: 'kneel_both' }),
      'zh',
      false
    );
    expect(gates.map((g) => g.id)).toEqual([
      'camera_frame',
      'parent_spot',
      'core_action',
    ]);

    const gatesAfterSetup = buildMicroGatesForCheckpoint(
      makeCheckpoint({ ruleId: 'forward_fall_tuck' }),
      'zh',
      true
    );
    expect(gatesAfterSetup.map((g) => g.id)).toEqual(['core_action']);
  });
});

describe('evaluateMicroGate', () => {
  const gates = buildMicroGatesForCheckpoint(makeCheckpoint(), 'zh', false);
  const byId = Object.fromEntries(gates.map((g) => [g.id, g]));
  const landmarks = makeMockLandmarks();

  it('evaluates camera_frame based on fullBodyVisible', () => {
    const pass = evaluateMicroGate(byId.camera_frame, {
      landmarks,
      evalResult: makeEvalResult({ fullBodyVisible: true }),
      detectedPoseCount: 1,
      locale: 'zh',
    });
    expect(pass.matched).toBe(true);

    const fail = evaluateMicroGate(byId.camera_frame, {
      landmarks,
      evalResult: makeEvalResult({
        fullBodyVisible: false,
        framingHint: '退后两步',
      }),
      detectedPoseCount: 1,
      locale: 'zh',
    });
    expect(fail.matched).toBe(false);
    expect(fail.hint).toBe('退后两步');
  });

  it('evaluates knee_bend within 95..165 degrees', () => {
    const pass = evaluateMicroGate(byId.knee_bend, {
      landmarks,
      evalResult: makeEvalResult({ kneeAngleDeg: 138 }),
      detectedPoseCount: 2,
      locale: 'zh',
    });
    expect(pass.matched).toBe(true);
    expect(pass.metricValue).toBe('138°');

    const tooStraight = evaluateMicroGate(byId.knee_bend, {
      landmarks,
      evalResult: makeEvalResult({ kneeAngleDeg: 174 }),
      detectedPoseCount: 2,
      locale: 'zh',
    });
    expect(tooStraight.matched).toBe(false);
  });

  it('evaluates torso_lean within 4..42 degrees', () => {
    const pass = evaluateMicroGate(byId.torso_lean, {
      landmarks,
      evalResult: makeEvalResult({ leanDeg: 15 }),
      detectedPoseCount: 1,
      locale: 'en',
    });
    expect(pass.matched).toBe(true);
    expect(pass.metricValue).toBe('15°');

    const leaningBack = evaluateMicroGate(byId.torso_lean, {
      landmarks,
      evalResult: makeEvalResult({ leanDeg: 1 }),
      detectedPoseCount: 1,
      locale: 'en',
    });
    expect(leaningBack.matched).toBe(false);
  });

  it('evaluates arm_balance from handsUp', () => {
    const pass = evaluateMicroGate(byId.arm_balance, {
      landmarks,
      evalResult: makeEvalResult({ handsUp: true }),
      detectedPoseCount: 1,
      locale: 'zh',
    });
    expect(pass.matched).toBe(true);

    const fail = evaluateMicroGate(byId.arm_balance, {
      landmarks,
      evalResult: makeEvalResult({ handsUp: false }),
      detectedPoseCount: 1,
      locale: 'zh',
    });
    expect(fail.matched).toBe(false);
  });

  it('evaluates core_action using checkpoint rule', () => {
    const res = evaluateMicroGate(byId.core_action, {
      landmarks,
      evalResult: makeEvalResult(),
      detectedPoseCount: 1,
      locale: 'zh',
    });
    expect(typeof res.matched).toBe('boolean');
    expect(res.hint.length).toBeGreaterThan(0);
  });
});
