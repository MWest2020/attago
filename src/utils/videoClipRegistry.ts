import type {
  BodyType,
  ExerciseAnimationId,
  PhenotypeId,
} from '../types/calisthenics';
import { resolveStudioSequence } from './studioAnimationEngine';

export interface BundledClipEntry {
  mp4: string;
  webm: string;
  poster: string;
  label: { nl: string; en: string };
}

type ClipRegistryKey =
  | `${ExerciseAnimationId}:${BodyType}`
  | `${ExerciseAnimationId}:${BodyType}:${PhenotypeId}`;

export const ALL_CLIP_ANIMATION_IDS: readonly ExerciseAnimationId[] = [
  'hip_back_mobility',
  'pushup_incline',
  'pushup_floor',
  'plank_core',
  'back_ywt',
  'inverted_row',
  'hollow_hold',
  'split_squat',
  'squat_burpee',
  'kettlebell_swing',
  'kettlebell_goblet_squat',
];

/**
 * Avatar sets with all 11 offline video clips bundled in `src/assets/videos/`.
 * Adding a new phenotype batch (e.g., `asia` or `latam`) only requires adding
 * its `{ bodyType, phenotype }` entries here once the clips are encoded.
 */
export const BUNDLED_CLIP_SETS: ReadonlyArray<{
  bodyType: BodyType;
  phenotype: PhenotypeId;
}> = [
  { bodyType: 'male', phenotype: 'europe' },
  { bodyType: 'female', phenotype: 'europe' },
  { bodyType: 'male', phenotype: 'africa' },
  { bodyType: 'female', phenotype: 'africa' },
  { bodyType: 'male', phenotype: 'asia' },
  { bodyType: 'female', phenotype: 'asia' },
  { bodyType: 'male', phenotype: 'latam' },
  { bodyType: 'female', phenotype: 'latam' },
];

function makeBundledClip(
  animationId: ExerciseAnimationId,
  bodyType: BodyType,
  phenotype?: PhenotypeId
): BundledClipEntry {
  const suffix =
    phenotype && phenotype !== 'europe' ? `_${phenotype}` : '';
  const base = `/src/assets/videos/${animationId}_${bodyType}${suffix}`;
  return {
    mp4: `${base}.mp4`,
    webm: `${base}.webm`,
    poster: `${base}_poster.jpg`,
    label: {
      nl: 'Flow Studio Clip',
      en: 'Flow Studio Clip',
    },
  };
}

function buildBundledClipRegistry(): Partial<
  Record<ClipRegistryKey, BundledClipEntry>
> {
  const registry: Partial<Record<ClipRegistryKey, BundledClipEntry>> = {};
  for (const { bodyType, phenotype } of BUNDLED_CLIP_SETS) {
    for (const animationId of ALL_CLIP_ANIMATION_IDS) {
      const entry = makeBundledClip(animationId, bodyType, phenotype);
      if (phenotype === 'europe') {
        registry[`${animationId}:${bodyType}`] = entry;
      }
      registry[`${animationId}:${bodyType}:${phenotype}`] = entry;
    }
  }
  return registry;
}

/**
 * Registry of pre-bundled offline video clips inside `src/assets/videos/`.
 * Generated generically per bundled `(bodyType, phenotype)` avatar set.
 */
export const BUNDLED_VIDEO_CLIPS: Partial<
  Record<ClipRegistryKey, BundledClipEntry>
> = buildBundledClipRegistry();

export function getExpectedClipFilename(
  animationId: ExerciseAnimationId,
  bodyType: BodyType,
  phenotype?: PhenotypeId
): string {
  const suffix =
    phenotype && phenotype !== 'europe' ? `_${phenotype}` : '';
  return `src/assets/videos/${animationId}_${bodyType}${suffix}.mp4`;
}

export function resolveBundledClip(
  animationId: ExerciseAnimationId,
  bodyType: BodyType,
  phenotype: PhenotypeId = 'europe'
): BundledClipEntry | null {
  const exact =
    BUNDLED_VIDEO_CLIPS[`${animationId}:${bodyType}:${phenotype}`];
  if (exact) return exact;
  return BUNDLED_VIDEO_CLIPS[`${animationId}:${bodyType}`] ?? null;
}

export function getClipFallbackPoster(
  animationId: ExerciseAnimationId,
  bodyType: BodyType,
  phenotype: PhenotypeId = 'europe'
): string {
  const studio = resolveStudioSequence(animationId, bodyType, phenotype);
  return studio.frames[0];
}
