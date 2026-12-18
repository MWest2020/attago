import type {
  BodyType,
  ExerciseAnimationId,
  Language,
  PhenotypeId,
  SkinToneId,
} from '../types/calisthenics';

export type StudioMotionProfile =
  | 'hip_reach'
  | 'push_press'
  | 'plank_breath'
  | 'back_lift'
  | 'squat_drop'
  | 'kb_swing';

export interface StudioSequenceSpec {
  /** Ordered locked-camera studio keyframes from start -> (mid) -> peak */
  frames: string[];
  /** Natural skin tone of the underlying studio photograph (used for relative recoloring) */
  baseSkin: SkinToneId;
  /** Vertical proportion where garment recoloring fades out to avoid tinting green mats/turf */
  outfitMaxRatio: number;
  /** True for upright exercises that fill portrait frames with object-cover; false for horizontal floor exercises */
  portraitCover: boolean;
  /** Focal point percentages for CSS object-position */
  focusX: number;
  focusY: number;
  /** Rep cycle duration in ms at 1x speed */
  cycleMs: number;
  /** Biomechanical micro-motion profile applied smoothly on top of crossfade */
  motionProfile: StudioMotionProfile;
  /** Active target muscles (index 0 = primary) */
  activeZones: Array<'chest' | 'core' | 'back' | 'hips' | 'legs' | 'arms'>;
  /** Live phase labels across the repetition cycle */
  phases: {
    start: { nl: string; en: string };
    drive: { nl: string; en: string };
    peak: { nl: string; en: string };
    return: { nl: string; en: string };
  };
}

export interface StudioFrameState {
  /** Normalized repetition intensity u in [0, 1] (0 = start pose, 1 = peak contraction) */
  intensity: number;
  /** Per-frame opacity weights matching spec.frames; layer 0 is always 1 to avoid alpha dip */
  layerOpacities: number[];
  /** Subtle compositor transform values (bounded within overscan buffer so edges never expose) */
  translateXPercent: number;
  translateYPercent: number;
  scale: number;
  /** Subtle peak-contraction glow boost (1.0 .. 1.14) when muscles overlay is enabled */
  muscleBoost: number;
  /** Current localized phase caption */
  phase: { nl: string; en: string };
}

const IMG = (name: string) => `/src/assets/images/${name}`;

/**
 * Pixel-locked studio photography sequences per exercise, gender, and phenotype.
 * Every sequence uses strictly matched camera angles & backgrounds so crossfade
 * interpolation stays silky smooth with zero room/orientation jumps.
 */
const HIP_SEQUENCES: Record<
  PhenotypeId,
  Record<BodyType, { frames: string[]; baseSkin: SkinToneId }>
> = {
  europe: {
    male: {
      baseSkin: 'warm_light',
      frames: [
        IMG('studio_hip_male_start_1796676144787.jpg'),
        IMG('studio_hip_male_q1_1797429492725.jpg'),
        IMG('studio_hip_male_mid_1796679232891.jpg'),
        IMG('studio_hip_male_q3_1797429490212.jpg'),
        IMG('studio_hip_male_peak_1796676145856.jpg'),
      ],
    },
    female: {
      baseSkin: 'warm_light',
      frames: [
        IMG('studio_hip_start_1796675283945.jpg'),
        IMG('studio_hip_female_q1_1797429496212.jpg'),
        IMG('studio_hip_female_mid_1796679234696.jpg'),
        IMG('studio_hip_female_q3_1797429494815.jpg'),
        IMG('studio_hip_mobility_1796673160984.jpg'),
      ],
    },
  },
  africa: {
    male: {
      baseSkin: 'deep',
      frames: [
        IMG('studio_hip_africa_male_1796896007597.jpg'),
        IMG('studio_hip_africa_male_peak_1796940061908.jpg'),
      ],
    },
    female: {
      baseSkin: 'deep',
      frames: [
        IMG('studio_hip_africa_female_1796896006770.jpg'),
        IMG('studio_hip_africa_female_peak_1796940062681.jpg'),
      ],
    },
  },
  asia: {
    male: {
      baseSkin: 'warm_light',
      frames: [
        IMG('studio_hip_asia_male_1796896007792.jpg'),
        IMG('studio_hip_asia_male_peak_1796940064063.jpg'),
      ],
    },
    female: {
      baseSkin: 'warm_light',
      frames: [
        IMG('studio_hip_asia_female_1796896008617.jpg'),
        IMG('studio_hip_asia_female_peak_1796940065457.jpg'),
      ],
    },
  },
  latam: {
    male: {
      baseSkin: 'olive',
      frames: [
        IMG('studio_hip_latam_male_1796896010796.jpg'),
        IMG('studio_hip_latam_male_peak_1796940066041.jpg'),
      ],
    },
    female: {
      baseSkin: 'olive',
      frames: [
        IMG('studio_hip_latam_female_1796896010040.jpg'),
        IMG('studio_hip_latam_female_peak_1796940065072.jpg'),
      ],
    },
  },
};

const KB_SWING_SEQUENCES: Record<
  PhenotypeId,
  Record<BodyType, { frames: string[]; baseSkin: SkinToneId }>
> = {
  europe: {
    male: {
      baseSkin: 'warm_light',
      frames: [
        IMG('studio_kb_hinge_1796675286851.jpg'),
        IMG('studio_kb_mid_1796679263738.jpg'),
        IMG('studio_kettlebell_swing_1796673163305.jpg'),
      ],
    },
    female: {
      baseSkin: 'warm_light',
      frames: [
        IMG('studio_kb_female_start_1796679309263.jpg'),
        IMG('studio_kb_female_mid_1796679311522.jpg'),
        IMG('studio_kb_female_peak_1796679311458.jpg'),
      ],
    },
  },
  africa: {
    male: {
      baseSkin: 'deep',
      frames: [
        IMG('studio_kb_africa_male_start_1796940376773.jpg'),
        IMG('studio_kb_africa_male_1796929567051.jpg'),
      ],
    },
    female: {
      baseSkin: 'deep',
      frames: [
        IMG('studio_kb_africa_female_start_1796940379201.jpg'),
        IMG('studio_kb_africa_female_1796929567764.jpg'),
      ],
    },
  },
  asia: {
    male: {
      baseSkin: 'warm_light',
      frames: [
        IMG('studio_kb_asia_male_start_1796940380354.jpg'),
        IMG('studio_kb_asia_male_1796929566859.jpg'),
      ],
    },
    female: {
      baseSkin: 'warm_light',
      frames: [
        IMG('studio_kb_asia_female_start_1796940379622.jpg'),
        IMG('studio_kb_asia_female_1796929567635.jpg'),
      ],
    },
  },
  latam: {
    male: {
      baseSkin: 'olive',
      frames: [
        IMG('studio_kb_latam_male_start_1796940382652.jpg'),
        IMG('studio_kb_latam_male_1796929570857.jpg'),
      ],
    },
    female: {
      baseSkin: 'olive',
      frames: [
        IMG('studio_kb_latam_female_start_1796940382982.jpg'),
        IMG('studio_kb_latam_female_1796929569792.jpg'),
      ],
    },
  },
};

const PUSHUP_SEQUENCES: Record<BodyType, string[]> = {
  male: [
    IMG('studio_pushup_form_1796673158204.jpg'),
    IMG('studio_pushup_male_mid_1796679236901.jpg'),
    IMG('studio_pushup_male_half_1797429494941.jpg'),
    IMG('studio_pushup_male_deep_1797429497938.jpg'),
  ],
  female: [
    IMG('studio_pushup_female_start_1796676152581.jpg'),
    IMG('studio_pushup_female_mid_1796679239147.jpg'),
    IMG('studio_pushup_female_low_1796676159384.jpg'),
  ],
};

/**
 * Note: studio_plank_male_mid and studio_plank_male_peak share the exact same
 * locked camera angle & right-facing orientation (whereas studio_plank_male_start
 * faces left in a different room), so pairing mid -> peak keeps the male plank
 * 100% seamless with zero room jump.
 */
const PLANK_SEQUENCES: Record<BodyType, string[]> = {
  male: [
    IMG('studio_plank_male_mid_1796679265715.jpg'),
    IMG('studio_plank_male_peak_1796676158620.jpg'),
  ],
  female: [
    IMG('studio_plank_core_1796673159556.jpg'),
    IMG('studio_plank_female_mid_1796679267946.jpg'),
    IMG('studio_plank_peak_1796675282721.jpg'),
  ],
};

const BACK_SEQUENCE = [
  IMG('studio_back_start_1796675284020.jpg'),
  IMG('studio_back_mid_1796679262597.jpg'),
  IMG('studio_back_posture_1796673161811.jpg'),
];

const SQUAT_SEQUENCE = [
  IMG('studio_squat_top_1796675286668.jpg'),
  IMG('studio_squat_mid_1796679238962.jpg'),
  IMG('studio_split_squat_1796673162933.jpg'),
];

export function resolveStudioSequence(
  animationId: ExerciseAnimationId,
  bodyType: BodyType,
  phenotype: PhenotypeId = 'europe'
): StudioSequenceSpec {
  const safePhenotype: PhenotypeId =
    phenotype in HIP_SEQUENCES ? phenotype : 'europe';

  switch (animationId) {
    case 'hip_back_mobility': {
      const pick = HIP_SEQUENCES[safePhenotype][bodyType];
      return {
        frames: pick.frames,
        baseSkin: pick.baseSkin,
        outfitMaxRatio: 0.78,
        portraitCover: true,
        focusX: 50,
        focusY: 50,
        cycleMs: 6400,
        motionProfile: 'hip_reach',
        activeZones: ['hips', 'back'],
        phases: {
          start: {
            nl: 'Startpositie · Knie op mat',
            en: 'Start stance · Knee grounded',
          },
          drive: {
            nl: 'Heup naar voren · Armen omhoog',
            en: 'Drive hip forward · Raise arms',
          },
          peak: {
            nl: '2 sec strekking · Borst openen',
            en: 'Hold stretch 2s · Open chest',
          },
          return: {
            nl: 'Rustig terug naar neutraal',
            en: 'Return smoothly to neutral',
          },
        },
      };
    }

    case 'pushup_incline':
    case 'pushup_floor':
      return {
        frames: PUSHUP_SEQUENCES[bodyType],
        baseSkin: 'warm_light',
        outfitMaxRatio: 0.72,
        portraitCover: false,
        focusX: 52,
        focusY: 54,
        cycleMs: animationId === 'pushup_incline' ? 5400 : 5000,
        motionProfile: 'push_press',
        activeZones: ['chest', 'arms', 'core'],
        phases: {
          start: {
            nl: 'Strakke plank · Armen gestrekt',
            en: 'Rigid plank · Arms locked',
          },
          drive: {
            nl: 'Gecontroleerd zakken (2 sec)',
            en: 'Controlled lower (2 sec)',
          },
          peak: {
            nl: 'Borst laag · Ellebogen 45°',
            en: 'Chest hover · Elbows 45°',
          },
          return: {
            nl: 'Krachtig uitdrukken',
            en: 'Press cleanly to top',
          },
        },
      };

    case 'plank_core':
    case 'hollow_hold':
      return {
        frames: PLANK_SEQUENCES[bodyType],
        baseSkin: 'warm_light',
        outfitMaxRatio: 0.72,
        portraitCover: false,
        focusX: 50,
        focusY: 54,
        cycleMs: 5800,
        motionProfile: 'plank_breath',
        activeZones: ['core', 'back'],
        phases: {
          start: {
            nl: 'Ellebogen onder schouders · Rechte lijn',
            en: 'Elbows under shoulders · Straight line',
          },
          drive: {
            nl: 'Bekken kantelen · Core aanspannen',
            en: 'Tuck pelvis · Brace deep core',
          },
          peak: {
            nl: 'Volledige spanning · Rustig ademen',
            en: 'Full brace · Steady nasal breath',
          },
          return: {
            nl: 'Stabiel vasthouden · Geen holle rug',
            en: 'Hold steady · Neutral spine',
          },
        },
      };

    case 'back_ywt':
    case 'inverted_row':
      return {
        frames: BACK_SEQUENCE,
        baseSkin: 'warm_light',
        outfitMaxRatio: 0.74,
        portraitCover: false,
        focusX: 48,
        focusY: 54,
        cycleMs: 5800,
        motionProfile: 'back_lift',
        activeZones: ['back', 'hips'],
        phases: {
          start: {
            nl: 'Uitgestrekt · Nek neutraal',
            en: 'Extended start · Neutral neck',
          },
          drive: {
            nl: 'Borst optillen · Ellebogen trekken',
            en: 'Lift chest · Pull elbows back',
          },
          peak: {
            nl: 'Schouderbladen 2 sec samenknijpen',
            en: 'Squeeze shoulder blades 2s',
          },
          return: {
            nl: 'Gecontroleerd terug laten zakken',
            en: 'Lower under smooth control',
          },
        },
      };

    case 'kettlebell_swing': {
      const pick = KB_SWING_SEQUENCES[safePhenotype][bodyType];
      return {
        frames: pick.frames,
        baseSkin: pick.baseSkin,
        outfitMaxRatio: 0.62,
        portraitCover: true,
        focusX: 52,
        focusY: 48,
        cycleMs: 3800,
        motionProfile: 'kb_swing',
        activeZones: ['hips', 'back', 'legs'],
        phases: {
          start: {
            nl: '1. Heupscharnier · Rug recht',
            en: '1. Hip hinge · Flat back',
          },
          drive: {
            nl: '2. Explosieve heupstrekking',
            en: '2. Explosive hip snap',
          },
          peak: {
            nl: '3. Zweefmoment · Core strak',
            en: '3. Top float · Core braced',
          },
          return: {
            nl: '4. Gecontroleerd terugscharnieren',
            en: '4. Controlled hinge back',
          },
        },
      };
    }

    case 'split_squat':
    case 'squat_burpee':
    case 'kettlebell_goblet_squat':
    default:
      return {
        frames: SQUAT_SEQUENCE,
        baseSkin: 'warm_light',
        outfitMaxRatio: 0.66,
        portraitCover: true,
        focusX: 49,
        focusY: 50,
        cycleMs: 5200,
        motionProfile: 'squat_drop',
        activeZones: ['legs', 'hips', 'core'],
        phases: {
          start: {
            nl: 'Uitvalspas · Romp rechtop',
            en: 'Split stance · Tall torso',
          },
          drive: {
            nl: 'Recht omlaag · Controle houden',
            en: 'Drop vertically · Stay balanced',
          },
          peak: {
            nl: 'Knie vlak boven mat · Spanning',
            en: 'Hover knee above mat · Tension',
          },
          return: {
            nl: 'Uitduwen via voorste hak',
            en: 'Drive up through front heel',
          },
        },
      };
  }
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

/** Quintic smootherstep (C2-continuous: zero velocity & zero acceleration at endpoints) */
export function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function easeCosine01(v: number): number {
  const c = clamp01(v);
  return 0.5 - 0.5 * Math.cos(Math.PI * c);
}

/**
 * Computes continuous 60fps per-layer blend weights & organic micro-motion
 * for a studio keyframe sequence at normalized cycle progress `rawT`.
 */
export function computeStudioFrameState(
  spec: StudioSequenceSpec,
  rawT: number
): StudioFrameState {
  const t = ((rawT % 1) + 1) % 1;

  // Calm, C2-smooth athletic tempo envelope:
  // 0.00..0.45 silky drive through all in-between keyframes -> 0.45..0.57 crisp peak hold with subtle breathing
  // -> 0.57..0.95 smooth unhurried return -> 0.95..1.00 calm neutral pause
  let intensity: number;
  let peakBreath = 0;
  let phase: { nl: string; en: string };

  if (t < 0.45) {
    intensity = smootherstep(0, 0.45, t);
    phase = t < 0.08 ? spec.phases.start : spec.phases.drive;
  } else if (t < 0.57) {
    intensity = 1;
    peakBreath = Math.sin(((t - 0.45) / 0.12) * Math.PI);
    phase = spec.phases.peak;
  } else if (t < 0.95) {
    intensity = 1 - smootherstep(0.57, 0.95, t);
    phase = spec.phases.return;
  } else {
    intensity = 0;
    phase = spec.phases.start;
  }

  intensity = clamp01(intensity);

  // Continuous unbroken piecewise alpha compositing across all N locked-camera frames:
  // - Layer 0 stays 100% opaque underneath (never dips brightness)
  // - Every lower frame <= seg stays opaque underneath while ONLY layer (seg + 1) blends smoothly
  // - Non-zero boundary slope (0.82 * frac + 0.18 * cosine) eliminates stop-start pauses on intermediate frames
  // - Strictly at most ONE active crossfade pair at any instant (zero 3-way ghosting)
  const count = Math.max(1, spec.frames.length);
  const layerOpacities: number[] = new Array<number>(count).fill(0);
  layerOpacities[0] = 1;

  if (count >= 2) {
    const pos = intensity * (count - 1);
    const seg = Math.min(count - 2, Math.floor(pos));
    const frac = clamp01(pos - seg);
    const smoothFrac = 0.82 * frac + 0.18 * easeCosine01(frac);

    for (let k = 1; k <= seg; k++) {
      layerOpacities[k] = 1;
    }
    layerOpacities[seg + 1] = smoothFrac;
  }

  // Subtle biomechanical compositor micro-motion (strictly bounded within 1.05 overscan)
  let translateXPercent = 0;
  let translateYPercent = 0;
  let scale = 1.048;

  switch (spec.motionProfile) {
    case 'hip_reach':
      translateXPercent = intensity * 0.65;
      translateYPercent = -intensity * 0.45 - peakBreath * 0.14;
      scale = 1.044 + intensity * 0.015 + peakBreath * 0.004;
      break;
    case 'push_press':
      // Smooth downward press into the mat and clean drive back up
      translateYPercent = intensity * 1.75 + peakBreath * 0.12;
      scale = 1.052 + intensity * 0.015 + peakBreath * 0.004;
      break;
    case 'plank_breath': {
      const breath = Math.sin(t * Math.PI * 2);
      translateYPercent = -breath * 0.42;
      scale = 1.046 + (0.5 + 0.5 * breath) * 0.01;
      break;
    }
    case 'back_lift':
      translateYPercent = -intensity * 0.95 - peakBreath * 0.12;
      scale = 1.046 + intensity * 0.012 + peakBreath * 0.004;
      break;
    case 'squat_drop':
      translateYPercent = intensity * 1.5 + peakBreath * 0.1;
      scale = 1.048 + intensity * 0.014 + peakBreath * 0.004;
      break;
    case 'kb_swing':
      translateXPercent = intensity * 0.55;
      translateYPercent = -intensity * 0.75 - peakBreath * 0.12;
      scale = 1.044 + intensity * 0.018 + peakBreath * 0.004;
      break;
  }

  const muscleBoost = 1 + intensity * 0.14;

  return {
    intensity,
    layerOpacities,
    translateXPercent,
    translateYPercent,
    scale,
    muscleBoost,
    phase,
  };
}

export function getStudioPhaseLabel(
  spec: StudioSequenceSpec,
  rawT: number,
  lang: Language
): string {
  return computeStudioFrameState(spec, rawT).phase[lang];
}
