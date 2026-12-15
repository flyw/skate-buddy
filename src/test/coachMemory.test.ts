import { describe, expect, it } from 'vitest';
import {
  buildCoachMemoryPromptContext,
  dismissWeakness,
  EMPTY_COACH_MEMORY,
  getActiveWeaknesses,
  getAdaptivePrescription,
  getMasteredWeaknesses,
  markWeaknessMastered,
  recordPoseObservation,
} from '../utils/coachMemory';

describe('coachMemory state machine', () => {
  it('ignores noisy sessions with fewer than 5 samples', () => {
    const next = recordPoseObservation(
      EMPTY_COACH_MEMORY,
      {
        lessonId: 1,
        date: '2026-12-15',
        goodRatePct: 20,
        topIssue: 'straight_knees',
        samples: 4,
        weaknessCounts: { straight_knees: 4 },
      },
      'zh'
    );
    expect(Object.keys(next.weaknesses)).toHaveLength(0);
    expect(next.history).toHaveLength(0);
  });

  it('transitions through suspected -> active -> improving -> mastered and handles relapse', () => {
    // 1. First high-rate detection -> suspected
    let mem = recordPoseObservation(
      EMPTY_COACH_MEMORY,
      {
        lessonId: 2,
        date: '2026-12-15',
        goodRatePct: 40,
        topIssue: 'upright_torso',
        samples: 10,
        weaknessCounts: { upright_torso: 6 },
      },
      'zh'
    );
    expect(mem.weaknesses.upright_torso?.status).toBe('suspected');
    expect(getActiveWeaknesses(mem)).toHaveLength(0);

    // 2. Second detection -> active
    mem = recordPoseObservation(
      mem,
      {
        lessonId: 3,
        date: '2026-12-16',
        goodRatePct: 50,
        topIssue: 'upright_torso',
        samples: 10,
        weaknessCounts: { upright_torso: 5 },
      },
      'zh'
    );
    expect(mem.weaknesses.upright_torso?.status).toBe('active');
    expect(getActiveWeaknesses(mem)).toHaveLength(1);
    expect(getAdaptivePrescription(mem, 'zh').mode).toBe('insert_remedial');

    // 3. First clean session (>=75% good, <15% weakness) -> improving
    mem = recordPoseObservation(
      mem,
      {
        lessonId: 4,
        date: '2026-12-17',
        goodRatePct: 82,
        topIssue: 'None',
        samples: 10,
        weaknessCounts: { upright_torso: 1 },
      },
      'zh'
    );
    expect(mem.weaknesses.upright_torso?.status).toBe('improving');
    expect(mem.weaknesses.upright_torso?.goodStreak).toBe(1);

    // 4. Second clean session -> mastered!
    mem = recordPoseObservation(
      mem,
      {
        lessonId: 5,
        date: '2026-12-18',
        goodRatePct: 88,
        topIssue: 'None',
        samples: 10,
        weaknessCounts: { upright_torso: 0 },
      },
      'zh'
    );
    expect(mem.weaknesses.upright_torso?.status).toBe('mastered');
    expect(getActiveWeaknesses(mem)).toHaveLength(0);
    expect(getMasteredWeaknesses(mem)).toHaveLength(1);
    expect(getAdaptivePrescription(mem, 'zh').mode).toBe('advance');

    // Prompt hygiene: mastered item is praised as a win, NOT listed as active weakness
    const prompt = buildCoachMemoryPromptContext(mem, 'en', 'Leo');
    expect(prompt).toContain('Recently mastered win');
    expect(prompt).not.toContain('Active focus areas');

    // 5. Relapse under higher skill load -> back to active
    mem = recordPoseObservation(
      mem,
      {
        lessonId: 9,
        date: '2026-12-22',
        goodRatePct: 55,
        topIssue: 'upright_torso',
        samples: 10,
        weaknessCounts: { upright_torso: 5 },
      },
      'zh'
    );
    expect(mem.weaknesses.upright_torso?.status).toBe('active');
  });

  it('clears one-off suspected noise when next session is clean, and supports manual resolve', () => {
    let mem = recordPoseObservation(
      EMPTY_COACH_MEMORY,
      {
        lessonId: 1,
        date: '2026-12-15',
        goodRatePct: 60,
        topIssue: 'low_hands',
        samples: 10,
        weaknessCounts: { low_hands: 4 },
      },
      'en'
    );
    expect(mem.weaknesses.low_hands?.status).toBe('suspected');

    mem = recordPoseObservation(
      mem,
      {
        lessonId: 2,
        date: '2026-12-16',
        goodRatePct: 85,
        topIssue: 'None',
        samples: 10,
        weaknessCounts: { low_hands: 0 },
      },
      'en'
    );
    expect(mem.weaknesses.low_hands).toBeUndefined();

    // Manual markWeaknessMastered & dismissWeakness
    mem = {
      weaknesses: {
        left_ankle_in: {
          id: 'left_ankle_in',
          status: 'active',
          occurrences: 2,
          goodStreak: 0,
          lastSeenDate: '2026-12-16',
          lastLessonId: 2,
          lastRatePct: 45,
        },
      },
      history: [],
    };
    const solved = markWeaknessMastered(mem, 'left_ankle_in', '2026-12-17');
    expect(solved.weaknesses.left_ankle_in?.status).toBe('mastered');
    const dismissed = dismissWeakness(mem, 'left_ankle_in');
    expect(dismissed.weaknesses.left_ankle_in).toBeUndefined();
  });
});
