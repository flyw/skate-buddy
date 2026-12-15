import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { describe, expect, it } from 'vitest';
import { ChildPoseTracker } from '../utils/poseTargetTracker';

function makePersonPose({
  cx,
  topY,
  bottomY,
}: {
  cx: number;
  topY: number;
  bottomY: number;
}): NormalizedLandmark[] {
  const arr: NormalizedLandmark[] = Array.from({ length: 33 }, () => ({
    x: cx,
    y: (topY + bottomY) / 2,
    z: 0,
    visibility: 0.95,
  }));
  const h = bottomY - topY;
  // Nose (0)
  arr[0] = { x: cx, y: topY, z: 0, visibility: 0.95 };
  // Shoulders (11, 12)
  arr[11] = { x: cx - 0.05, y: topY + h * 0.2, z: 0, visibility: 0.95 };
  arr[12] = { x: cx + 0.05, y: topY + h * 0.2, z: 0, visibility: 0.95 };
  // Hips (23, 24)
  arr[23] = { x: cx - 0.04, y: topY + h * 0.55, z: 0, visibility: 0.95 };
  arr[24] = { x: cx + 0.04, y: topY + h * 0.55, z: 0, visibility: 0.95 };
  // Ankles (27, 28)
  arr[27] = { x: cx - 0.04, y: bottomY, z: 0, visibility: 0.95 };
  arr[28] = { x: cx + 0.04, y: bottomY, z: 0, visibility: 0.95 };
  return arr;
}

describe('ChildPoseTracker (multi-person child locking)', () => {
  it('automatically locks onto the shorter 5-year-old child over Dad even if Dad is index 0', () => {
    const tracker = new ChildPoseTracker();
    const dad = makePersonPose({ cx: 0.35, topY: 0.14, bottomY: 0.90 }); // tall adult
    const child = makePersonPose({ cx: 0.62, topY: 0.44, bottomY: 0.90 }); // shorter child

    const res = tracker.select([dad, child]);
    expect(res.childIndex).toBe(1);
    expect(res.helperIndices).toEqual([0]);
    expect(res.childHorizontalZone).toBe('center');
  });

  it('ignores distant background passersby and locks onto the foreground child', () => {
    const tracker = new ChildPoseTracker();
    const passerby = makePersonPose({ cx: 0.15, topY: 0.22, bottomY: 0.38 }); // tiny background figure
    const dad = makePersonPose({ cx: 0.42, topY: 0.15, bottomY: 0.90 });
    const child = makePersonPose({ cx: 0.70, topY: 0.45, bottomY: 0.90 });

    const res = tracker.select([passerby, dad, child]);
    expect(res.childIndex).toBe(2);
    expect(res.childHorizontalZone).toBe('right');
  });

  it('maintains temporal lock on the child when Dad crouches beside them', () => {
    const tracker = new ChildPoseTracker();
    const dadStanding = makePersonPose({ cx: 0.30, topY: 0.14, bottomY: 0.90 });
    const child = makePersonPose({ cx: 0.65, topY: 0.44, bottomY: 0.90 });

    const first = tracker.select([dadStanding, child]);
    expect(first.childIndex).toBe(1);

    // Next frame: Dad crouches low on the left, child stays on the right
    const dadCrouching = makePersonPose({ cx: 0.30, topY: 0.46, bottomY: 0.90 });
    const childMoved = makePersonPose({ cx: 0.66, topY: 0.45, bottomY: 0.90 });
    const second = tracker.select([dadCrouching, childMoved]);
    expect(second.childIndex).toBe(1);
    expect(second.switched).toBe(false);
  });

  it('supports Mom tap-to-lock and cycleTarget to switch manually', () => {
    const tracker = new ChildPoseTracker();
    const dad = makePersonPose({ cx: 0.28, topY: 0.15, bottomY: 0.90 });
    const child = makePersonPose({ cx: 0.72, topY: 0.45, bottomY: 0.90 });

    tracker.select([dad, child]); // auto-locks child (1)
    const tapped = tracker.lockAtNormalizedPoint(0.27, 0.55, [dad, child]);
    expect(tapped.childIndex).toBe(0);
    expect(tapped.switched).toBe(true);
    expect(tapped.manualLocked).toBe(true);

    const cycled = tracker.cycleTarget([dad, child]);
    expect(cycled.childIndex).toBe(1);
    expect(cycled.switched).toBe(true);
  });
});
