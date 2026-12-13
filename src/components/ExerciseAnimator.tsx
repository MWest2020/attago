import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Activity, Palette, Pause, Play, RotateCcw } from 'lucide-react';
import {
  HAIR_COLORS,
  OUTFIT_COLORS,
  PHENOTYPES,
  SKIN_TONES,
} from '../data/translations';
import { useRecoloredStudioImage } from '../utils/recolorStudioImage';
import type {
  BodyType,
  ExerciseAnimationId,
  FigureAppearance,
  Language,
  PhenotypeId,
} from '../types/calisthenics';

interface Point {
  x: number;
  y: number;
}

interface Pose {
  head: Point;
  neck: Point;
  shoulder: Point;
  hip: Point;
  elbowF: Point;
  handF: Point;
  elbowB: Point;
  handB: Point;
  kneeF: Point;
  ankleF: Point;
  toeF: Point;
  kneeB: Point;
  ankleB: Point;
  toeB: Point;
  facing: 1 | -1;
}

interface Keyframe {
  t: number;
  pose: Pose;
  phase: { nl: string; en: string };
}

type MuscleZone = 'chest' | 'core' | 'back' | 'hips' | 'legs' | 'arms';

const MUSCLE_LABELS: Record<MuscleZone, { nl: string; en: string }> = {
  chest: { nl: 'Borst', en: 'Chest' },
  back: { nl: 'Rug', en: 'Back' },
  core: { nl: 'Core & Buik', en: 'Core & Abs' },
  hips: { nl: 'Heupen & Billen', en: 'Hips & Glutes' },
  legs: { nl: 'Benen (Quads)', en: 'Legs (Quads)' },
  arms: { nl: 'Schouders & Armen', en: 'Shoulders & Arms' },
};

interface NanoBananaFrameSet {
  startSrc: string;
  midSrc: string;
  peakSrc: string;
  mirrorStart?: boolean;
  outfitMaxRatio?: number;
  startLabel: { nl: string; en: string };
  midLabel: { nl: string; en: string };
  peakLabel: { nl: string; en: string };
}

interface GenderedNanoBanana {
  male: NanoBananaFrameSet;
  female: NanoBananaFrameSet;
}

const MALE_HIP_SET: NanoBananaFrameSet = {
  startSrc: '/src/assets/images/studio_hip_male_start_1796676144787.jpg',
  midSrc: '/src/assets/images/studio_hip_male_mid_1796679232891.jpg',
  peakSrc: '/src/assets/images/studio_hip_male_peak_1796676145856.jpg',
  outfitMaxRatio: 0.68,
  startLabel: { nl: 'Start · Neutraal', en: 'Start · Neutral' },
  midLabel: { nl: 'Mid · Heup naar voren', en: 'Mid · Shift Forward' },
  peakLabel: { nl: 'Piek · Heup openen', en: 'Peak · Open Hip' },
};

const FEMALE_HIP_SET: NanoBananaFrameSet = {
  startSrc: '/src/assets/images/studio_hip_start_1796675283945.jpg',
  midSrc: '/src/assets/images/studio_hip_female_mid_1796679234696.jpg',
  peakSrc: '/src/assets/images/studio_hip_mobility_1796673160984.jpg',
  outfitMaxRatio: 0.68,
  startLabel: { nl: 'Start · Neutraal', en: 'Start · Neutral' },
  midLabel: { nl: 'Mid · Heup naar voren', en: 'Mid · Shift Forward' },
  peakLabel: { nl: 'Piek · Heup openen', en: 'Peak · Open Hip' },
};

function makeTwoPoseHipSet(
  startSrc: string,
  peakSrc: string
): NanoBananaFrameSet {
  return {
    startSrc,
    midSrc: peakSrc,
    peakSrc,
    outfitMaxRatio: 0.68,
    startLabel: MALE_HIP_SET.startLabel,
    midLabel: MALE_HIP_SET.midLabel,
    peakLabel: MALE_HIP_SET.peakLabel,
  };
}

const PHENOTYPE_HIP_SETS: Record<PhenotypeId, GenderedNanoBanana> = {
  europe: {
    male: MALE_HIP_SET,
    female: FEMALE_HIP_SET,
  },
  africa: {
    male: makeTwoPoseHipSet(
      '/src/assets/images/studio_hip_africa_male_1796896007597.jpg',
      '/src/assets/images/studio_hip_africa_male_peak_1796940061908.jpg'
    ),
    female: makeTwoPoseHipSet(
      '/src/assets/images/studio_hip_africa_female_1796896006770.jpg',
      '/src/assets/images/studio_hip_africa_female_peak_1796940062681.jpg'
    ),
  },
  asia: {
    male: makeTwoPoseHipSet(
      '/src/assets/images/studio_hip_asia_male_1796896007792.jpg',
      '/src/assets/images/studio_hip_asia_male_peak_1796940064063.jpg'
    ),
    female: makeTwoPoseHipSet(
      '/src/assets/images/studio_hip_asia_female_1796896008617.jpg',
      '/src/assets/images/studio_hip_asia_female_peak_1796940065457.jpg'
    ),
  },
  latam: {
    male: makeTwoPoseHipSet(
      '/src/assets/images/studio_hip_latam_male_1796896010796.jpg',
      '/src/assets/images/studio_hip_latam_male_peak_1796940066041.jpg'
    ),
    female: makeTwoPoseHipSet(
      '/src/assets/images/studio_hip_latam_female_1796896010040.jpg',
      '/src/assets/images/studio_hip_latam_female_peak_1796940065072.jpg'
    ),
  },
};

const MALE_PUSHUP_SET: NanoBananaFrameSet = {
  startSrc: '/src/assets/images/studio_pushup_form_1796673158204.jpg',
  midSrc: '/src/assets/images/studio_pushup_male_mid_1796679236901.jpg',
  peakSrc: '/src/assets/images/studio_pushup_low_1796675280476.jpg',
  outfitMaxRatio: 0.72,
  startLabel: { nl: 'Start · Hoge plank', en: 'Start · High Plank' },
  midLabel: { nl: 'Mid · Halverwege (45°)', en: 'Mid · Halfway (45°)' },
  peakLabel: { nl: 'Piek · Borst laag', en: 'Peak · Low Tension' },
};

const FEMALE_PUSHUP_SET: NanoBananaFrameSet = {
  startSrc: '/src/assets/images/studio_pushup_female_start_1796676152581.jpg',
  midSrc: '/src/assets/images/studio_pushup_female_mid_1796679239147.jpg',
  peakSrc: '/src/assets/images/studio_pushup_female_low_1796676159384.jpg',
  outfitMaxRatio: 0.72,
  startLabel: { nl: 'Start · Hoge plank', en: 'Start · High Plank' },
  midLabel: { nl: 'Mid · Halverwege (45°)', en: 'Mid · Halfway (45°)' },
  peakLabel: { nl: 'Piek · Borst laag', en: 'Peak · Low Tension' },
};

const MALE_PLANK_SET: NanoBananaFrameSet = {
  startSrc: '/src/assets/images/studio_plank_male_start_1796676157153.jpg',
  midSrc: '/src/assets/images/studio_plank_male_mid_1796679265715.jpg',
  peakSrc: '/src/assets/images/studio_plank_male_peak_1796676158620.jpg',
  mirrorStart: true,
  outfitMaxRatio: 0.72,
  startLabel: { nl: 'Start · Basis', en: 'Start · Base' },
  midLabel: { nl: 'Mid · Core opbouwen', en: 'Mid · Engage Core' },
  peakLabel: { nl: 'Piek · Core Brace', en: 'Peak · Core Brace' },
};

const FEMALE_PLANK_SET: NanoBananaFrameSet = {
  startSrc: '/src/assets/images/studio_plank_core_1796673159556.jpg',
  midSrc: '/src/assets/images/studio_plank_female_mid_1796679267946.jpg',
  peakSrc: '/src/assets/images/studio_plank_peak_1796675282721.jpg',
  outfitMaxRatio: 0.72,
  startLabel: { nl: 'Start · Basis', en: 'Start · Base' },
  midLabel: { nl: 'Mid · Core opbouwen', en: 'Mid · Engage Core' },
  peakLabel: { nl: 'Piek · Core Brace', en: 'Peak · Core Brace' },
};

const BACK_SET: NanoBananaFrameSet = {
  startSrc: '/src/assets/images/studio_back_start_1796675284020.jpg',
  midSrc: '/src/assets/images/studio_back_mid_1796679262597.jpg',
  peakSrc: '/src/assets/images/studio_back_posture_1796673161811.jpg',
  outfitMaxRatio: 0.73,
  startLabel: { nl: 'Start · Y-Strek', en: 'Start · Y-Reach' },
  midLabel: { nl: 'Mid · Borst liften', en: 'Mid · Chest Lift' },
  peakLabel: { nl: 'Piek · W-Knijp', en: 'Peak · W-Squeeze' },
};

const SQUAT_SET: NanoBananaFrameSet = {
  startSrc: '/src/assets/images/studio_squat_top_1796675286668.jpg',
  midSrc: '/src/assets/images/studio_squat_mid_1796679238962.jpg',
  peakSrc: '/src/assets/images/studio_split_squat_1796673162933.jpg',
  outfitMaxRatio: 0.68,
  startLabel: { nl: 'Start · Stand', en: 'Start · Stance' },
  midLabel: { nl: 'Mid · Gecontroleerd zakken', en: 'Mid · Lowering' },
  peakLabel: { nl: 'Piek · Diep', en: 'Peak · Bottom' },
};

const MALE_KETTLEBELL_SET: NanoBananaFrameSet = {
  startSrc: '/src/assets/images/studio_kb_hinge_1796675286851.jpg',
  midSrc: '/src/assets/images/studio_kb_mid_1796679263738.jpg',
  peakSrc: '/src/assets/images/studio_kettlebell_swing_1796673163305.jpg',
  outfitMaxRatio: 0.64,
  startLabel: { nl: 'Start · Hip Hinge', en: 'Start · Hip Hinge' },
  midLabel: { nl: 'Mid · Heup-drive', en: 'Mid · Hip Drive' },
  peakLabel: { nl: 'Piek · Swing Lock', en: 'Peak · Swing Lock' },
};

const FEMALE_KETTLEBELL_SET: NanoBananaFrameSet = {
  startSrc: '/src/assets/images/studio_kb_female_start_1796679309263.jpg',
  midSrc: '/src/assets/images/studio_kb_female_mid_1796679311522.jpg',
  peakSrc: '/src/assets/images/studio_kb_female_peak_1796679311458.jpg',
  outfitMaxRatio: 0.64,
  startLabel: { nl: 'Start · Hip Hinge', en: 'Start · Hip Hinge' },
  midLabel: { nl: 'Mid · Heup-drive', en: 'Mid · Hip Drive' },
  peakLabel: { nl: 'Piek · Swing Lock', en: 'Peak · Swing Lock' },
};

function makeTwoPoseKbSet(
  startSrc: string,
  peakSrc: string
): NanoBananaFrameSet {
  return {
    startSrc,
    midSrc: peakSrc,
    peakSrc,
    outfitMaxRatio: 0.64,
    startLabel: MALE_KETTLEBELL_SET.startLabel,
    midLabel: MALE_KETTLEBELL_SET.midLabel,
    peakLabel: MALE_KETTLEBELL_SET.peakLabel,
  };
}

const PHENOTYPE_KB_SETS: Record<PhenotypeId, GenderedNanoBanana> = {
  europe: {
    male: MALE_KETTLEBELL_SET,
    female: FEMALE_KETTLEBELL_SET,
  },
  africa: {
    male: makeTwoPoseKbSet(
      '/src/assets/images/studio_kb_africa_male_start_1796940376773.jpg',
      '/src/assets/images/studio_kb_africa_male_1796929567051.jpg'
    ),
    female: makeTwoPoseKbSet(
      '/src/assets/images/studio_kb_africa_female_start_1796940379201.jpg',
      '/src/assets/images/studio_kb_africa_female_1796929567764.jpg'
    ),
  },
  asia: {
    male: makeTwoPoseKbSet(
      '/src/assets/images/studio_kb_asia_male_start_1796940380354.jpg',
      '/src/assets/images/studio_kb_asia_male_1796929566859.jpg'
    ),
    female: makeTwoPoseKbSet(
      '/src/assets/images/studio_kb_asia_female_start_1796940379622.jpg',
      '/src/assets/images/studio_kb_asia_female_1796929567635.jpg'
    ),
  },
  latam: {
    male: makeTwoPoseKbSet(
      '/src/assets/images/studio_kb_latam_male_start_1796940382652.jpg',
      '/src/assets/images/studio_kb_latam_male_1796929570857.jpg'
    ),
    female: makeTwoPoseKbSet(
      '/src/assets/images/studio_kb_latam_female_start_1796940382982.jpg',
      '/src/assets/images/studio_kb_latam_female_1796929569792.jpg'
    ),
  },
};

const NANO_BANANA_ANIMATIONS: Record<ExerciseAnimationId, GenderedNanoBanana> = {
  hip_back_mobility: {
    male: MALE_HIP_SET,
    female: FEMALE_HIP_SET,
  },
  pushup_incline: {
    male: MALE_PUSHUP_SET,
    female: FEMALE_PUSHUP_SET,
  },
  pushup_floor: {
    male: MALE_PUSHUP_SET,
    female: FEMALE_PUSHUP_SET,
  },
  plank_core: {
    male: MALE_PLANK_SET,
    female: FEMALE_PLANK_SET,
  },
  back_ywt: {
    male: BACK_SET,
    female: BACK_SET,
  },
  inverted_row: {
    male: {
      ...BACK_SET,
      startLabel: { nl: 'Start · Strek', en: 'Start · Extend' },
      midLabel: { nl: 'Mid · Aantrekken', en: 'Mid · Pull Drive' },
      peakLabel: { nl: 'Piek · Rug-knijp', en: 'Peak · Back Squeeze' },
    },
    female: {
      ...BACK_SET,
      startLabel: { nl: 'Start · Strek', en: 'Start · Extend' },
      midLabel: { nl: 'Mid · Aantrekken', en: 'Mid · Pull Drive' },
      peakLabel: { nl: 'Piek · Rug-knijp', en: 'Peak · Back Squeeze' },
    },
  },
  hollow_hold: {
    male: {
      ...MALE_PLANK_SET,
      peakLabel: { nl: 'Piek · Maximale Core', en: 'Peak · Full Core' },
    },
    female: {
      ...FEMALE_PLANK_SET,
      peakLabel: { nl: 'Piek · Maximale Core', en: 'Peak · Full Core' },
    },
  },
  split_squat: {
    male: SQUAT_SET,
    female: SQUAT_SET,
  },
  squat_burpee: {
    male: {
      ...SQUAT_SET,
      peakLabel: { nl: 'Piek · Diep', en: 'Peak · Drive' },
    },
    female: {
      ...SQUAT_SET,
      peakLabel: { nl: 'Piek · Diep', en: 'Peak · Drive' },
    },
  },
  kettlebell_swing: {
    male: MALE_KETTLEBELL_SET,
    female: FEMALE_KETTLEBELL_SET,
  },
  kettlebell_goblet_squat: {
    male: {
      ...MALE_KETTLEBELL_SET,
      startLabel: { nl: 'Start · Zakken', en: 'Start · Load' },
      midLabel: { nl: 'Mid · Uitduwen', en: 'Mid · Drive Up' },
      peakLabel: { nl: 'Piek · Lockout', en: 'Peak · Lockout' },
    },
    female: {
      ...FEMALE_KETTLEBELL_SET,
      startLabel: { nl: 'Start · Zakken', en: 'Start · Load' },
      midLabel: { nl: 'Mid · Uitduwen', en: 'Mid · Drive Up' },
      peakLabel: { nl: 'Piek · Lockout', en: 'Peak · Lockout' },
    },
  },
};

const NANO_BANANA_CYCLE_MS = 4400;

/**
 * Lively 3-phase Studio coaching cycle (Start -> Mid -> Peak -> Mid -> Start):
 *  - 0.00..0.14: Hold Start
 *  - 0.14..0.32: Smooth ease Start -> Mid
 *  - 0.32..0.42: Clear beat on Mid
 *  - 0.42..0.58: Smooth ease Mid -> Peak
 *  - 0.58..0.72: Hold Peak
 *  - 0.72..0.86: Smooth ease Peak -> Mid
 *  - 0.86..1.00: Smooth ease Mid -> Start
 */
function computeThreeFrameBlends(progress: number): {
  midBlend: number;
  peakBlend: number;
  stage: 'start' | 'mid' | 'peak';
} {
  const p = ((progress % 1) + 1) % 1;
  if (p <= 0.14) return { midBlend: 0, peakBlend: 0, stage: 'start' };
  if (p <= 0.32) {
    const b = easeCosine((p - 0.14) / 0.18);
    return { midBlend: b, peakBlend: 0, stage: b >= 0.5 ? 'mid' : 'start' };
  }
  if (p <= 0.42) return { midBlend: 1, peakBlend: 0, stage: 'mid' };
  if (p <= 0.58) {
    const b = easeCosine((p - 0.42) / 0.16);
    return { midBlend: 1, peakBlend: b, stage: b >= 0.5 ? 'peak' : 'mid' };
  }
  if (p <= 0.72) return { midBlend: 1, peakBlend: 1, stage: 'peak' };
  if (p <= 0.86) {
    const b = 1 - easeCosine((p - 0.72) / 0.14);
    return { midBlend: 1, peakBlend: b, stage: b >= 0.5 ? 'peak' : 'mid' };
  }
  const b = 1 - easeCosine((p - 0.86) / 0.14);
  return { midBlend: b, peakBlend: 0, stage: b >= 0.5 ? 'mid' : 'start' };
}

interface AnimationSpec {
  cycleMs: number;
  prop: 'mat' | 'incline_bench' | 'bar' | 'kettlebell';
  /** Index 0 = primary target muscle; indices 1+ = secondary supporting muscles */
  activeZones: MuscleZone[];
  keyframes: Keyframe[];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Point, b: Point, t: number): Point {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

function easeCosine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

function samplePose(
  keyframes: Keyframe[],
  rawT: number
): {
  pose: Pose;
  phase: { nl: string; en: string };
} {
  const t = ((rawT % 1) + 1) % 1;
  let k0 = keyframes[0];
  let k1 = keyframes[keyframes.length - 1];

  for (let i = 0; i < keyframes.length - 1; i++) {
    if (t >= keyframes[i].t && t <= keyframes[i + 1].t) {
      k0 = keyframes[i];
      k1 = keyframes[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, k1.t - k0.t);
  const localT = easeCosine((t - k0.t) / span);
  const p0 = k0.pose;
  const p1 = k1.pose;

  return {
    pose: {
      head: lerpPt(p0.head, p1.head, localT),
      neck: lerpPt(p0.neck, p1.neck, localT),
      shoulder: lerpPt(p0.shoulder, p1.shoulder, localT),
      hip: lerpPt(p0.hip, p1.hip, localT),
      elbowF: lerpPt(p0.elbowF, p1.elbowF, localT),
      handF: lerpPt(p0.handF, p1.handF, localT),
      elbowB: lerpPt(p0.elbowB, p1.elbowB, localT),
      handB: lerpPt(p0.handB, p1.handB, localT),
      kneeF: lerpPt(p0.kneeF, p1.kneeF, localT),
      ankleF: lerpPt(p0.ankleF, p1.ankleF, localT),
      toeF: lerpPt(p0.toeF, p1.toeF, localT),
      kneeB: lerpPt(p0.kneeB, p1.kneeB, localT),
      ankleB: lerpPt(p0.ankleB, p1.ankleB, localT),
      toeB: lerpPt(p0.toeB, p1.toeB, localT),
      facing: p0.facing,
    },
    phase: k0.phase,
  };
}

function buildSculptedSegment(
  a: Point,
  b: Point,
  rA: number,
  rB: number,
  bulgeLeft: number,
  bulgeRight: number,
  bulgeT = 0.42
): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const aL = { x: a.x + nx * rA, y: a.y + ny * rA };
  const aR = { x: a.x - nx * rA, y: a.y - ny * rA };
  const bL = { x: b.x + nx * rB, y: b.y + ny * rB };
  const bR = { x: b.x - nx * rB, y: b.y - ny * rB };

  const midX = a.x + dx * bulgeT;
  const midY = a.y + dy * bulgeT;
  const cL = { x: midX + nx * bulgeLeft, y: midY + ny * bulgeLeft };
  const cR = { x: midX - nx * bulgeRight, y: midY - ny * bulgeRight };

  const capA = { x: a.x - ux * rA * 0.72, y: a.y - uy * rA * 0.72 };
  const capB = { x: b.x + ux * rB * 0.72, y: b.y + uy * rB * 0.72 };

  return [
    `M ${aL.x.toFixed(1)} ${aL.y.toFixed(1)}`,
    `Q ${cL.x.toFixed(1)} ${cL.y.toFixed(1)} ${bL.x.toFixed(1)} ${bL.y.toFixed(1)}`,
    `Q ${capB.x.toFixed(1)} ${capB.y.toFixed(1)} ${bR.x.toFixed(1)} ${bR.y.toFixed(1)}`,
    `Q ${cR.x.toFixed(1)} ${cR.y.toFixed(1)} ${aR.x.toFixed(1)} ${aR.y.toFixed(1)}`,
    `Q ${capA.x.toFixed(1)} ${capA.y.toFixed(1)} ${aL.x.toFixed(1)} ${aL.y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

function buildSculptedTorso(
  shoulder: Point,
  hip: Point,
  bodyType: BodyType,
  facing: 1 | -1
) {
  const dx = hip.x - shoulder.x;
  const dy = hip.y - shoulder.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;

  let fx = -uy;
  let fy = ux;
  const dotFacing = fx * facing;
  if (Math.abs(dotFacing) > 0.25) {
    if (dotFacing < 0) {
      fx = -fx;
      fy = -fy;
    }
  } else {
    if (facing === 1 && fy < 0) {
      fx = -fx;
      fy = -fy;
    } else if (facing === -1 && fy > 0) {
      fx = -fx;
      fy = -fy;
    }
  }

  const pt = (along: number, frontOffset: number): Point => ({
    x: shoulder.x + ux * (len * along) + fx * frontOffset,
    y: shoulder.y + uy * (len * along) + fy * frontOffset,
  });

  const isMale = bodyType === 'male';

  const topF = pt(-0.04, isMale ? 11.2 : 8.4);
  const chestF = pt(0.24, isMale ? 14.5 : 14.2);
  const ribF = pt(0.46, isMale ? 11.4 : 8.4);
  const waistF = pt(0.68, isMale ? 9.8 : 7.0);
  const hipF = pt(0.95, isMale ? 10.8 : 10.6);
  const hipCap = pt(1.12, isMale ? -1.5 : -2.6);
  const gluteB = pt(0.94, isMale ? -11.8 : -14.4);
  const lowerBackB = pt(0.66, isMale ? -8.8 : -7.6);
  const midBackB = pt(0.32, isMale ? -12.8 : -10.5);
  const upperBackB = pt(-0.03, isMale ? -11.0 : -8.8);
  const neckCap = pt(-0.12, 0);

  const toPath = (pts: Point[]) => {
    const start = pts[0];
    let d = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const mx = (prev.x + curr.x) / 2;
      const my = (prev.y + curr.y) / 2;
      d += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` Q ${last.x.toFixed(1)} ${last.y.toFixed(1)} ${start.x.toFixed(1)} ${start.y.toFixed(1)} Z`;
    return d;
  };

  const fullBody = toPath([
    neckCap,
    topF,
    chestF,
    ribF,
    waistF,
    hipF,
    hipCap,
    gluteB,
    lowerBackB,
    midBackB,
    upperBackB,
  ]);

  const topEndAlong = isMale ? 0.81 : 0.55;
  const topGarment = toPath([
    neckCap,
    topF,
    chestF,
    pt(topEndAlong, isMale ? 10.6 : 9.0),
    pt(topEndAlong + 0.03, 0),
    pt(topEndAlong, isMale ? -9.8 : -8.6),
    midBackB,
    upperBackB,
  ]);

  const bottomStart = isMale ? 0.77 : 0.71;
  const bottomGarment = toPath([
    pt(bottomStart, isMale ? 10.6 : 8.8),
    hipF,
    hipCap,
    gluteB,
    pt(bottomStart, isMale ? -10.2 : -9.6),
    pt(bottomStart - 0.02, 0),
  ]);

  const seamStart = pt(bottomStart + 0.02, 0.5);
  const seamEnd = pt(1.02, 0.5);

  // Sculpted anatomical muscle group overlays synced directly to torso basis
  const chestMuscle = toPath([
    pt(0.08, isMale ? 10.6 : 8.2),
    pt(0.22, isMale ? 14.0 : 13.0),
    pt(0.39, isMale ? 11.5 : 9.4),
    pt(0.36, 2.0),
    pt(0.12, 1.5),
  ]);

  const backMuscle = toPath([
    pt(0.04, isMale ? -9.8 : -8.0),
    pt(0.30, isMale ? -12.6 : -10.2),
    pt(0.68, isMale ? -9.0 : -7.8),
    pt(0.84, isMale ? -9.8 : -9.0),
    pt(0.80, -2.2),
    pt(0.36, -2.8),
    pt(0.08, -2.0),
  ]);

  const coreMuscle = toPath([
    pt(0.42, isMale ? 10.8 : 8.4),
    pt(0.66, isMale ? 9.6 : 7.2),
    pt(0.88, isMale ? 9.8 : 8.6),
    pt(0.86, -0.8),
    pt(0.44, -0.5),
  ]);

  const hipsMuscle = toPath([
    pt(0.76, isMale ? 9.6 : 9.2),
    pt(0.96, isMale ? 10.6 : 10.2),
    pt(1.10, isMale ? -1.8 : -2.6),
    pt(0.95, isMale ? -12.0 : -14.2),
    pt(0.74, isMale ? -9.8 : -10.4),
  ]);

  const chestFibers: [Point, Point][] = [
    [pt(0.16, 2.5), pt(0.20, isMale ? 12.2 : 10.8)],
    [pt(0.27, 2.5), pt(0.31, isMale ? 11.4 : 9.8)],
  ];
  const backFibers: [Point, Point][] = [
    [pt(0.16, -3.2), pt(0.24, isMale ? -11.0 : -8.8)],
    [pt(0.36, -3.5), pt(0.44, isMale ? -10.6 : -8.6)],
    [pt(0.56, -3.2), pt(0.66, isMale ? -8.5 : -7.4)],
  ];
  const coreSegments: [Point, Point][] = [
    [pt(0.52, 0.2), pt(0.52, isMale ? 9.6 : 7.4)],
    [pt(0.64, 0.2), pt(0.64, isMale ? 9.2 : 6.8)],
    [pt(0.76, 0.2), pt(0.76, isMale ? 9.4 : 7.6)],
  ];

  const hipFibers: [Point, Point][] = [
    [pt(0.84, -2.5), pt(0.95, isMale ? -10.2 : -12.0)],
    [pt(0.86, 1.5), pt(0.96, isMale ? 8.8 : 8.6)],
  ];

  const waistBandL = pt(bottomStart + 0.02, isMale ? 10.4 : 8.8);
  const waistBandR = pt(bottomStart + 0.02, isMale ? -10.0 : -9.4);

  return {
    fx,
    fy,
    fullBody,
    topGarment,
    bottomGarment,
    seamStart,
    seamEnd,
    waistBandL,
    waistBandR,
    chestMuscle,
    backMuscle,
    coreMuscle,
    hipsMuscle,
    chestFibers,
    backFibers,
    coreSegments,
    hipFibers,
    chestPt: pt(0.24, 7.6),
    backPt: pt(0.38, -7.8),
    corePt: pt(0.64, 4.8),
    hipsPt: pt(0.92, -3.2),
  };
}

function buildLimbMusclePatch(
  a: Point,
  b: Point,
  tStart: number,
  tEnd: number,
  widthPos: number,
  widthNeg: number
): { path: string; fiber: [Point, Point]; center: Point } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const p0 = { x: a.x + dx * tStart, y: a.y + dy * tStart };
  const p1 = { x: a.x + dx * tEnd, y: a.y + dy * tEnd };
  const mid = { x: a.x + dx * ((tStart + tEnd) * 0.48), y: a.y + dy * ((tStart + tEnd) * 0.48) };

  const c1 = { x: mid.x + nx * widthPos, y: mid.y + ny * widthPos };
  const c2 = { x: mid.x - nx * widthNeg, y: mid.y - ny * widthNeg };

  const path = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Z`;
  const f0 = { x: a.x + dx * (tStart + 0.08), y: a.y + dy * (tStart + 0.08) };
  const f1 = { x: a.x + dx * (tEnd - 0.08), y: a.y + dy * (tEnd - 0.08) };

  return { path, fiber: [f0, f1], center: mid };
}

function buildTrainerShoe(ankle: Point, toe: Point): { body: string; sole: string } {
  const dx = toe.x - ankle.x;
  const dy = toe.y - ankle.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  let nx = -uy;
  let ny = ux;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }

  const heelTop = { x: ankle.x - ux * 5 + nx * 2.5, y: ankle.y - uy * 5 + ny * 2.5 };
  const heelBot = { x: ankle.x - ux * 6 - nx * 3.8, y: ankle.y - uy * 6 - ny * 3.8 };
  const toeBot = { x: toe.x + ux * 5.5 - nx * 3.4, y: toe.y + uy * 5.5 - ny * 3.4 };
  const toeTop = { x: toe.x + ux * 5.2 + nx * 2.6, y: toe.y + uy * 5.2 + ny * 2.6 };
  const instep = {
    x: (ankle.x + toe.x) * 0.5 + nx * 5.5,
    y: (ankle.y + toe.y) * 0.5 + ny * 5.5,
  };

  return {
    body: `M ${heelTop.x.toFixed(1)} ${heelTop.y.toFixed(1)} Q ${instep.x.toFixed(1)} ${instep.y.toFixed(1)} ${toeTop.x.toFixed(1)} ${toeTop.y.toFixed(1)} L ${toeBot.x.toFixed(1)} ${toeBot.y.toFixed(1)} L ${heelBot.x.toFixed(1)} ${heelBot.y.toFixed(1)} Z`,
    sole: `M ${heelBot.x.toFixed(1)} ${heelBot.y.toFixed(1)} L ${toeBot.x.toFixed(1)} ${toeBot.y.toFixed(1)}`,
  };
}

function buildSculptedHand(elbow: Point, hand: Point, scale: number): string {
  const dx = hand.x - elbow.x;
  const dy = hand.y - elbow.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const wristL = { x: hand.x - ux * 1.4 * scale + nx * 2.5 * scale, y: hand.y - uy * 1.4 * scale + ny * 2.5 * scale };
  const wristR = { x: hand.x - ux * 1.4 * scale - nx * 2.5 * scale, y: hand.y - uy * 1.4 * scale - ny * 2.5 * scale };
  const knuckleL = { x: hand.x + ux * 3.8 * scale + nx * 2.8 * scale, y: hand.y + uy * 3.8 * scale + ny * 2.8 * scale };
  const knuckleR = { x: hand.x + ux * 3.8 * scale - nx * 2.4 * scale, y: hand.y + uy * 3.8 * scale - ny * 2.4 * scale };
  const tip = { x: hand.x + ux * 6.4 * scale + nx * 0.2 * scale, y: hand.y + uy * 6.4 * scale + ny * 0.2 * scale };

  return [
    `M ${wristL.x.toFixed(1)} ${wristL.y.toFixed(1)}`,
    `Q ${knuckleL.x.toFixed(1)} ${knuckleL.y.toFixed(1)} ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`,
    `Q ${knuckleR.x.toFixed(1)} ${knuckleR.y.toFixed(1)} ${wristR.x.toFixed(1)} ${wristR.y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

const ANIMATIONS: Record<ExerciseAnimationId, AnimationSpec> = {
  hip_back_mobility: {
    cycleMs: 4200,
    prop: 'mat',
    activeZones: ['hips', 'back'],
    keyframes: [
      {
        t: 0,
        phase: { nl: 'Startpositie · Knie op mat', en: 'Start stance · Knee grounded' },
        pose: {
          head: { x: 162, y: 58 },
          neck: { x: 160, y: 73 },
          shoulder: { x: 158, y: 80 },
          hip: { x: 156, y: 123 },
          elbowF: { x: 176, y: 100 },
          handF: { x: 196, y: 108 },
          elbowB: { x: 144, y: 102 },
          handB: { x: 152, y: 122 },
          kneeF: { x: 199, y: 113 },
          ankleF: { x: 202, y: 148 },
          toeF: { x: 215, y: 150 },
          kneeB: { x: 136, y: 149 },
          ankleB: { x: 96, y: 149 },
          toeB: { x: 86, y: 146 },
          facing: 1,
        },
      },
      {
        t: 0.38,
        phase: { nl: 'Heup naar voren · Borst openen', en: 'Drive hip forward · Open chest' },
        pose: {
          head: { x: 176, y: 56 },
          neck: { x: 174, y: 71 },
          shoulder: { x: 171, y: 78 },
          hip: { x: 178, y: 126 },
          elbowF: { x: 178, y: 47 },
          handF: { x: 184, y: 21 },
          elbowB: { x: 156, y: 53 },
          handB: { x: 162, y: 27 },
          kneeF: { x: 216, y: 112 },
          ankleF: { x: 204, y: 148 },
          toeF: { x: 217, y: 150 },
          kneeB: { x: 132, y: 149 },
          ankleB: { x: 92, y: 149 },
          toeB: { x: 82, y: 146 },
          facing: 1,
        },
      },
      {
        t: 0.65,
        phase: { nl: '2 sec strekking vasthouden · Uitademen', en: 'Hold stretch 2s · Exhale slowly' },
        pose: {
          head: { x: 174, y: 54 },
          neck: { x: 172, y: 69 },
          shoulder: { x: 169, y: 76 },
          hip: { x: 181, y: 128 },
          elbowF: { x: 172, y: 43 },
          handF: { x: 175, y: 18 },
          elbowB: { x: 152, y: 49 },
          handB: { x: 155, y: 24 },
          kneeF: { x: 220, y: 112 },
          ankleF: { x: 204, y: 148 },
          toeF: { x: 217, y: 150 },
          kneeB: { x: 132, y: 149 },
          ankleB: { x: 92, y: 149 },
          toeB: { x: 82, y: 146 },
          facing: 1,
        },
      },
      {
        t: 1,
        phase: { nl: 'Rustig terug naar neutraal', en: 'Return smoothly to neutral' },
        pose: {
          head: { x: 162, y: 58 },
          neck: { x: 160, y: 73 },
          shoulder: { x: 158, y: 80 },
          hip: { x: 156, y: 123 },
          elbowF: { x: 176, y: 100 },
          handF: { x: 196, y: 108 },
          elbowB: { x: 144, y: 102 },
          handB: { x: 152, y: 122 },
          kneeF: { x: 199, y: 113 },
          ankleF: { x: 202, y: 148 },
          toeF: { x: 215, y: 150 },
          kneeB: { x: 136, y: 149 },
          ankleB: { x: 96, y: 149 },
          toeB: { x: 86, y: 146 },
          facing: 1,
        },
      },
    ],
  },
  pushup_incline: {
    cycleMs: 3200,
    prop: 'incline_bench',
    activeZones: ['chest', 'arms', 'core'],
    keyframes: [
      {
        t: 0,
        phase: { nl: 'Strakke lijn · Armen gestrekt', en: 'Rigid plank · Arms locked' },
        pose: {
          head: { x: 226, y: 49 },
          neck: { x: 214, y: 60 },
          shoulder: { x: 205, y: 68 },
          hip: { x: 152, y: 101 },
          elbowF: { x: 214, y: 92 },
          handF: { x: 222, y: 114 },
          elbowB: { x: 207, y: 93 },
          handB: { x: 216, y: 114 },
          kneeF: { x: 114, y: 125 },
          ankleF: { x: 78, y: 147 },
          toeF: { x: 83, y: 151 },
          kneeB: { x: 112, y: 127 },
          ankleB: { x: 74, y: 148 },
          toeB: { x: 79, y: 151 },
          facing: 1,
        },
      },
      {
        t: 0.45,
        phase: { nl: 'Gecontroleerd zakken (2 sec)', en: 'Controlled lower (2 sec)' },
        pose: {
          head: { x: 239, y: 76 },
          neck: { x: 226, y: 85 },
          shoulder: { x: 214, y: 92 },
          hip: { x: 155, y: 116 },
          elbowF: { x: 194, y: 104 },
          handF: { x: 222, y: 114 },
          elbowB: { x: 189, y: 106 },
          handB: { x: 216, y: 114 },
          kneeF: { x: 115, y: 133 },
          ankleF: { x: 78, y: 147 },
          toeF: { x: 83, y: 151 },
          kneeB: { x: 113, y: 135 },
          ankleB: { x: 74, y: 148 },
          toeB: { x: 79, y: 151 },
          facing: 1,
        },
      },
      {
        t: 0.58,
        phase: { nl: 'Borst richting rand · Ellebogen 45°', en: 'Chest to edge · Elbows 45°' },
        pose: {
          head: { x: 240, y: 78 },
          neck: { x: 227, y: 87 },
          shoulder: { x: 215, y: 94 },
          hip: { x: 155, y: 117 },
          elbowF: { x: 193, y: 105 },
          handF: { x: 222, y: 114 },
          elbowB: { x: 188, y: 107 },
          handB: { x: 216, y: 114 },
          kneeF: { x: 115, y: 134 },
          ankleF: { x: 78, y: 147 },
          toeF: { x: 83, y: 151 },
          kneeB: { x: 113, y: 136 },
          ankleB: { x: 74, y: 148 },
          toeB: { x: 79, y: 151 },
          facing: 1,
        },
      },
      {
        t: 1,
        phase: { nl: 'Krachtig uitdrukken', en: 'Press cleanly to top' },
        pose: {
          head: { x: 226, y: 49 },
          neck: { x: 214, y: 60 },
          shoulder: { x: 205, y: 68 },
          hip: { x: 152, y: 101 },
          elbowF: { x: 214, y: 92 },
          handF: { x: 222, y: 114 },
          elbowB: { x: 207, y: 93 },
          handB: { x: 216, y: 114 },
          kneeF: { x: 114, y: 125 },
          ankleF: { x: 78, y: 147 },
          toeF: { x: 83, y: 151 },
          kneeB: { x: 112, y: 127 },
          ankleB: { x: 74, y: 148 },
          toeB: { x: 79, y: 151 },
          facing: 1,
        },
      },
    ],
  },
  pushup_floor: {
    cycleMs: 2800,
    prop: 'mat',
    activeZones: ['chest', 'arms', 'core'],
    keyframes: [
      {
        t: 0,
        phase: { nl: 'Hoge plank · Romp aangespannen', en: 'High plank · Core braced' },
        pose: {
          head: { x: 240, y: 94 },
          neck: { x: 226, y: 101 },
          shoulder: { x: 214, y: 106 },
          hip: { x: 154, y: 119 },
          elbowF: { x: 216, y: 128 },
          handF: { x: 218, y: 149 },
          elbowB: { x: 208, y: 129 },
          handB: { x: 210, y: 149 },
          kneeF: { x: 112, y: 132 },
          ankleF: { x: 74, y: 146 },
          toeF: { x: 77, y: 151 },
          kneeB: { x: 110, y: 134 },
          ankleB: { x: 70, y: 147 },
          toeB: { x: 73, y: 151 },
          facing: 1,
        },
      },
      {
        t: 0.48,
        phase: { nl: 'Zakken tot vlak boven mat', en: 'Lower just above mat' },
        pose: {
          head: { x: 246, y: 124 },
          neck: { x: 232, y: 131 },
          shoulder: { x: 218, y: 134 },
          hip: { x: 156, y: 138 },
          elbowF: { x: 196, y: 126 },
          handF: { x: 218, y: 149 },
          elbowB: { x: 190, y: 128 },
          handB: { x: 210, y: 149 },
          kneeF: { x: 113, y: 142 },
          ankleF: { x: 74, y: 147 },
          toeF: { x: 77, y: 151 },
          kneeB: { x: 111, y: 143 },
          ankleB: { x: 70, y: 148 },
          toeB: { x: 73, y: 151 },
          facing: 1,
        },
      },
      {
        t: 0.62,
        phase: { nl: 'Korte pauze · Explosief omhoog', en: 'Brief pause · Drive up' },
        pose: {
          head: { x: 246, y: 125 },
          neck: { x: 232, y: 132 },
          shoulder: { x: 218, y: 135 },
          hip: { x: 156, y: 139 },
          elbowF: { x: 195, y: 126 },
          handF: { x: 218, y: 149 },
          elbowB: { x: 189, y: 128 },
          handB: { x: 210, y: 149 },
          kneeF: { x: 113, y: 142 },
          ankleF: { x: 74, y: 147 },
          toeF: { x: 77, y: 151 },
          kneeB: { x: 111, y: 143 },
          ankleB: { x: 70, y: 148 },
          toeB: { x: 73, y: 151 },
          facing: 1,
        },
      },
      {
        t: 1,
        phase: { nl: 'Volledig uitstrekken', en: 'Full lockout' },
        pose: {
          head: { x: 240, y: 94 },
          neck: { x: 226, y: 101 },
          shoulder: { x: 214, y: 106 },
          hip: { x: 154, y: 119 },
          elbowF: { x: 216, y: 128 },
          handF: { x: 218, y: 149 },
          elbowB: { x: 208, y: 129 },
          handB: { x: 210, y: 149 },
          kneeF: { x: 112, y: 132 },
          ankleF: { x: 74, y: 146 },
          toeF: { x: 77, y: 151 },
          kneeB: { x: 110, y: 134 },
          ankleB: { x: 70, y: 147 },
          toeB: { x: 73, y: 151 },
          facing: 1,
        },
      },
    ],
  },
  plank_core: {
    cycleMs: 3600,
    prop: 'mat',
    activeZones: ['core', 'back'],
    keyframes: [
      {
        t: 0,
        phase: { nl: 'Ellebogen onder schouders · Rechte lijn', en: 'Elbows under shoulders · Straight line' },
        pose: {
          head: { x: 240, y: 114 },
          neck: { x: 226, y: 118 },
          shoulder: { x: 212, y: 121 },
          hip: { x: 152, y: 126 },
          elbowF: { x: 212, y: 148 },
          handF: { x: 242, y: 148 },
          elbowB: { x: 205, y: 148 },
          handB: { x: 234, y: 148 },
          kneeF: { x: 112, y: 136 },
          ankleF: { x: 72, y: 146 },
          toeF: { x: 76, y: 151 },
          kneeB: { x: 110, y: 137 },
          ankleB: { x: 68, y: 147 },
          toeB: { x: 72, y: 151 },
          facing: 1,
        },
      },
      {
        t: 0.5,
        phase: { nl: 'Bekken kantelen · Buik & billen spannen', en: 'Tuck pelvis · Brace core & glutes' },
        pose: {
          head: { x: 243, y: 112 },
          neck: { x: 229, y: 116 },
          shoulder: { x: 215, y: 118 },
          hip: { x: 153, y: 121 },
          elbowF: { x: 212, y: 148 },
          handF: { x: 242, y: 148 },
          elbowB: { x: 205, y: 148 },
          handB: { x: 234, y: 148 },
          kneeF: { x: 112, y: 133 },
          ankleF: { x: 73, y: 146 },
          toeF: { x: 77, y: 151 },
          kneeB: { x: 110, y: 134 },
          ankleB: { x: 69, y: 147 },
          toeB: { x: 73, y: 151 },
          facing: 1,
        },
      },
      {
        t: 1,
        phase: { nl: 'Rustig doorademen · Vasthouden', en: 'Steady nasal breathing · Hold' },
        pose: {
          head: { x: 240, y: 114 },
          neck: { x: 226, y: 118 },
          shoulder: { x: 212, y: 121 },
          hip: { x: 152, y: 126 },
          elbowF: { x: 212, y: 148 },
          handF: { x: 242, y: 148 },
          elbowB: { x: 205, y: 148 },
          handB: { x: 234, y: 148 },
          kneeF: { x: 112, y: 136 },
          ankleF: { x: 72, y: 146 },
          toeF: { x: 76, y: 151 },
          kneeB: { x: 110, y: 137 },
          ankleB: { x: 68, y: 147 },
          toeB: { x: 72, y: 151 },
          facing: 1,
        },
      },
    ],
  },
  back_ywt: {
    cycleMs: 3800,
    prop: 'mat',
    activeZones: ['back', 'hips'],
    keyframes: [
      {
        t: 0,
        phase: { nl: 'Buikligging · Armen gestrekt vooruit (Y)', en: 'Prone start · Arms forward (Y)' },
        pose: {
          head: { x: 226, y: 141 },
          neck: { x: 213, y: 144 },
          shoulder: { x: 200, y: 145 },
          hip: { x: 144, y: 147 },
          elbowF: { x: 234, y: 145 },
          handF: { x: 266, y: 145 },
          elbowB: { x: 230, y: 147 },
          handB: { x: 260, y: 147 },
          kneeF: { x: 102, y: 147 },
          ankleF: { x: 64, y: 148 },
          toeF: { x: 54, y: 145 },
          kneeB: { x: 100, y: 148 },
          ankleB: { x: 62, y: 149 },
          toeB: { x: 52, y: 146 },
          facing: 1,
        },
      },
      {
        t: 0.4,
        phase: { nl: 'Borst optillen · Ellebogen naar achteren (W)', en: 'Lift chest · Squeeze elbows back (W)' },
        pose: {
          head: { x: 226, y: 116 },
          neck: { x: 213, y: 124 },
          shoulder: { x: 200, y: 130 },
          hip: { x: 144, y: 147 },
          elbowF: { x: 174, y: 110 },
          handF: { x: 204, y: 98 },
          elbowB: { x: 178, y: 114 },
          handB: { x: 208, y: 104 },
          kneeF: { x: 102, y: 143 },
          ankleF: { x: 64, y: 137 },
          toeF: { x: 54, y: 133 },
          kneeB: { x: 100, y: 144 },
          ankleB: { x: 62, y: 138 },
          toeB: { x: 52, y: 134 },
          facing: 1,
        },
      },
      {
        t: 0.68,
        phase: { nl: 'Schouderbladen 2 sec samenknijpen', en: 'Hold shoulder-blade squeeze 2s' },
        pose: {
          head: { x: 226, y: 114 },
          neck: { x: 213, y: 122 },
          shoulder: { x: 200, y: 128 },
          hip: { x: 144, y: 147 },
          elbowF: { x: 170, y: 108 },
          handF: { x: 198, y: 96 },
          elbowB: { x: 174, y: 112 },
          handB: { x: 202, y: 102 },
          kneeF: { x: 102, y: 142 },
          ankleF: { x: 64, y: 135 },
          toeF: { x: 54, y: 131 },
          kneeB: { x: 100, y: 143 },
          ankleB: { x: 62, y: 136 },
          toeB: { x: 52, y: 132 },
          facing: 1,
        },
      },
      {
        t: 1,
        phase: { nl: 'Gecontroleerd terug laten zakken', en: 'Lower under control' },
        pose: {
          head: { x: 226, y: 141 },
          neck: { x: 213, y: 144 },
          shoulder: { x: 200, y: 145 },
          hip: { x: 144, y: 147 },
          elbowF: { x: 234, y: 145 },
          handF: { x: 266, y: 145 },
          elbowB: { x: 230, y: 147 },
          handB: { x: 260, y: 147 },
          kneeF: { x: 102, y: 147 },
          ankleF: { x: 64, y: 148 },
          toeF: { x: 54, y: 145 },
          kneeB: { x: 100, y: 148 },
          ankleB: { x: 62, y: 149 },
          toeB: { x: 52, y: 146 },
          facing: 1,
        },
      },
    ],
  },
  inverted_row: {
    cycleMs: 3200,
    prop: 'bar',
    activeZones: ['back', 'arms', 'core'],
    keyframes: [
      {
        t: 0,
        phase: { nl: 'Uitgehangen · Schouders actief', en: 'Dead hang · Shoulders engaged' },
        pose: {
          head: { x: 102, y: 110 },
          neck: { x: 115, y: 115 },
          shoulder: { x: 126, y: 118 },
          hip: { x: 184, y: 131 },
          elbowF: { x: 128, y: 84 },
          handF: { x: 130, y: 52 },
          elbowB: { x: 135, y: 84 },
          handB: { x: 138, y: 52 },
          kneeF: { x: 224, y: 141 },
          ankleF: { x: 256, y: 148 },
          toeF: { x: 261, y: 138 },
          kneeB: { x: 222, y: 142 },
          ankleB: { x: 252, y: 148 },
          toeB: { x: 257, y: 138 },
          facing: -1,
        },
      },
      {
        t: 0.45,
        phase: { nl: 'Borst naar stang trekken', en: 'Pull chest toward bar' },
        pose: {
          head: { x: 102, y: 65 },
          neck: { x: 115, y: 73 },
          shoulder: { x: 128, y: 80 },
          hip: { x: 188, y: 112 },
          elbowF: { x: 108, y: 98 },
          handF: { x: 130, y: 52 },
          elbowB: { x: 115, y: 98 },
          handB: { x: 138, y: 52 },
          kneeF: { x: 226, y: 132 },
          ankleF: { x: 256, y: 148 },
          toeF: { x: 261, y: 138 },
          kneeB: { x: 224, y: 133 },
          ankleB: { x: 252, y: 148 },
          toeB: { x: 257, y: 138 },
          facing: -1,
        },
      },
      {
        t: 0.62,
        phase: { nl: 'Bovenin 2 sec vasthouden', en: 'Pause 2s at top' },
        pose: {
          head: { x: 102, y: 64 },
          neck: { x: 115, y: 72 },
          shoulder: { x: 128, y: 79 },
          hip: { x: 188, y: 111 },
          elbowF: { x: 107, y: 97 },
          handF: { x: 130, y: 52 },
          elbowB: { x: 114, y: 97 },
          handB: { x: 138, y: 52 },
          kneeF: { x: 226, y: 132 },
          ankleF: { x: 256, y: 148 },
          toeF: { x: 261, y: 138 },
          kneeB: { x: 224, y: 133 },
          ankleB: { x: 252, y: 148 },
          toeB: { x: 257, y: 138 },
          facing: -1,
        },
      },
      {
        t: 1,
        phase: { nl: 'Langzaam laten zakken', en: 'Controlled eccentric lower' },
        pose: {
          head: { x: 102, y: 110 },
          neck: { x: 115, y: 115 },
          shoulder: { x: 126, y: 118 },
          hip: { x: 184, y: 131 },
          elbowF: { x: 128, y: 84 },
          handF: { x: 130, y: 52 },
          elbowB: { x: 135, y: 84 },
          handB: { x: 138, y: 52 },
          kneeF: { x: 224, y: 141 },
          ankleF: { x: 256, y: 148 },
          toeF: { x: 261, y: 138 },
          kneeB: { x: 222, y: 142 },
          ankleB: { x: 252, y: 148 },
          toeB: { x: 257, y: 138 },
          facing: -1,
        },
      },
    ],
  },
  hollow_hold: {
    cycleMs: 3400,
    prop: 'mat',
    activeZones: ['core', 'hips'],
    keyframes: [
      {
        t: 0,
        phase: { nl: 'Onderrug in de mat drukken', en: 'Press lower back into mat' },
        pose: {
          head: { x: 98, y: 120 },
          neck: { x: 110, y: 127 },
          shoulder: { x: 122, y: 133 },
          hip: { x: 170, y: 145 },
          elbowF: { x: 86, y: 113 },
          handF: { x: 58, y: 101 },
          elbowB: { x: 90, y: 117 },
          handB: { x: 64, y: 106 },
          kneeF: { x: 214, y: 134 },
          ankleF: { x: 252, y: 119 },
          toeF: { x: 264, y: 113 },
          kneeB: { x: 212, y: 136 },
          ankleB: { x: 250, y: 122 },
          toeB: { x: 262, y: 116 },
          facing: -1,
        },
      },
      {
        t: 0.5,
        phase: { nl: 'Ribben laag · Spanning vasthouden', en: 'Ribs tucked · Hold full tension' },
        pose: {
          head: { x: 94, y: 114 },
          neck: { x: 107, y: 122 },
          shoulder: { x: 120, y: 129 },
          hip: { x: 170, y: 146 },
          elbowF: { x: 82, y: 105 },
          handF: { x: 54, y: 91 },
          elbowB: { x: 86, y: 109 },
          handB: { x: 60, y: 96 },
          kneeF: { x: 214, y: 138 },
          ankleF: { x: 254, y: 127 },
          toeF: { x: 266, y: 122 },
          kneeB: { x: 212, y: 140 },
          ankleB: { x: 252, y: 130 },
          toeB: { x: 264, y: 125 },
          facing: -1,
        },
      },
      {
        t: 1,
        phase: { nl: 'Gecontroleerd doorademen', en: 'Controlled steady breathing' },
        pose: {
          head: { x: 98, y: 120 },
          neck: { x: 110, y: 127 },
          shoulder: { x: 122, y: 133 },
          hip: { x: 170, y: 145 },
          elbowF: { x: 86, y: 113 },
          handF: { x: 58, y: 101 },
          elbowB: { x: 90, y: 117 },
          handB: { x: 64, y: 106 },
          kneeF: { x: 214, y: 134 },
          ankleF: { x: 252, y: 119 },
          toeF: { x: 264, y: 113 },
          kneeB: { x: 212, y: 136 },
          ankleB: { x: 250, y: 122 },
          toeB: { x: 262, y: 116 },
          facing: -1,
        },
      },
    ],
  },
  split_squat: {
    cycleMs: 3000,
    prop: 'mat',
    activeZones: ['legs', 'hips'],
    keyframes: [
      {
        t: 0,
        phase: { nl: 'Uitvalspas · Romp rechtop', en: 'Split stance · Tall torso' },
        pose: {
          head: { x: 162, y: 25 },
          neck: { x: 161, y: 39 },
          shoulder: { x: 160, y: 46 },
          hip: { x: 160, y: 88 },
          elbowF: { x: 175, y: 68 },
          handF: { x: 184, y: 84 },
          elbowB: { x: 148, y: 70 },
          handB: { x: 152, y: 86 },
          kneeF: { x: 190, y: 116 },
          ankleF: { x: 204, y: 148 },
          toeF: { x: 217, y: 150 },
          kneeB: { x: 138, y: 118 },
          ankleB: { x: 116, y: 145 },
          toeB: { x: 123, y: 150 },
          facing: 1,
        },
      },
      {
        t: 0.48,
        phase: { nl: 'Recht omlaag · Knie boven mat', en: 'Drop vertically · Hover knee' },
        pose: {
          head: { x: 164, y: 53 },
          neck: { x: 163, y: 67 },
          shoulder: { x: 162, y: 74 },
          hip: { x: 162, y: 114 },
          elbowF: { x: 184, y: 92 },
          handF: { x: 202, y: 84 },
          elbowB: { x: 172, y: 94 },
          handB: { x: 192, y: 86 },
          kneeF: { x: 206, y: 112 },
          ankleF: { x: 204, y: 148 },
          toeF: { x: 217, y: 150 },
          kneeB: { x: 152, y: 143 },
          ankleB: { x: 116, y: 145 },
          toeB: { x: 123, y: 150 },
          facing: 1,
        },
      },
      {
        t: 1,
        phase: { nl: 'Uitduwen via voorste hak', en: 'Drive up through front heel' },
        pose: {
          head: { x: 162, y: 25 },
          neck: { x: 161, y: 39 },
          shoulder: { x: 160, y: 46 },
          hip: { x: 160, y: 88 },
          elbowF: { x: 175, y: 68 },
          handF: { x: 184, y: 84 },
          elbowB: { x: 148, y: 70 },
          handB: { x: 152, y: 86 },
          kneeF: { x: 190, y: 116 },
          ankleF: { x: 204, y: 148 },
          toeF: { x: 217, y: 150 },
          kneeB: { x: 138, y: 118 },
          ankleB: { x: 116, y: 145 },
          toeB: { x: 123, y: 150 },
          facing: 1,
        },
      },
    ],
  },
  squat_burpee: {
    cycleMs: 3600,
    prop: 'mat',
    activeZones: ['legs', 'core', 'chest'],
    keyframes: [
      {
        t: 0,
        phase: { nl: '1. Diepe squat · Handen naar vloer', en: '1. Deep squat · Hands down' },
        pose: {
          head: { x: 183, y: 81 },
          neck: { x: 175, y: 92 },
          shoulder: { x: 168, y: 99 },
          hip: { x: 136, y: 120 },
          elbowF: { x: 184, y: 124 },
          handF: { x: 192, y: 149 },
          elbowB: { x: 176, y: 125 },
          handB: { x: 184, y: 149 },
          kneeF: { x: 176, y: 118 },
          ankleF: { x: 154, y: 148 },
          toeF: { x: 167, y: 150 },
          kneeB: { x: 172, y: 120 },
          ankleB: { x: 148, y: 148 },
          toeB: { x: 161, y: 150 },
          facing: 1,
        },
      },
      {
        t: 0.35,
        phase: { nl: '2. Uitstappen naar strakke plank', en: '2. Kick back to rigid plank' },
        pose: {
          head: { x: 238, y: 94 },
          neck: { x: 224, y: 101 },
          shoulder: { x: 212, y: 106 },
          hip: { x: 152, y: 119 },
          elbowF: { x: 214, y: 128 },
          handF: { x: 216, y: 149 },
          elbowB: { x: 206, y: 129 },
          handB: { x: 208, y: 149 },
          kneeF: { x: 110, y: 132 },
          ankleF: { x: 72, y: 146 },
          toeF: { x: 75, y: 151 },
          kneeB: { x: 108, y: 134 },
          ankleB: { x: 68, y: 147 },
          toeB: { x: 71, y: 151 },
          facing: 1,
        },
      },
      {
        t: 0.65,
        phase: { nl: '3. Voeten aantrekken onder heupen', en: '3. Snap feet under hips' },
        pose: {
          head: { x: 183, y: 81 },
          neck: { x: 175, y: 92 },
          shoulder: { x: 168, y: 99 },
          hip: { x: 136, y: 120 },
          elbowF: { x: 184, y: 124 },
          handF: { x: 192, y: 149 },
          elbowB: { x: 176, y: 125 },
          handB: { x: 184, y: 149 },
          kneeF: { x: 176, y: 118 },
          ankleF: { x: 154, y: 148 },
          toeF: { x: 167, y: 150 },
          kneeB: { x: 172, y: 120 },
          ankleB: { x: 148, y: 148 },
          toeB: { x: 161, y: 150 },
          facing: 1,
        },
      },
      {
        t: 0.85,
        phase: { nl: '4. Explosief opstrekken', en: '4. Explosive tall drive' },
        pose: {
          head: { x: 162, y: 24 },
          neck: { x: 161, y: 37 },
          shoulder: { x: 160, y: 44 },
          hip: { x: 160, y: 88 },
          elbowF: { x: 162, y: 24 },
          handF: { x: 164, y: 9 },
          elbowB: { x: 154, y: 26 },
          handB: { x: 156, y: 11 },
          kneeF: { x: 162, y: 118 },
          ankleF: { x: 160, y: 146 },
          toeF: { x: 173, y: 149 },
          kneeB: { x: 156, y: 118 },
          ankleB: { x: 154, y: 146 },
          toeB: { x: 167, y: 149 },
          facing: 1,
        },
      },
      {
        t: 1,
        phase: { nl: '1. Diepe squat · Handen naar vloer', en: '1. Deep squat · Hands down' },
        pose: {
          head: { x: 183, y: 81 },
          neck: { x: 175, y: 92 },
          shoulder: { x: 168, y: 99 },
          hip: { x: 136, y: 120 },
          elbowF: { x: 184, y: 124 },
          handF: { x: 192, y: 149 },
          elbowB: { x: 176, y: 125 },
          handB: { x: 184, y: 149 },
          kneeF: { x: 176, y: 118 },
          ankleF: { x: 154, y: 148 },
          toeF: { x: 167, y: 150 },
          kneeB: { x: 172, y: 120 },
          ankleB: { x: 148, y: 148 },
          toeB: { x: 161, y: 150 },
          facing: 1,
        },
      },
    ],
  },

  /* 10. Kettlebell Swing (Hip Hinge -> Explosive Drive -> Chest Float) */
  kettlebell_swing: {
    cycleMs: 2100,
    prop: 'kettlebell',
    activeZones: ['hips', 'back', 'legs'],
    keyframes: [
      {
        t: 0,
        phase: {
          nl: '1. Heupscharnier · Rug recht',
          en: '1. Hip hinge · Flat back',
        },
        pose: {
          head: { x: 194, y: 66 },
          neck: { x: 182, y: 74 },
          shoulder: { x: 172, y: 79 },
          hip: { x: 130, y: 96 },
          elbowF: { x: 160, y: 102 },
          handF: { x: 145, y: 120 },
          elbowB: { x: 154, y: 103 },
          handB: { x: 140, y: 121 },
          kneeF: { x: 164, y: 120 },
          ankleF: { x: 158, y: 148 },
          toeF: { x: 172, y: 150 },
          kneeB: { x: 156, y: 121 },
          ankleB: { x: 150, y: 148 },
          toeB: { x: 164, y: 150 },
          facing: 1,
        },
      },
      {
        t: 0.45,
        phase: {
          nl: '2. Explosieve heupstrekking',
          en: '2. Explosive hip snap',
        },
        pose: {
          head: { x: 160, y: 31 },
          neck: { x: 158, y: 44 },
          shoulder: { x: 156, y: 51 },
          hip: { x: 158, y: 94 },
          elbowF: { x: 185, y: 57 },
          handF: { x: 212, y: 62 },
          elbowB: { x: 181, y: 59 },
          handB: { x: 208, y: 64 },
          kneeF: { x: 160, y: 122 },
          ankleF: { x: 158, y: 148 },
          toeF: { x: 172, y: 150 },
          kneeB: { x: 152, y: 122 },
          ankleB: { x: 150, y: 148 },
          toeB: { x: 164, y: 150 },
          facing: 1,
        },
      },
      {
        t: 0.62,
        phase: {
          nl: '3. Zweefmoment · Core strak',
          en: '3. Top float · Core braced',
        },
        pose: {
          head: { x: 160, y: 31 },
          neck: { x: 158, y: 44 },
          shoulder: { x: 156, y: 51 },
          hip: { x: 158, y: 94 },
          elbowF: { x: 186, y: 56 },
          handF: { x: 214, y: 60 },
          elbowB: { x: 182, y: 58 },
          handB: { x: 210, y: 62 },
          kneeF: { x: 160, y: 122 },
          ankleF: { x: 158, y: 148 },
          toeF: { x: 172, y: 150 },
          kneeB: { x: 152, y: 122 },
          ankleB: { x: 150, y: 148 },
          toeB: { x: 164, y: 150 },
          facing: 1,
        },
      },
      {
        t: 1,
        phase: {
          nl: '1. Heupscharnier · Rug recht',
          en: '1. Hip hinge · Flat back',
        },
        pose: {
          head: { x: 194, y: 66 },
          neck: { x: 182, y: 74 },
          shoulder: { x: 172, y: 79 },
          hip: { x: 130, y: 96 },
          elbowF: { x: 160, y: 102 },
          handF: { x: 145, y: 120 },
          elbowB: { x: 154, y: 103 },
          handB: { x: 140, y: 121 },
          kneeF: { x: 164, y: 120 },
          ankleF: { x: 158, y: 148 },
          toeF: { x: 172, y: 150 },
          kneeB: { x: 156, y: 121 },
          ankleB: { x: 150, y: 148 },
          toeB: { x: 164, y: 150 },
          facing: 1,
        },
      },
    ],
  },

  /* 11. Kettlebell Goblet Squat */
  kettlebell_goblet_squat: {
    cycleMs: 2800,
    prop: 'kettlebell',
    activeZones: ['legs', 'hips', 'core'],
    keyframes: [
      {
        t: 0,
        phase: {
          nl: '1. Kettlebell voor borst · Rechtop',
          en: '1. Kettlebell racked · Tall chest',
        },
        pose: {
          head: { x: 160, y: 30 },
          neck: { x: 158, y: 43 },
          shoulder: { x: 156, y: 50 },
          hip: { x: 154, y: 94 },
          elbowF: { x: 167, y: 72 },
          handF: { x: 182, y: 60 },
          elbowB: { x: 162, y: 73 },
          handB: { x: 177, y: 61 },
          kneeF: { x: 160, y: 122 },
          ankleF: { x: 158, y: 148 },
          toeF: { x: 172, y: 150 },
          kneeB: { x: 152, y: 122 },
          ankleB: { x: 150, y: 148 },
          toeB: { x: 164, y: 150 },
          facing: 1,
        },
      },
      {
        t: 0.45,
        phase: {
          nl: '2. Diepe squat · Ellebogen laag',
          en: '2. Deep squat · Elbows tucked',
        },
        pose: {
          head: { x: 166, y: 64 },
          neck: { x: 162, y: 76 },
          shoulder: { x: 158, y: 83 },
          hip: { x: 132, y: 124 },
          elbowF: { x: 172, y: 103 },
          handF: { x: 186, y: 91 },
          elbowB: { x: 166, y: 104 },
          handB: { x: 181, y: 92 },
          kneeF: { x: 178, y: 118 },
          ankleF: { x: 158, y: 148 },
          toeF: { x: 172, y: 150 },
          kneeB: { x: 170, y: 119 },
          ankleB: { x: 150, y: 148 },
          toeB: { x: 164, y: 150 },
          facing: 1,
        },
      },
      {
        t: 0.62,
        phase: {
          nl: '3. Kort vasthouden · Rechte rug',
          en: '3. Brief pause · Upright torso',
        },
        pose: {
          head: { x: 166, y: 64 },
          neck: { x: 162, y: 76 },
          shoulder: { x: 158, y: 83 },
          hip: { x: 132, y: 124 },
          elbowF: { x: 172, y: 103 },
          handF: { x: 186, y: 91 },
          elbowB: { x: 166, y: 104 },
          handB: { x: 181, y: 92 },
          kneeF: { x: 178, y: 118 },
          ankleF: { x: 158, y: 148 },
          toeF: { x: 172, y: 150 },
          kneeB: { x: 170, y: 119 },
          ankleB: { x: 150, y: 148 },
          toeB: { x: 164, y: 150 },
          facing: 1,
        },
      },
      {
        t: 1,
        phase: {
          nl: '1. Kettlebell voor borst · Rechtop',
          en: '1. Kettlebell racked · Tall chest',
        },
        pose: {
          head: { x: 160, y: 30 },
          neck: { x: 158, y: 43 },
          shoulder: { x: 156, y: 50 },
          hip: { x: 154, y: 94 },
          elbowF: { x: 167, y: 72 },
          handF: { x: 182, y: 60 },
          elbowB: { x: 162, y: 73 },
          handB: { x: 177, y: 61 },
          kneeF: { x: 160, y: 122 },
          ankleF: { x: 158, y: 148 },
          toeF: { x: 172, y: 150 },
          kneeB: { x: 152, y: 122 },
          ankleB: { x: 150, y: 148 },
          toeB: { x: 164, y: 150 },
          facing: 1,
        },
      },
    ],
  },
};

interface ExerciseAnimatorProps {
  animationId: ExerciseAnimationId;
  appearance: FigureAppearance;
  lang: Language;
  fillContainer?: boolean;
  showControls?: boolean;
  paused?: boolean;
  onBodyTypeChange?: (next: BodyType) => void;
  onOpenColorPicker?: () => void;
}

export function ExerciseAnimator({
  animationId,
  appearance,
  lang,
  fillContainer = false,
  showControls = false,
  paused: externalPaused = false,
  onBodyTypeChange,
  onOpenColorPicker,
}: ExerciseAnimatorProps) {
  const uid = useId().replace(/:/g, '');
  const spec = ANIMATIONS[animationId] ?? ANIMATIONS.pushup_incline;
  const activePhenotype: PhenotypeId = appearance.phenotype ?? 'europe';
  const isKettlebellAnim =
    animationId === 'kettlebell_swing' ||
    animationId === 'kettlebell_goblet_squat';
  const genderedPair =
    animationId === 'hip_back_mobility'
      ? PHENOTYPE_HIP_SETS[activePhenotype]
      : isKettlebellAnim
        ? PHENOTYPE_KB_SETS[activePhenotype]
        : (NANO_BANANA_ANIMATIONS[animationId] ??
          NANO_BANANA_ANIMATIONS.pushup_incline);
  const rawBananaPair = genderedPair[appearance.bodyType];
  const bananaPair: NanoBananaFrameSet =
    animationId === 'kettlebell_goblet_squat'
      ? {
          ...rawBananaPair,
          startLabel: { nl: 'Start · Zakken', en: 'Start · Load' },
          midLabel: { nl: 'Mid · Uitduwen', en: 'Mid · Drive Up' },
          peakLabel: { nl: 'Piek · Lockout', en: 'Peak · Lockout' },
        }
      : rawBananaPair;
  const isNativePhenotypeHero =
    (animationId === 'hip_back_mobility' || isKettlebellAnim) &&
    activePhenotype !== 'europe';
  const nativeBaseSkin = isNativePhenotypeHero
    ? PHENOTYPES[activePhenotype].defaultSkin
    : 'warm_light';
  const isTwoPoseStudio =
    bananaPair.startSrc !== bananaPair.peakSrc &&
    bananaPair.midSrc === bananaPair.peakSrc;

  const [bananaImgFailed, setBananaImgFailed] = useState(false);
  const [internalPaused, setInternalPaused] = useState(false);
  const [lockedPhase, setLockedPhase] = useState<'start' | 'mid' | 'peak' | null>(null);
  const [showMuscles, setShowMuscles] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5>(1);
  const [progress, setProgress] = useState(0);

  const preferredStyle = appearance.visualStyle ?? 'studio';
  const activeView: 'banana' | '2d' =
    preferredStyle === 'schema' || bananaImgFailed ? '2d' : 'banana';
  const effectiveCycleMs =
    activeView === 'banana' ? NANO_BANANA_CYCLE_MS : spec.cycleMs;

  const isPaused = externalPaused || internalPaused || lockedPhase !== null;
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  const outfitCutoff = bananaPair.outfitMaxRatio ?? 0.72;
  const liveStartSrc = useRecoloredStudioImage(
    bananaPair.startSrc,
    appearance.skinTone,
    appearance.outfitColor,
    outfitCutoff,
    false,
    nativeBaseSkin
  );
  const liveMidSrc = useRecoloredStudioImage(
    bananaPair.midSrc,
    appearance.skinTone,
    appearance.outfitColor,
    outfitCutoff,
    false,
    nativeBaseSkin
  );
  const livePeakSrc = useRecoloredStudioImage(
    bananaPair.peakSrc,
    appearance.skinTone,
    appearance.outfitColor,
    outfitCutoff,
    false,
    nativeBaseSkin
  );

  useEffect(() => {
    setProgress(0);
    setBananaImgFailed(false);
    setLockedPhase(null);
    lastTsRef.current = null;
  }, [animationId]);

  useEffect(() => {
    setBananaImgFailed(false);
  }, [appearance.bodyType, activePhenotype]);

  useEffect(() => {
    if (isPaused) {
      lastTsRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTsRef.current !== null) {
        const dt = Math.min(64, now - lastTsRef.current);
        setProgress((prev) => (prev + (dt * speed) / effectiveCycleMs) % 1);
      }
      lastTsRef.current = now;
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
    };
  }, [isPaused, speed, effectiveCycleMs]);

  const { pose, phase } = useMemo(
    () => samplePose(spec.keyframes, progress),
    [spec.keyframes, progress]
  );

  const isMale = appearance.bodyType === 'male';
  const skin = SKIN_TONES[appearance.skinTone];
  const hair = HAIR_COLORS[appearance.hairColor];
  const outfit = OUTFIT_COLORS[appearance.outfitColor];

  const torso = useMemo(
    () =>
      buildSculptedTorso(
        pose.shoulder,
        pose.hip,
        appearance.bodyType,
        pose.facing
      ),
    [pose.shoulder, pose.hip, appearance.bodyType, pose.facing]
  );

  const primaryZone = spec.activeZones[0];
  const hasZone = (zone: MuscleZone) => spec.activeZones.includes(zone);
  const isPrimaryZone = (zone: MuscleZone) => zone === primaryZone;

  const thighRStart = isMale ? 10.6 : 10.3;
  const thighREnd = isMale ? 6.5 : 5.7;
  const calfRStart = isMale ? 6.3 : 5.5;
  const calfREnd = isMale ? 3.8 : 3.2;
  const upperArmStart = isMale ? 7.1 : 5.3;
  const upperArmEnd = isMale ? 5.2 : 4.0;
  const forearmStart = isMale ? 5.0 : 3.9;
  const forearmEnd = isMale ? 3.4 : 2.8;

  // Spine-aligned head angle & front-consistent flip so face stays anatomically oriented in upright, prone & supine poses
  const neckToHeadX = pose.head.x - pose.neck.x;
  const neckToHeadY = pose.head.y - pose.neck.y;
  const neckLen = Math.hypot(neckToHeadX, neckToHeadY) || 1;
  const headUx = neckToHeadX / neckLen;
  const headUy = neckToHeadY / neckLen;
  const rawHeadRad = Math.atan2(headUy, headUx) + Math.PI / 2;
  const headAngleDeg = (rawHeadRad * 180) / Math.PI;
  const headNoseDotFront = -headUy * torso.fx + headUx * torso.fy;
  const headFlipX = headNoseDotFront >= 0 ? 1 : -1;
  const ponySway = Math.sin(progress * Math.PI * 2) * 3.4;

  // Smooth anatomical pulsing synced with movement cycle
  const exertionWave = 0.5 + 0.5 * Math.sin(progress * Math.PI * 2 - Math.PI / 2);
  const primaryFillOpacity = 0.52 + exertionWave * 0.30;
  const secondaryFillOpacity = 0.34 + exertionWave * 0.22;

  const sleeveMidF = lerpPt(pose.shoulder, pose.elbowF, 0.46);
  const sleeveMidB = lerpPt(pose.shoulder, pose.elbowB, 0.46);
  const shortsMidF = lerpPt(pose.hip, pose.kneeF, 0.52);
  const shortsMidB = lerpPt(pose.hip, pose.kneeB, 0.52);
  const sockMidF = lerpPt(pose.kneeF, pose.ankleF, 0.80);

  const shoeF = buildTrainerShoe(pose.ankleF, pose.toeF);
  const shoeB = buildTrainerShoe(pose.ankleB, pose.toeB);

  // Sculpted limb muscle patches for legs (quads/hams) & arms (delts/biceps/triceps)
  const legMuscleF = buildLimbMusclePatch(
    pose.hip,
    pose.kneeF,
    0.10,
    0.88,
    thighRStart * 0.96,
    thighRStart * 0.72
  );
  const armMuscleF = buildLimbMusclePatch(
    pose.shoulder,
    pose.elbowF,
    0.06,
    0.88,
    upperArmStart * 0.96,
    upperArmStart * 0.84
  );

  // Anchor points for precision full-screen anatomical callouts
  const zoneAnchors: Record<MuscleZone, Point> = {
    chest: torso.chestPt,
    back: torso.backPt,
    core: torso.corePt,
    hips: torso.hipsPt,
    legs: legMuscleF.center,
    arms: armMuscleF.center,
  };

  const skinGradId = `skin-${uid}`;
  const headGradId = `head-${uid}`;
  const topGradId = `top-${uid}`;
  const hairGradId = `hair-${uid}`;
  const bottomGradId = `bot-${uid}`;
  const primaryMuscleGradId = `pmusc-${uid}`;
  const secondaryMuscleGradId = `smusc-${uid}`;
  const spotId = `spot-${uid}`;

  const bodyOutline = '#141712';
  const muscleRim = (zone: MuscleZone) =>
    isPrimaryZone(zone) ? '#FFE6D6' : '#FEF3C7';
  const muscleGrad = (zone: MuscleZone) =>
    isPrimaryZone(zone)
      ? `url(#${primaryMuscleGradId})`
      : `url(#${secondaryMuscleGradId})`;
  const muscleOpacity = (zone: MuscleZone) =>
    isPrimaryZone(zone) ? primaryFillOpacity : secondaryFillOpacity;

  // Calm 3-frame Studio transition (Start -> Mid -> Peak -> Mid -> Start)
  const autoBlends = computeThreeFrameBlends(progress);
  const midBlend =
    lockedPhase === 'start'
      ? 0
      : lockedPhase === 'mid' || lockedPhase === 'peak'
      ? 1
      : autoBlends.midBlend;
  const peakBlend =
    lockedPhase === 'peak'
      ? 1
      : lockedPhase === 'start' || lockedPhase === 'mid'
      ? 0
      : autoBlends.peakBlend;
  const activeStage: 'start' | 'mid' | 'peak' = lockedPhase ?? autoBlends.stage;

  const handleSelectPhase = (target: 'start' | 'mid' | 'peak') => {
    if (lockedPhase === target) {
      // Tap active locked phase again to resume smooth auto-loop
      setLockedPhase(null);
      setInternalPaused(false);
      return;
    }
    setLockedPhase(target);
    setInternalPaused(false);
    setProgress(target === 'start' ? 0.1 : target === 'mid' ? 0.39 : 0.66);
  };

  const captionText =
    activeView === 'banana'
      ? activeStage === 'peak'
        ? bananaPair.peakLabel[lang]
        : activeStage === 'mid'
        ? bananaPair.midLabel[lang]
        : bananaPair.startLabel[lang]
      : phase[lang];

  return (
    <div
      className={`w-full flex flex-col ${fillContainer ? 'h-full min-h-0' : ''}`}
    >
      <div
        className={`relative w-full overflow-hidden bg-[#0D100C] ${
          fillContainer
            ? 'flex-1 min-h-0 rounded-none border-0'
            : 'aspect-[16/9] rounded-xl border border-black/10 dark:border-white/[0.08]'
        }`}
      >
        {/* Top Stage Bar: Target Muscle Legend */}
        <div className="absolute top-2 left-2.5 right-2.5 z-10 flex items-start justify-between gap-2 pointer-events-none">
          {showMuscles ? (
            <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 px-2.5 py-1 rounded-md bg-[#11140F]/92 border border-white/12">
              {spec.activeZones.map((zone, idx) => (
                <span
                  key={zone}
                  className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold text-[#F4F5F0]"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: idx === 0 ? '#FF4D00' : '#F59E0B',
                    }}
                  />
                  <span>{MUSCLE_LABELS[zone][lang]}</span>
                  {idx === 0 && fillContainer && (
                    <span className="text-[9px] uppercase tracking-wider text-[#FF8A50] font-bold">
                      {lang === 'nl' ? 'Primair' : 'Primary'}
                    </span>
                  )}
                </span>
              ))}
            </div>
          ) : (
            <div />
          )}
        </div>

        {/* Primary Player: 3-Frame Nano Banana Studio Athlete with Live Outfit/Skin Recoloring */}
        {activeView === 'banana' ? (
          <div className="w-full h-full relative bg-[#0D100C] overflow-hidden">
            {isTwoPoseStudio ? (
              (() => {
                const twoFrameBlend = midBlend * 0.48 + peakBlend * 0.52;
                return (
                  <>
                    <img
                      src={liveStartSrc}
                      alt={bananaPair.startLabel[lang]}
                      referrerPolicy="no-referrer"
                      onError={() => {
                        setBananaImgFailed(true);
                      }}
                      className={`absolute inset-0 w-full h-full object-center ${
                        fillContainer ? 'object-contain' : 'object-cover'
                      }`}
                    />
                    <img
                      src={livePeakSrc}
                      alt={bananaPair.peakLabel[lang]}
                      referrerPolicy="no-referrer"
                      onError={() => {
                        setBananaImgFailed(true);
                      }}
                      className={`absolute inset-0 w-full h-full object-center will-change-[opacity] ${
                        fillContainer ? 'object-contain' : 'object-cover'
                      }`}
                      style={{ opacity: twoFrameBlend }}
                    />
                  </>
                );
              })()
            ) : (
              <>
                <img
                  src={liveStartSrc}
                  alt={bananaPair.startLabel[lang]}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    setBananaImgFailed(true);
                  }}
                  className={`absolute inset-0 w-full h-full object-center ${
                    fillContainer ? 'object-contain' : 'object-cover'
                  } ${bananaPair.mirrorStart ? '-scale-x-100' : ''}`}
                />
                <img
                  src={liveMidSrc}
                  alt={bananaPair.midLabel[lang]}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    setBananaImgFailed(true);
                  }}
                  className={`absolute inset-0 w-full h-full object-center will-change-[opacity] ${
                    fillContainer ? 'object-contain' : 'object-cover'
                  }`}
                  style={{ opacity: midBlend }}
                />
                <img
                  src={livePeakSrc}
                  alt={bananaPair.peakLabel[lang]}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    setBananaImgFailed(true);
                  }}
                  className={`absolute inset-0 w-full h-full object-center will-change-[opacity] ${
                    fillContainer ? 'object-contain' : 'object-cover'
                  }`}
                  style={{ opacity: peakBlend }}
                />
              </>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-transparent to-black/25 pointer-events-none" />

            {/* Interactive 1-Tap Start / Mid / Peak Phase Stepper */}
            <div className="absolute right-2.5 bottom-9 z-10 pointer-events-auto inline-flex items-center p-0.5 rounded-md bg-[#11140F]/92 border border-white/14">
              {(
                [
                  { id: 'start', nl: 'Start', en: 'Start' },
                  { id: 'mid', nl: 'Mid', en: 'Mid' },
                  { id: 'peak', nl: 'Piek', en: 'Peak' },
                ] as const
              ).map((step) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectPhase(step.id);
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    lockedPhase === step.id
                      ? 'bg-[#EA580C] text-white'
                      : lockedPhase === null && activeStage === step.id
                      ? 'bg-[#4A5D3F] text-white'
                      : 'text-[#C2C8BC] hover:text-white'
                  }`}
                >
                  {step[lang]}
                </button>
              ))}
            </div>
          </div>
        ) : (
        <svg
          viewBox="0 0 320 180"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full block bg-[#ECEEE8] dark:bg-[#0D100C]"
          role="img"
          aria-label={phase[lang]}
        >
          <defs>
            <radialGradient id={spotId} cx="50%" cy="46%" r="56%">
              <stop offset="0%" stopColor="#647D55" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={skinGradId} x1="0.1" y1="0" x2="0.7" y2="1">
              <stop offset="0%" stopColor={skin.light} />
              <stop offset="52%" stopColor={skin.mid} />
              <stop offset="100%" stopColor={skin.shadow} />
            </linearGradient>
            <radialGradient id={headGradId} cx="64%" cy="32%" r="68%">
              <stop offset="0%" stopColor={skin.light} />
              <stop offset="55%" stopColor={skin.mid} />
              <stop offset="100%" stopColor={skin.shadow} />
            </radialGradient>
            <linearGradient id={topGradId} x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0%" stopColor={outfit.topLight} />
              <stop offset="52%" stopColor={outfit.topMain} />
              <stop offset="100%" stopColor={outfit.topDark} />
            </linearGradient>
            <linearGradient id={bottomGradId} x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0%" stopColor="#353B31" />
              <stop offset="50%" stopColor={outfit.bottomMain} />
              <stop offset="100%" stopColor={outfit.bottomBack} />
            </linearGradient>
            <linearGradient id={hairGradId} x1="0.2" y1="0" x2="0.1" y2="1">
              <stop offset="0%" stopColor={hair.highlight} />
              <stop offset="65%" stopColor={hair.main} />
            </linearGradient>
            <linearGradient id={primaryMuscleGradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF6B1A" />
              <stop offset="55%" stopColor="#FF3D00" />
              <stop offset="100%" stopColor="#C22700" />
            </linearGradient>
            <linearGradient id={secondaryMuscleGradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="320" height="180" fill={`url(#${spotId})`} />

          {/* Clean Technical Studio Grid */}
          <g
            stroke="currentColor"
            className="text-black/[0.045] dark:text-white/[0.04]"
            strokeWidth="0.8"
          >
            <line x1="0" y1="45" x2="320" y2="45" />
            <line x1="0" y1="90" x2="320" y2="90" />
            <line x1="0" y1="135" x2="320" y2="135" />
            <line x1="80" y1="0" x2="80" y2="180" />
            <line x1="160" y1="0" x2="160" y2="180" />
            <line x1="240" y1="0" x2="240" y2="180" />
          </g>

          {/* Floor Line & Soft Ground Shadow */}
          <line
            x1="20"
            y1="154"
            x2="300"
            y2="154"
            stroke="#5C6F52"
            strokeOpacity="0.45"
            strokeWidth="1.4"
          />
          <ellipse
            cx={lerp(pose.hip.x, pose.shoulder.x, 0.35)}
            cy="154.5"
            rx="62"
            ry="3.6"
            fill="#000000"
            fillOpacity="0.34"
          />

          {/* Environment Props */}
          {spec.prop === 'mat' && (
            <rect
              x="40"
              y="151"
              width="240"
              height="4.5"
              rx="2.2"
              fill="#3F5036"
              fillOpacity="0.78"
            />
          )}

          {spec.prop === 'incline_bench' && (
            <g>
              <rect
                x="208"
                y="114"
                width="68"
                height="40"
                rx="4"
                fill="#1D221A"
                stroke="#5F7553"
                strokeOpacity="0.65"
                strokeWidth="1.4"
              />
              <rect x="208" y="114" width="68" height="7" rx="2.5" fill="#2D3628" />
              <line
                x1="212"
                y1="121"
                x2="272"
                y2="121"
                stroke="#EA580C"
                strokeOpacity="0.75"
                strokeWidth="1.5"
              />
            </g>
          )}

          {spec.prop === 'bar' && (
            <g>
              <line
                x1="134"
                y1="14"
                x2="134"
                y2="52"
                stroke="#5E7353"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <line
                x1="94"
                y1="52"
                x2="174"
                y2="52"
                stroke="#9BA497"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <circle cx="134" cy="52" r="5" fill="#EA580C" fillOpacity="0.3" />
            </g>
          )}

          {/* Neutral Spine Alignment Guide on Plank */}
          {animationId === 'plank_core' && (
            <line
              x1={pose.shoulder.x}
              y1={pose.shoulder.y - 15}
              x2={pose.ankleF.x}
              y2={pose.ankleF.y - 11}
              stroke="#7A9469"
              strokeOpacity="0.65"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
          )}

          {/* LAYER 1: FAR (BACK) LIMBS — Dimmed for Clear Left/Right Depth */}
          <g
            opacity="0.88"
            stroke={bodyOutline}
            strokeOpacity="0.44"
            strokeWidth="0.8"
            strokeLinejoin="round"
          >
            <path
              d={buildSculptedSegment(
                pose.hip,
                pose.kneeB,
                thighRStart * 0.93,
                thighREnd * 0.93,
                thighRStart * 1.0,
                thighRStart * 0.84,
                0.42
              )}
              fill={isMale ? skin.back : outfit.bottomBack}
            />
            {isMale && (
              <path
                d={buildSculptedSegment(
                  pose.hip,
                  shortsMidB,
                  thighRStart * 0.98,
                  thighREnd * 1.12,
                  thighRStart * 1.05,
                  thighRStart * 0.9,
                  0.45
                )}
                fill={outfit.bottomBack}
              />
            )}
            <path
              d={buildSculptedSegment(
                pose.kneeB,
                pose.ankleB,
                calfRStart * 0.92,
                calfREnd * 0.92,
                calfRStart * 0.9,
                calfRStart * 1.12,
                0.35
              )}
              fill={isMale ? skin.back : outfit.bottomBack}
            />
            <path d={shoeB.body} fill="#181C16" />

            <path
              d={buildSculptedSegment(
                pose.shoulder,
                pose.elbowB,
                upperArmStart * 0.90,
                upperArmEnd * 0.90,
                upperArmStart * 1.0,
                upperArmStart * 0.86,
                0.42
              )}
              fill={skin.back}
            />
            {isMale && (
              <path
                d={buildSculptedSegment(
                  pose.shoulder,
                  sleeveMidB,
                  upperArmStart * 1.0,
                  upperArmEnd * 1.04,
                  upperArmStart * 1.06,
                  upperArmStart * 0.92,
                  0.48
                )}
                fill={outfit.topDark}
              />
            )}
            <path
              d={buildSculptedSegment(
                pose.elbowB,
                pose.handB,
                forearmStart * 0.90,
                forearmEnd * 0.90,
                forearmStart * 1.0,
                forearmStart * 0.84,
                0.32
              )}
              fill={skin.back}
            />
            <path
              d={buildSculptedHand(pose.elbowB, pose.handB, isMale ? 0.92 : 0.78)}
              fill={skin.back}
            />
          </g>

          {/* LAYER 2: SCULPTED ATHLETIC TORSO, NECK & 3D-LIT PROPORTIONAL HEAD */}
          <g>
            {/* Sleek Anatomical Neck & Trapezius Bridge */}
            <path
              d={buildSculptedSegment(
                pose.shoulder,
                pose.head,
                isMale ? 4.9 : 3.8,
                isMale ? 3.8 : 3.1,
                isMale ? 4.5 : 3.5,
                isMale ? 4.4 : 3.4,
                0.48
              )}
              fill={`url(#${skinGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.54"
              strokeWidth="0.88"
              strokeLinejoin="round"
            />

            {/* Full Torso Base + Performance Garments */}
            <path
              d={torso.fullBody}
              fill={`url(#${skinGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.6"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
            <path
              d={torso.topGarment}
              fill={`url(#${topGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.56"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <path
              d={torso.bottomGarment}
              fill={`url(#${bottomGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.56"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Athletic Waistband Accent */}
            <line
              x1={torso.waistBandL.x}
              y1={torso.waistBandL.y}
              x2={torso.waistBandR.x}
              y2={torso.waistBandR.y}
              stroke="#EA580C"
              strokeOpacity="0.7"
              strokeWidth="1.4"
              strokeLinecap="round"
            />

            {/* 3D-LIT SCULPTED ARCHITECTURAL HUMAN HEAD (Realistic Adult 7.8-Head Scale) */}
            <g
              transform={`translate(${pose.head.x.toFixed(1)}, ${pose.head.y.toFixed(1)}) rotate(${headAngleDeg.toFixed(1)}) scale(${headFlipX}, 1)`}
            >
              {/* Female High Athletic Ponytail (Behind Cranium) */}
              {!isMale && (
                <path
                  d={`M -5.6 -2.6 C -10.8 -4.0 -14.2 ${(1.6 + ponySway * 0.55).toFixed(1)} -14.8 ${(9.2 + ponySway * 0.85).toFixed(1)} C -11.4 ${(7.2 + ponySway * 0.45).toFixed(1)} -9.2 ${(3.4 + ponySway * 0.2).toFixed(1)} -5.4 0.8 Z`}
                  fill={`url(#${hairGradId})`}
                  stroke={bodyOutline}
                  strokeOpacity="0.55"
                  strokeWidth="0.78"
                  strokeLinejoin="round"
                />
              )}

              {/* Sculpted Cranium & Clean Architectural Side Profile (Zero Cartoon Features) */}
              <path
                d={
                  isMale
                    ? 'M -6.3 -2.2 C -6.9 -7.4 -1.6 -9.4 3.4 -8.2 C 6.2 -7.4 7.0 -4.8 7.0 -2.4 C 7.2 -1.0 8.1 0.1 7.6 1.2 C 7.2 1.8 6.8 2.4 6.6 3.5 C 6.2 5.4 4.3 7.2 1.2 7.5 C -2.8 7.8 -5.9 5.2 -6.4 1.4 Z'
                    : 'M -5.8 -2.1 C -6.4 -7.0 -1.4 -8.8 3.1 -7.6 C 5.7 -6.9 6.5 -4.4 6.5 -2.2 C 6.6 -0.9 7.4 0.0 7.0 1.0 C 6.6 1.6 6.2 2.2 6.0 3.2 C 5.5 5.0 3.8 6.6 0.9 6.9 C -2.6 7.2 -5.4 4.8 -5.9 1.2 Z'
                }
                fill={`url(#${headGradId})`}
                stroke={bodyOutline}
                strokeOpacity="0.62"
                strokeWidth="0.88"
                strokeLinejoin="round"
              />

              {/* Subtle 3D Brow/Cheekbone Plane & Jawline Contour */}
              <path
                d={
                  isMale
                    ? 'M -2.2 4.9 Q 1.6 6.2 4.8 4.9'
                    : 'M -1.9 4.5 Q 1.4 5.6 4.2 4.5'
                }
                fill="none"
                stroke={skin.shadow}
                strokeOpacity="0.52"
                strokeWidth="0.75"
                strokeLinecap="round"
              />
              <path
                d={
                  isMale
                    ? 'M 1.4 -6.6 C 4.2 -6.2 5.6 -4.6 5.9 -2.5'
                    : 'M 1.2 -6.2 C 3.8 -5.8 5.1 -4.2 5.4 -2.3'
                }
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.22"
                strokeWidth="0.75"
                strokeLinecap="round"
              />

              {/* Sculpted Athletic Hairline & Tactical Fade / Sleek Crown */}
              <path
                d={
                  isMale
                    ? 'M -6.7 0.2 C -7.4 -5.4 -4.0 -9.5 1.8 -9.3 C 4.8 -9.2 6.8 -7.4 6.7 -5.2 C 4.6 -6.1 1.6 -6.2 -1.2 -5.0 C -3.2 -4.2 -4.1 -1.8 -4.8 0.5 Z'
                    : 'M -6.3 0.8 C -7.0 -5.0 -3.8 -9.0 1.6 -8.8 C 4.6 -8.7 6.3 -6.8 6.2 -4.8 C 4.2 -5.6 1.2 -5.6 -1.5 -4.3 C -3.4 -3.4 -4.2 -1.0 -4.8 1.2 Z'
                }
                fill={`url(#${hairGradId})`}
                stroke={bodyOutline}
                strokeOpacity="0.54"
                strokeWidth="0.78"
                strokeLinejoin="round"
              />

              {/* Subtle Ponytail Tie (Female) */}
              {!isMale && (
                <rect
                  x="-7.1"
                  y="-3.3"
                  width="2.0"
                  height="3.4"
                  rx="1.0"
                  fill="#EA580C"
                  stroke={bodyOutline}
                  strokeOpacity="0.48"
                  strokeWidth="0.5"
                />
              )}
            </g>

            {/* TORSO ANATOMICAL MUSCLE-GROUP OVERLAYS (Crisp Small Rim + Dark Contour) */}
            {showMuscles && (
              <g pointerEvents="none">
                {hasZone('chest') && (
                  <g>
                    <path
                      d={torso.chestMuscle}
                      fill="none"
                      stroke={bodyOutline}
                      strokeOpacity="0.72"
                      strokeWidth="1.9"
                      strokeLinejoin="round"
                    />
                    <path
                      d={torso.chestMuscle}
                      fill={muscleGrad('chest')}
                      fillOpacity={muscleOpacity('chest')}
                      stroke={muscleRim('chest')}
                      strokeOpacity="0.94"
                      strokeWidth="0.95"
                      strokeLinejoin="round"
                    />
                    {torso.chestFibers.map(([p0, p1], i) => (
                      <line
                        key={i}
                        x1={p0.x}
                        y1={p0.y}
                        x2={p1.x}
                        y2={p1.y}
                        stroke="#FFF4EB"
                        strokeOpacity="0.58"
                        strokeWidth="0.7"
                        strokeLinecap="round"
                      />
                    ))}
                  </g>
                )}

                {hasZone('back') && (
                  <g>
                    <path
                      d={torso.backMuscle}
                      fill="none"
                      stroke={bodyOutline}
                      strokeOpacity="0.72"
                      strokeWidth="1.9"
                      strokeLinejoin="round"
                    />
                    <path
                      d={torso.backMuscle}
                      fill={muscleGrad('back')}
                      fillOpacity={muscleOpacity('back')}
                      stroke={muscleRim('back')}
                      strokeOpacity="0.94"
                      strokeWidth="0.95"
                      strokeLinejoin="round"
                    />
                    {torso.backFibers.map(([p0, p1], i) => (
                      <line
                        key={i}
                        x1={p0.x}
                        y1={p0.y}
                        x2={p1.x}
                        y2={p1.y}
                        stroke="#FFF4EB"
                        strokeOpacity="0.56"
                        strokeWidth="0.75"
                        strokeLinecap="round"
                      />
                    ))}
                  </g>
                )}

                {hasZone('core') && (
                  <g>
                    <path
                      d={torso.coreMuscle}
                      fill="none"
                      stroke={bodyOutline}
                      strokeOpacity="0.72"
                      strokeWidth="1.9"
                      strokeLinejoin="round"
                    />
                    <path
                      d={torso.coreMuscle}
                      fill={muscleGrad('core')}
                      fillOpacity={muscleOpacity('core')}
                      stroke={muscleRim('core')}
                      strokeOpacity="0.94"
                      strokeWidth="0.95"
                      strokeLinejoin="round"
                    />
                    {torso.coreSegments.map(([p0, p1], i) => (
                      <line
                        key={i}
                        x1={p0.x}
                        y1={p0.y}
                        x2={p1.x}
                        y2={p1.y}
                        stroke="#FFF4EB"
                        strokeOpacity="0.58"
                        strokeWidth="0.75"
                        strokeLinecap="round"
                      />
                    ))}
                  </g>
                )}

                {hasZone('hips') && (
                  <g>
                    <path
                      d={torso.hipsMuscle}
                      fill="none"
                      stroke={bodyOutline}
                      strokeOpacity="0.72"
                      strokeWidth="1.9"
                      strokeLinejoin="round"
                    />
                    <path
                      d={torso.hipsMuscle}
                      fill={muscleGrad('hips')}
                      fillOpacity={muscleOpacity('hips')}
                      stroke={muscleRim('hips')}
                      strokeOpacity="0.94"
                      strokeWidth="0.95"
                      strokeLinejoin="round"
                    />
                    {torso.hipFibers.map(([p0, p1], i) => (
                      <line
                        key={i}
                        x1={p0.x}
                        y1={p0.y}
                        x2={p1.x}
                        y2={p1.y}
                        stroke="#FFF4EB"
                        strokeOpacity="0.52"
                        strokeWidth="0.7"
                        strokeLinecap="round"
                      />
                    ))}
                  </g>
                )}
              </g>
            )}
          </g>

          {/* LAYER 3: NEAR (FRONT) LIMBS, ANATOMICAL BLENDS & CROSS-TRAINER */}
          <g>
            {/* Front Thigh */}
            <path
              d={buildSculptedSegment(
                pose.hip,
                pose.kneeF,
                thighRStart,
                thighREnd,
                thighRStart * 1.08,
                thighRStart * 0.88,
                0.42
              )}
              fill={isMale ? `url(#${skinGradId})` : `url(#${bottomGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.58"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
            {isMale && (
              <path
                d={buildSculptedSegment(
                  pose.hip,
                  shortsMidF,
                  thighRStart * 1.05,
                  thighREnd * 1.22,
                  thighRStart * 1.12,
                  thighRStart * 0.94,
                  0.46
                )}
                fill={`url(#${bottomGradId})`}
                stroke={bodyOutline}
                strokeOpacity="0.58"
                strokeWidth="0.92"
                strokeLinejoin="round"
              />
            )}

            {/* Smooth Knee Joint Blend */}
            <circle
              cx={pose.kneeF.x}
              cy={pose.kneeF.y}
              r={thighREnd * 0.94}
              fill={isMale ? skin.mid : outfit.bottomMain}
            />

            {/* Front Calf + Athletic Sock */}
            <path
              d={buildSculptedSegment(
                pose.kneeF,
                pose.ankleF,
                calfRStart,
                calfREnd,
                calfRStart * 0.92,
                calfRStart * 1.18,
                0.34
              )}
              fill={isMale ? `url(#${skinGradId})` : `url(#${bottomGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.58"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
            <path
              d={buildSculptedSegment(
                sockMidF,
                pose.ankleF,
                calfREnd * 1.16,
                calfREnd * 1.04,
                calfREnd * 1.14,
                calfREnd * 1.10,
                0.5
              )}
              fill="#DCE0D6"
              stroke={bodyOutline}
              strokeOpacity="0.48"
              strokeWidth="0.75"
            />

            {/* Front Cross-Trainer Shoe */}
            <path
              d={shoeF.body}
              fill="#232820"
              stroke="#4C5845"
              strokeWidth="0.85"
              strokeLinejoin="round"
            />
            <path
              d={shoeF.sole}
              stroke="#E2E6DC"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle
              cx={pose.ankleF.x}
              cy={pose.ankleF.y + 1.4}
              r="2.0"
              fill="#EA580C"
            />

            {/* ACTIVE LEG MUSCLE OVERLAY (Quads / Hamstrings) */}
            {showMuscles && hasZone('legs') && (
              <g pointerEvents="none">
                <path
                  d={legMuscleF.path}
                  fill="none"
                  stroke={bodyOutline}
                  strokeOpacity="0.72"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <path
                  d={legMuscleF.path}
                  fill={muscleGrad('legs')}
                  fillOpacity={muscleOpacity('legs')}
                  stroke={muscleRim('legs')}
                  strokeOpacity="0.94"
                  strokeWidth="0.95"
                  strokeLinejoin="round"
                />
                <line
                  x1={legMuscleF.fiber[0].x}
                  y1={legMuscleF.fiber[0].y}
                  x2={legMuscleF.fiber[1].x}
                  y2={legMuscleF.fiber[1].y}
                  stroke="#FFF4EB"
                  strokeOpacity="0.58"
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Front Upper Arm + Sculpted Deltoid Shoulder Blend */}
            <path
              d={buildSculptedSegment(
                pose.shoulder,
                pose.elbowF,
                upperArmStart,
                upperArmEnd,
                upperArmStart * 1.08,
                upperArmStart * 0.92,
                0.42
              )}
              fill={`url(#${skinGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.58"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
            {isMale ? (
              <path
                d={buildSculptedSegment(
                  pose.shoulder,
                  sleeveMidF,
                  upperArmStart * 1.12,
                  upperArmEnd * 1.14,
                  upperArmStart * 1.16,
                  upperArmStart * 1.0,
                  0.48
                )}
                fill={`url(#${topGradId})`}
                stroke={bodyOutline}
                strokeOpacity="0.58"
                strokeWidth="0.92"
                strokeLinejoin="round"
              />
            ) : (
              <circle
                cx={pose.shoulder.x}
                cy={pose.shoulder.y}
                r={upperArmStart * 1.02}
                fill={`url(#${skinGradId})`}
                stroke={bodyOutline}
                strokeOpacity="0.52"
                strokeWidth="0.85"
              />
            )}

            {/* Smooth Elbow Blend + Forearm + Hand */}
            <circle
              cx={pose.elbowF.x}
              cy={pose.elbowF.y}
              r={upperArmEnd * 0.92}
              fill={skin.mid}
            />
            <path
              d={buildSculptedSegment(
                pose.elbowF,
                pose.handF,
                forearmStart,
                forearmEnd,
                forearmStart * 1.08,
                forearmStart * 0.9,
                0.3
              )}
              fill={`url(#${skinGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.58"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
            <path
              d={buildSculptedHand(pose.elbowF, pose.handF, isMale ? 1.0 : 0.85)}
              fill={`url(#${skinGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.58"
              strokeWidth="0.85"
              strokeLinejoin="round"
            />

            {/* ACTIVE ARM / SHOULDER MUSCLE OVERLAY */}
            {showMuscles && hasZone('arms') && (
              <g pointerEvents="none">
                <path
                  d={armMuscleF.path}
                  fill="none"
                  stroke={bodyOutline}
                  strokeOpacity="0.72"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <path
                  d={armMuscleF.path}
                  fill={muscleGrad('arms')}
                  fillOpacity={muscleOpacity('arms')}
                  stroke={muscleRim('arms')}
                  strokeOpacity="0.94"
                  strokeWidth="0.95"
                  strokeLinejoin="round"
                />
                <line
                  x1={armMuscleF.fiber[0].x}
                  y1={armMuscleF.fiber[0].y}
                  x2={armMuscleF.fiber[1].x}
                  y2={armMuscleF.fiber[1].y}
                  stroke="#FFF4EB"
                  strokeOpacity="0.58"
                  strokeWidth="0.75"
                  strokeLinecap="round"
                />
              </g>
            )}
          </g>

          {/* DYNAMIC TACTICAL KETTLEBELL PROP (Anchored to Athlete Hands) */}
          {spec.prop === 'kettlebell' &&
            (() => {
              const isSwing = animationId === 'kettlebell_swing';
              const dx = pose.handF.x - pose.elbowF.x;
              const dy = pose.handF.y - pose.elbowF.y;
              const len = Math.hypot(dx, dy) || 1;
              const ux = isSwing ? dx / len : 0;
              const uy = isSwing ? dy / len : 1;
              const bellX = pose.handF.x + ux * (isSwing ? 13.5 : 4.5);
              const bellY = pose.handF.y + uy * (isSwing ? 13.5 : 10.5);
              return (
                <g>
                  <path
                    d={`M ${(pose.handF.x - 5.5).toFixed(1)} ${(pose.handF.y - 1).toFixed(1)} Q ${pose.handF.x.toFixed(1)} ${(pose.handF.y - 6.5).toFixed(1)} ${(pose.handF.x + 5.5).toFixed(1)} ${(pose.handF.y - 1).toFixed(1)} L ${(bellX + 4.5).toFixed(1)} ${(bellY - 3).toFixed(1)} L ${(bellX - 4.5).toFixed(1)} ${(bellY - 3).toFixed(1)} Z`}
                    fill="none"
                    stroke="#3A4038"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={bellX}
                    cy={bellY}
                    r="9.8"
                    fill="#1D211C"
                    stroke="#525B4E"
                    strokeWidth="1.2"
                  />
                  <path
                    d={`M ${(bellX - 7.5).toFixed(1)} ${(bellY - 2).toFixed(1)} Q ${bellX.toFixed(1)} ${(bellY + 1.5).toFixed(1)} ${(bellX + 7.5).toFixed(1)} ${(bellY - 2).toFixed(1)}`}
                    fill="none"
                    stroke="#EA580C"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={bellX - 3.2}
                    cy={bellY - 3.6}
                    r="2.2"
                    fill="#FFFFFF"
                    fillOpacity="0.18"
                  />
                </g>
              );
            })()}

          {/* LAYER 4: FULL-SCREEN PRECISION ANATOMICAL CALLOUT POINTERS */}
          {showMuscles && fillContainer && (
            <g pointerEvents="none">
              {spec.activeZones.slice(0, 3).map((zone, idx) => {
                const anchor = zoneAnchors[zone];
                const isPrimary = idx === 0;
                const onRight = idx % 2 === 0;
                const label = MUSCLE_LABELS[zone][lang];
                const boxW = Math.min(82, Math.max(52, label.length * 4.1 + 12));
                const boxX = onRight ? 314 - boxW : 6;
                const tagY = 44 + idx * 34;
                const color = isPrimary ? '#FF4D00' : '#F59E0B';
                const edgeX = onRight ? boxX : boxX + boxW;
                const elbowX = onRight ? edgeX - 18 : edgeX + 18;
                return (
                  <g key={zone}>
                    <polyline
                      points={`${anchor.x.toFixed(1)},${anchor.y.toFixed(1)} ${elbowX.toFixed(1)},${tagY.toFixed(1)} ${edgeX.toFixed(1)},${tagY.toFixed(1)}`}
                      fill="none"
                      stroke={color}
                      strokeOpacity="0.86"
                      strokeWidth={isPrimary ? '1.3' : '0.95'}
                      strokeDasharray={isPrimary ? undefined : '2.5 2'}
                    />
                    <circle
                      cx={anchor.x}
                      cy={anchor.y}
                      r={isPrimary ? 2.8 : 2.1}
                      fill={color}
                      stroke="#FFFFFF"
                      strokeWidth="0.9"
                    />
                    <rect
                      x={boxX}
                      y={tagY - 8.5}
                      width={boxW}
                      height="17"
                      rx="3.5"
                      fill="#11140F"
                      fillOpacity="0.90"
                      stroke={color}
                      strokeOpacity="0.88"
                      strokeWidth="0.85"
                    />
                    <text
                      x={boxX + boxW / 2}
                      y={tagY + 2.6}
                      textAnchor="middle"
                      fill="#F4F5F0"
                      fontSize="6.5"
                      fontWeight={isPrimary ? '700' : '600'}
                      fontFamily="DM Sans, sans-serif"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
        </svg>
        )}

        {/* Live Phase Caption Bar */}
        <div className="absolute inset-x-0 bottom-0 px-3.5 py-1.5 bg-gradient-to-t from-black/80 via-black/45 to-transparent flex items-center justify-between gap-3">
          <span
            className={`font-medium text-[#F3F4F0] truncate ${
              fillContainer ? 'text-xs sm:text-sm' : 'text-[10.5px]'
            }`}
          >
            {captionText}
          </span>
          <div className="w-16 sm:w-24 h-1 rounded-full bg-white/20 overflow-hidden shrink-0">
            <div
              className="h-full bg-[#EA580C]"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Controls Bar (Used in Full-Screen View & Hero Preview) */}
      {showControls && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0 px-4 sm:px-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (lockedPhase !== null) {
                  setLockedPhase(null);
                  setInternalPaused(false);
                } else {
                  setInternalPaused((p) => !p);
                }
              }}
              className="h-9 px-3 rounded-lg bg-[#E4E7DF] dark:bg-[#1C2119] hover:bg-[#D7DBD1] dark:hover:bg-[#272D22] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#141712] dark:text-[#F3F4F0] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current text-[#EA580C]" />
                  <span>{lang === 'nl' ? 'Afspelen' : 'Play'}</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#4A5D3F] dark:text-[#8AA678]" />
                  <span>{lang === 'nl' ? 'Pauze' : 'Pause'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setLockedPhase(null);
                setInternalPaused(false);
                setProgress(0);
              }}
              aria-label={lang === 'nl' ? 'Herstart' : 'Restart'}
              className="h-9 w-9 rounded-lg bg-[#E4E7DF] dark:bg-[#1C2119] hover:bg-[#D7DBD1] dark:hover:bg-[#272D22] border border-black/10 dark:border-white/10 flex items-center justify-center text-[#3A4036] dark:text-[#C2C7BC] cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowMuscles((m) => !m)}
              className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                showMuscles
                  ? 'bg-[#EA580C]/15 border-[#EA580C]/60 text-[#C2410C] dark:text-[#FF8A50]'
                  : 'bg-[#E4E7DF] dark:bg-[#1C2119] border-black/10 dark:border-white/10 text-[#4C5347] dark:text-[#A6ABA0]'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{lang === 'nl' ? 'Spieren' : 'Muscles'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onBodyTypeChange && (
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#E4E7DF] dark:bg-[#151813] border border-black/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => onBodyTypeChange('male')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    appearance.bodyType === 'male'
                      ? 'bg-[#4A5D3F] text-white'
                      : 'text-[#555C50] dark:text-[#9BA195]'
                  }`}
                >
                  {lang === 'nl' ? 'Man' : 'Male'}
                </button>
                <button
                  type="button"
                  onClick={() => onBodyTypeChange('female')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    appearance.bodyType === 'female'
                      ? 'bg-[#4A5D3F] text-white'
                      : 'text-[#555C50] dark:text-[#9BA195]'
                  }`}
                >
                  {lang === 'nl' ? 'Vrouw' : 'Female'}
                </button>
              </div>
            )}

            {onOpenColorPicker && (
              <button
                type="button"
                onClick={onOpenColorPicker}
                className="h-9 px-3 rounded-lg bg-[#E4E7DF] dark:bg-[#1C2119] hover:bg-[#D7DBD1] dark:hover:bg-[#272D22] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#141712] dark:text-[#F3F4F0] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Palette className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>{lang === 'nl' ? 'Kleuren' : 'Colors'}</span>
              </button>
            )}

            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#E4E7DF] dark:bg-[#151813] border border-black/10 dark:border-white/10">
              {([0.5, 1, 1.5] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeed(spd)}
                  className={`px-2.5 py-1 rounded-md font-mono text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                    speed === spd
                      ? 'bg-[#EA580C] text-white'
                      : 'text-[#555C50] dark:text-[#9BA195]'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
