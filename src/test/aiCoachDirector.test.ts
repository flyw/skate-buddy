import { describe, expect, it } from 'vitest';
import {
  CoachInterventionDirector,
  POST_SPEECH_DIGEST_MS,
  RELAXED_MODE_MS,
  SAFETY_HAZARD_HOLD_MS,
  SAFETY_THROTTLE_MS,
  SILENT_WATCH_INTERVAL_MS,
  STUCK_INTERVENE_MS,
  buildCoachEventPrompt,
  shouldSendSilentWatchFrame,
} from '../utils/aiCoachDirector';
import type { MicroGate } from '../utils/poseMicroGates';

const sampleGate: MicroGate = {
  id: 'knee_bend',
  role: 'child',
  shortLabel: '屈膝',
  title: '小朋友双膝微弯，像坐小板凳一样蹲低一点',
  holdSeconds: 1.0,
  voiceIntro: '弯弯膝盖',
  voicePass: '屈膝达标',
  voiceFix: '膝盖再弯一点',
};

const nextSampleGate: MicroGate = {
  id: 'torso_lean',
  role: 'child',
  shortLabel: '前倾',
  title: '上身微微前倾，重心压到前脚掌',
  holdSeconds: 1.0,
  voiceIntro: '上身前倾',
  voicePass: '前倾达标',
  voiceFix: '往前倾一点',
};

describe('shouldSendSilentWatchFrame', () => {
  it('enforces 0.5 FPS (2000ms) silent visual watch cadence', () => {
    expect(shouldSendSilentWatchFrame(1000, 0)).toBe(true);
    expect(shouldSendSilentWatchFrame(2500, 1000)).toBe(false);
    expect(shouldSendSilentWatchFrame(1000 + SILENT_WATCH_INTERVAL_MS, 1000)).toBe(true);
  });
});

describe('CoachInterventionDirector', () => {
  it('fires safety_alert after 1.5s continuous backward lean and throttles repeat alerts for 6s', () => {
    const director = new CoachInterventionDirector();
    director.resetForGate(0);

    // Hazard starts at t=500ms
    expect(
      director.evaluateFrame({
        nowMs: 500,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 0.5,
        isStandingGate: true,
      })
    ).toBe('none');

    // Still < 1500ms at t=1900ms
    expect(
      director.evaluateFrame({
        nowMs: 1900,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 1.0,
        isStandingGate: true,
      })
    ).toBe('none');

    // Crosses 1500ms continuous hazard at t=2050ms -> fires safety_alert
    expect(
      director.evaluateFrame({
        nowMs: 2050,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 0.2,
        isStandingGate: true,
      })
    ).toBe('safety_alert');

    // Hazard continues, 1.5s later at t=4000ms it is still throttled (< 6000ms since 2050)
    expect(
      director.evaluateFrame({
        nowMs: 2400,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 0,
        isStandingGate: true,
      })
    ).toBe('none');
    expect(
      director.evaluateFrame({
        nowMs: 4000,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 0,
        isStandingGate: true,
      })
    ).toBe('none');

    // After 6s throttle window passes (2050 + 6000 = 8050) and hazard holds 1.5s -> fires again
    expect(
      director.evaluateFrame({
        nowMs: 6500,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 0,
        isStandingGate: true,
      })
    ).toBe('none');
    expect(
      director.evaluateFrame({
        nowMs: 6500 + SAFETY_HAZARD_HOLD_MS + SAFETY_THROTTLE_MS,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 0,
        isStandingGate: true,
      })
    ).toBe('safety_alert');
  });

  it('enforces 4.5s post-speech digestion cooldown before stuck_coaching can fire', () => {
    const director = new CoachInterventionDirector();
    director.resetForGate(0);

    // Coach speaks from t=100 to t=1000
    director.onSpeakingStateChange(true, 100);
    director.onSpeakingStateChange(false, 1000);

    // At t=4000 (past 3.5s stuck threshold, but inside 1000 + 4500 = 5500ms digestion window)
    expect(
      director.evaluateFrame({
        nowMs: 4000,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 14,
        isStandingGate: true,
      })
    ).toBe('none');

    // Once past digestion window (t = 1000 + POST_SPEECH_DIGEST_MS) -> fires stuck_coaching once
    expect(
      director.evaluateFrame({
        nowMs: 1000 + POST_SPEECH_DIGEST_MS,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 14,
        isStandingGate: true,
      })
    ).toBe('stuck_coaching');

    // Does not fire stuck_coaching a second time for the same gate; only fires encourage_relaxed at >=10s
    expect(
      director.evaluateFrame({
        nowMs: 9000,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 14,
        isStandingGate: true,
      })
    ).toBe('none');
    expect(
      director.evaluateFrame({
        nowMs: 15000,
        gateId: 'knee_bend',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 14,
        isStandingGate: true,
      })
    ).toBe('encourage_relaxed');
  });

  it('fires stuck_coaching at 3.5s when not in cooldown and resets cleanly on resetForGate', () => {
    const director = new CoachInterventionDirector();
    director.resetForGate(1000);

    expect(
      director.evaluateFrame({
        nowMs: 1000 + STUCK_INTERVENE_MS - 100,
        gateId: 'torso_lean',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 12,
        isStandingGate: true,
      })
    ).toBe('none');

    expect(
      director.evaluateFrame({
        nowMs: 1000 + STUCK_INTERVENE_MS,
        gateId: 'torso_lean',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 12,
        isStandingGate: true,
      })
    ).toBe('stuck_coaching');

    director.resetForGate(20000);
    expect(director.isRelaxedMode(20000)).toBe(false);
    // Still within 4.5s digestion from t=4500? 20000 is well past 9000, so 23500 fires again
    expect(
      director.evaluateFrame({
        nowMs: 20000 + STUCK_INTERVENE_MS,
        gateId: 'arm_balance',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 12,
        isStandingGate: true,
      })
    ).toBe('stuck_coaching');

    // At 10s (RELAXED_MODE_MS), switches to encourage_relaxed once per gate
    expect(director.isRelaxedMode(20000 + RELAXED_MODE_MS)).toBe(true);
    expect(
      director.evaluateFrame({
        nowMs: 20000 + RELAXED_MODE_MS,
        gateId: 'arm_balance',
        gateMatched: false,
        fullBodyVisible: true,
        leanDeg: 12,
        isStandingGate: true,
      })
    ).toBe('encourage_relaxed');
  });
});

describe('buildCoachEventPrompt', () => {
  it('builds bilingual prompts for all coach events', () => {
    const events = [
      'safety_alert',
      'stuck_coaching',
      'encourage_relaxed',
      'gate_passed_transition',
      'checkpoint_passed',
    ] as const;

    for (const locale of ['zh', 'en'] as const) {
      for (const event of events) {
        const prompt = buildCoachEventPrompt({
          event,
          locale,
          lessonTitle: '安全站立',
          checkpointTitle: '安全稳立站姿',
          childZone: 'left',
          multiPerson: true,
          metricsSummary: 'Knee:135°, Lean:14°',
          gate: sampleGate,
          nextGate: nextSampleGate,
          hazardReason: 'backward_lean',
        });
        expect(prompt.length).toBeGreaterThan(20);
      }
    }
  });
});
