import type { ExerciseAnimationId } from '../types/calisthenics';

/** All bundled clips are 16:9. */
export const CLIP_ASPECT = 16 / 9;

/**
 * Horizontal part of the clip (0 = left edge, 1 = right edge) that the person, and the
 * bar or box they use, moves through. Measured over all 8 avatars, with a small margin.
 * Re-measure when clips are replaced.
 */
export const CLIP_ACTION_RANGE: Record<
  ExerciseAnimationId,
  readonly [number, number]
> = {
  hip_back_mobility: [0.23, 0.74],
  pushup_incline: [0.02, 0.95],
  pushup_floor: [0.08, 1],
  plank_core: [0.02, 1],
  back_ywt: [0.03, 0.98],
  inverted_row: [0.12, 0.88],
  hollow_hold: [0.04, 0.98],
  split_squat: [0.24, 0.78],
  squat_burpee: [0.22, 0.72],
  kettlebell_swing: [0.26, 0.76],
  kettlebell_goblet_squat: [0.32, 0.66],
};

export interface ClipFrame {
  width: number;
  height: number;
  left: number;
  top: number;
}

/**
 * Size and place a 16:9 clip in a stage of any shape so that the whole person stays visible:
 * as large as possible while the full clip height and the action range both fit.
 * What is left over around the clip is for the backdrop.
 */
export function computeClipFrame(
  stageWidth: number,
  stageHeight: number,
  [from, to]: readonly [number, number]
): ClipFrame {
  const width = Math.min(
    stageWidth / (to - from),
    stageHeight * CLIP_ASPECT
  );
  const height = width / CLIP_ASPECT;
  const left =
    width <= stageWidth
      ? (stageWidth - width) / 2
      : Math.min(
          0,
          Math.max(stageWidth - width, stageWidth / 2 - (width * (from + to)) / 2)
        );
  return { width, height, left, top: (stageHeight - height) / 2 };
}
