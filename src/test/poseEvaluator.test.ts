import { describe, expect, it } from 'vitest';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import {
  calcAngleDeg,
  evaluateCheckpoint,
  evaluateSkatingPose,
  HoldToPassTracker,
  PoseAngleSmoother,
} from '../utils/poseEvaluator';

function makeLandmarks(overrides: Partial<Record<number, Partial<NormalizedLandmark>>> = {}): NormalizedLandmark[] {
  const base: NormalizedLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.9,
  }));
  // Standard upright bent-knee skating stance
  base[11] = { x: 0.52, y: 0.25, z: 0, visibility: 0.95 }; // shoulder
  base[12] = { x: 0.52, y: 0.25, z: 0, visibility: 0.95 };
  base[15] = { x: 0.62, y: 0.35, z: 0, visibility: 0.95 }; // wrist in front
  base[16] = { x: 0.62, y: 0.35, z: 0, visibility: 0.95 };
  base[23] = { x: 0.45, y: 0.50, z: 0, visibility: 0.95 }; // hip
  base[24] = { x: 0.45, y: 0.50, z: 0, visibility: 0.95 };
  base[25] = { x: 0.55, y: 0.68, z: 0, visibility: 0.95 }; // knee bent forward
  base[26] = { x: 0.55, y: 0.68, z: 0, visibility: 0.95 };
  base[27] = { x: 0.48, y: 0.88, z: 0, visibility: 0.95 }; // ankle
  base[28] = { x: 0.48, y: 0.88, z: 0, visibility: 0.95 };

  Object.entries(overrides).forEach(([idx, val]) => {
    base[Number(idx)] = { ...base[Number(idx)], ...val };
  });
  return base;
}

describe('poseEvaluator', () => {
  it('calculates 90 degree angle accurately', () => {
    const a: NormalizedLandmark = { x: 0, y: 1, z: 0, visibility: 1 };
    const b: NormalizedLandmark = { x: 0, y: 0, z: 0, visibility: 1 };
    const c: NormalizedLandmark = { x: 1, y: 0, z: 0, visibility: 1 };
    expect(Math.round(calcAngleDeg(a, b, c))).toBe(90);
  });

  it('smooths jittery angle readings with PoseAngleSmoother', () => {
    const smoother = new PoseAngleSmoother(0.5);
    expect(smoother.smooth('knee', 120)).toBe(120);
    expect(smoother.smooth('knee', 160)).toBe(140);
  });

  it('detects good bent-knee low stance and flags straight knees', () => {
    const goodLm = makeLandmarks();
    const goodRes = evaluateSkatingPose(goodLm, 'en');
    expect(goodRes.fullBodyVisible).toBe(true);
    expect(goodRes.metrics[0].status).toBe('good');

    const straightLm = makeLandmarks({
      23: { x: 0.5, y: 0.5, z: 0, visibility: 0.95 },
      25: { x: 0.5, y: 0.7, z: 0, visibility: 0.95 },
      27: { x: 0.5, y: 0.9, z: 0, visibility: 0.95 },
    });
    const straightRes = evaluateSkatingPose(straightLm, 'zh');
    expect(straightRes.metrics[0].status).toBe('bad');
    expect(straightRes.voiceTip).toContain('膝盖太直');
  });

  it('evaluates micro-step checkpoints including single_knee_up and low_v_stance', () => {
    const singleKneeLm = makeLandmarks({
      25: { x: 0.6, y: 0.62, z: 0, visibility: 0.95 },
      26: { x: 0.45, y: 0.80, z: 0, visibility: 0.95 },
    });
    expect(evaluateCheckpoint('single_knee_up', singleKneeLm, 'en').matched).toBe(true);
    expect(evaluateCheckpoint('low_v_stance', makeLandmarks(), 'zh').matched).toBe(true);
  });

  it('evaluates Batch 1 rules: wide_stance_squat, heel_brake_stance, and side_push_extend', () => {
    const wideLm = makeLandmarks({
      27: { x: 0.36, y: 0.88, z: 0, visibility: 0.95 },
      28: { x: 0.62, y: 0.88, z: 0, visibility: 0.95 },
    });
    expect(evaluateCheckpoint('wide_stance_squat', wideLm, 'en').matched).toBe(true);

    const brakeLm = makeLandmarks({
      27: { x: 0.44, y: 0.88, z: 0, visibility: 0.95 },
      28: { x: 0.56, y: 0.88, z: 0, visibility: 0.95 },
    });
    expect(evaluateCheckpoint('heel_brake_stance', brakeLm, 'zh').matched).toBe(true);

    const pushLm = makeLandmarks({
      27: { x: 0.35, y: 0.88, z: 0, visibility: 0.95 },
      28: { x: 0.52, y: 0.88, z: 0, visibility: 0.95 },
    });
    expect(evaluateCheckpoint('side_push_extend', pushLm, 'en').matched).toBe(true);
  });

  it('evaluates Batch 2 rules: scissor_stance, single_foot_straight, and t_stop_stance', () => {
    const scissorLm = makeLandmarks({
      27: { x: 0.44, y: 0.88, z: 0, visibility: 0.95 },
      28: { x: 0.56, y: 0.88, z: 0, visibility: 0.95 },
    });
    expect(evaluateCheckpoint('scissor_stance', scissorLm, 'zh').matched).toBe(true);

    const oneFootLm = makeLandmarks({
      27: { x: 0.48, y: 0.88, z: 0, visibility: 0.95 },
      28: { x: 0.52, y: 0.83, z: 0, visibility: 0.95 },
    });
    expect(evaluateCheckpoint('single_foot_straight', oneFootLm, 'en').matched).toBe(true);

    const tStopLm = makeLandmarks({
      27: { x: 0.44, y: 0.88, z: 0, visibility: 0.95 },
      28: { x: 0.54, y: 0.88, z: 0, visibility: 0.95 },
    });
    expect(evaluateCheckpoint('t_stop_stance', tStopLm, 'zh').matched).toBe(true);
  });

  it('evaluates ready_roll_parallel, a_frame_turn_lean, and grass_jog_stop rules', () => {
    const readyRollLm = makeLandmarks({
      27: { x: 0.46, y: 0.88, z: 0, visibility: 0.95 },
      28: { x: 0.54, y: 0.88, z: 0, visibility: 0.95 },
    });
    expect(evaluateCheckpoint('ready_roll_parallel', readyRollLm, 'en').matched).toBe(true);

    const aFrameLm = makeLandmarks({
      27: { x: 0.36, y: 0.88, z: 0, visibility: 0.95 },
      28: { x: 0.62, y: 0.88, z: 0, visibility: 0.95 },
    });
    expect(evaluateCheckpoint('a_frame_turn_lean', aFrameLm, 'zh').matched).toBe(true);

    const grassStopLm = makeLandmarks({
      27: { x: 0.45, y: 0.88, z: 0, visibility: 0.95 },
      28: { x: 0.54, y: 0.84, z: 0, visibility: 0.95 },
    });
    expect(evaluateCheckpoint('grass_jog_stop', grassStopLm, 'en').matched).toBe(true);
  });

  it('HoldToPassTracker accumulates hold time and decays gently on brief wobble', () => {
    const tracker = new HoldToPassTracker(1000);
    expect(tracker.update(true, 1000)).toEqual({ progress: 0, passed: false });
    expect(tracker.update(true, 1250)).toEqual({ progress: 0.25, passed: false });
    expect(tracker.update(true, 1500)).toEqual({ progress: 0.5, passed: false });
    // Brief wobble for 250ms decays by 100ms (0.4x), leaving 400ms
    expect(tracker.update(false, 1750)).toEqual({ progress: 0.4, passed: false });
    // Hold 600ms more (in <=250ms steps) -> 1000ms -> passed!
    tracker.update(true, 2000);
    tracker.update(true, 2250);
    expect(tracker.update(true, 2350)).toEqual({ progress: 1, passed: true });
  });
});
