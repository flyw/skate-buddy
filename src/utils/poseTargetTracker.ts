import type { NormalizedLandmark } from '@mediapipe/tasks-vision';

export interface PoseBox {
  centerX: number;
  centerY: number;
  headY: number;
  ankleY: number;
  height: number;
  torsoHeight: number;
}

export interface PoseTargetResult {
  childIndex: number;
  helperIndices: number[];
  switched: boolean;
  childHorizontalZone: 'left' | 'center' | 'right';
  manualLocked: boolean;
}

export function extractPoseBox(lm: NormalizedLandmark[]): PoseBox {
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;
  let count = 0;

  for (const pt of lm) {
    if (!pt || (pt.visibility !== undefined && pt.visibility < 0.2)) continue;
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
    count += 1;
  }

  if (count === 0) {
    return {
      centerX: 0.5,
      centerY: 0.5,
      headY: 0.5,
      ankleY: 0.5,
      height: 0,
      torsoHeight: 0,
    };
  }

  const lShoulder = lm[11];
  const rShoulder = lm[12];
  const lHip = lm[23];
  const rHip = lm[24];
  const lAnkle = lm[27];
  const rAnkle = lm[28];

  const midShoulderY =
    lShoulder && rShoulder
      ? (lShoulder.y + rShoulder.y) / 2
      : (lShoulder?.y ?? rShoulder?.y ?? minY);
  const midHipY =
    lHip && rHip ? (lHip.y + rHip.y) / 2 : (lHip?.y ?? rHip?.y ?? (minY + maxY) / 2);

  const headY = lm[0]?.y ?? minY;
  const ankleY = Math.max(lAnkle?.y ?? maxY, rAnkle?.y ?? maxY, maxY);

  return {
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    headY,
    ankleY,
    height: Math.max(0.01, maxY - minY),
    torsoHeight: Math.max(0.01, midHipY - midShoulderY),
  };
}

function toHorizontalZone(centerX: number): 'left' | 'center' | 'right' {
  if (centerX < 0.38) return 'left';
  if (centerX > 0.62) return 'right';
  return 'center';
}

/**
 * Multi-person tracker that automatically locks onto the 5-year-old child
 * (preferring shorter foreground skeletons over a taller adult spotter or
 * distant background passersby) while keeping temporal continuity across frames.
 */
export class ChildPoseTracker {
  private lastBox: PoseBox | null = null;
  private lastSignature: string | null = null;
  private manualLocked = false;

  reset(): void {
    this.lastBox = null;
    this.lastSignature = null;
    this.manualLocked = false;
  }

  private buildResult(
    poses: NormalizedLandmark[][],
    childIndex: number,
    boxes: PoseBox[],
    switched: boolean
  ): PoseTargetResult {
    const helperIndices = poses
      .map((_, i) => i)
      .filter((i) => i !== childIndex);
    const box = boxes[childIndex];
    this.lastBox = box;
    this.lastSignature = `${childIndex}`;
    return {
      childIndex,
      helperIndices,
      switched,
      childHorizontalZone: toHorizontalZone(box.centerX),
      manualLocked: this.manualLocked,
    };
  }

  private pickAutoChildIndex(boxes: PoseBox[]): number {
    if (boxes.length <= 1) return boxes.length === 1 ? 0 : -1;

    // Filter out tiny/distant background passersby
    const fgIndices = boxes
      .map((b, i) => ({ b, i }))
      .filter(({ b }) => b.height >= 0.2 && b.ankleY >= 0.45);
    const candidates =
      fgIndices.length > 0 ? fgIndices : boxes.map((b, i) => ({ b, i }));

    let bestIdx = candidates[0].i;
    let bestScore = Infinity;

    for (const { b, i } of candidates) {
      // Lower score = more likely to be the 5-year-old child:
      // shorter overall height + shorter torso + lower head (larger headY) + centered
      const centerDist = Math.abs(b.centerX - 0.5);
      const score =
        b.height * 2.2 +
        b.torsoHeight * 2.0 -
        b.headY * 1.1 +
        centerDist * 0.25;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    return bestIdx;
  }

  select(poses: NormalizedLandmark[][]): PoseTargetResult {
    if (!poses || poses.length === 0) {
      return {
        childIndex: -1,
        helperIndices: [],
        switched: false,
        childHorizontalZone: 'center',
        manualLocked: this.manualLocked,
      };
    }

    const boxes = poses.map((lm) => extractPoseBox(lm));

    // Temporal continuity: match closest person to previous locked target
    if (this.lastBox) {
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const dist = Math.hypot(
          b.centerX - this.lastBox.centerX,
          b.centerY - this.lastBox.centerY
        );
        const scaleRatio =
          Math.max(b.height, this.lastBox.height) /
          Math.max(0.05, Math.min(b.height, this.lastBox.height));
        if (dist < 0.24 && scaleRatio < 1.65 && dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      if (bestIdx !== -1) {
        const switched = this.lastSignature === null;
        return this.buildResult(poses, bestIdx, boxes, switched);
      }
    }

    // Fresh selection (first frame or target lost)
    this.manualLocked = false;
    const autoIdx = this.pickAutoChildIndex(boxes);
    const switched = this.lastSignature !== null;
    return this.buildResult(poses, autoIdx, boxes, switched);
  }

  lockAtNormalizedPoint(
    nx: number,
    ny: number,
    poses: NormalizedLandmark[][]
  ): PoseTargetResult {
    if (!poses || poses.length === 0) {
      return this.select([]);
    }
    const boxes = poses.map((lm) => extractPoseBox(lm));
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < boxes.length; i++) {
      const d = Math.hypot(boxes[i].centerX - nx, boxes[i].centerY - ny);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    this.manualLocked = true;
    return this.buildResult(poses, bestIdx, boxes, true);
  }

  cycleTarget(poses: NormalizedLandmark[][]): PoseTargetResult {
    if (!poses || poses.length <= 1) {
      return this.select(poses);
    }
    const boxes = poses.map((lm) => extractPoseBox(lm));
    const current = this.select(poses).childIndex;
    const nextIdx = (current + 1) % poses.length;
    this.manualLocked = true;
    return this.buildResult(poses, nextIdx, boxes, true);
  }
}
