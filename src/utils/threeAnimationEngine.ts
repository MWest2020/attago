import type {
  BodyType,
  ExerciseAnimationId,
  Language,
} from '../types/calisthenics';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type MuscleZone = 'chest' | 'core' | 'back' | 'hips' | 'legs' | 'arms';
export type ThreePropType = 'mat' | 'incline_bench' | 'bar' | 'kettlebell';

export interface ThreePose {
  pelvis: Vec3;
  chest: Vec3;
  neck: Vec3;
  head: Vec3;
  shoulderL: Vec3;
  elbowL: Vec3;
  handL: Vec3;
  shoulderR: Vec3;
  elbowR: Vec3;
  handR: Vec3;
  hipL: Vec3;
  kneeL: Vec3;
  ankleL: Vec3;
  toeL: Vec3;
  hipR: Vec3;
  kneeR: Vec3;
  ankleR: Vec3;
  toeR: Vec3;
  facing: 1 | -1;
}

export interface ThreeKeyframe {
  t: number;
  pose: ThreePose;
  phase: { nl: string; en: string };
}

export interface ThreeExerciseSpec {
  cycleMs: number;
  prop: ThreePropType;
  activeZones: MuscleZone[];
  isometric?: boolean;
  /** Default 3/4 studio camera position and lookAt target (in meters) */
  cameraPos: Vec3;
  cameraTarget: Vec3;
  keyframes: ThreeKeyframe[];
}

export interface SampledThreePose {
  pose: ThreePose;
  phase: { nl: string; en: string };
  exertion: number;
}

/* ============================================================================
 * PURE 3D MATH & BIOMECHANICAL INTERPOLATION (Zero Three.js dependency for unit tests)
 * ========================================================================== */

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

/** Quintic C2 smootherstep (zero velocity and zero acceleration at endpoints) */
export function smootherstep01(v: number): number {
  const t = clamp01(v);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function scaleVec(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function len3(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

export function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}

function normalize3(v: Vec3): Vec3 {
  const l = len3(v);
  if (l < 1e-6) return { x: 0, y: 1, z: 0 };
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Spherical linear direction interpolation for free-swinging 3D limbs
 * so raising arms or swinging a kettlebell traces a genuine circular arc
 * without ever shortening the bone mid-transition.
 */
function slerpDirection(d0: Vec3, d1: Vec3, t: number): Vec3 {
  const u0 = normalize3(d0);
  const u1 = normalize3(d1);
  const cosTheta = Math.max(-1, Math.min(1, dot3(u0, u1)));
  if (cosTheta > 0.9995) {
    return normalize3(lerpVec3(u0, u1, t));
  }
  if (cosTheta < -0.96) {
    // Near-180-degree arc: pass cleanly through +X/+Y forward sagittal plane
    const mid = normalize3({ x: 1, y: 0.35, z: 0 });
    return t < 0.5
      ? slerpDirection(u0, mid, t * 2)
      : slerpDirection(mid, u1, (t - 0.5) * 2);
  }
  const theta = Math.acos(cosTheta);
  const sinTheta = Math.sin(theta);
  const w0 = Math.sin((1 - t) * theta) / sinTheta;
  const w1 = Math.sin(t * theta) / sinTheta;
  return normalize3({
    x: u0.x * w0 + u1.x * w1,
    y: u0.y * w0 + u1.y * w1,
    z: u0.z * w0 + u1.z * w1,
  });
}

function lerpPolarChild3D(
  newParent: Vec3,
  p0: Vec3,
  c0: Vec3,
  p1: Vec3,
  c1: Vec3,
  t: number
): Vec3 {
  const v0 = sub(c0, p0);
  const v1 = sub(c1, p1);
  const dir = slerpDirection(v0, v1, t);
  const length = lerp(len3(v0), len3(v1), t);
  return add(newParent, scaleVec(dir, length));
}

/**
 * 3D 2-bone analytical IK keeping planted hands/feet anchored to the floor/bench/bar
 * while bending the knee/elbow strictly toward the interpolated anatomical pole vector.
 */
function solveTwoBoneIK3D(
  root: Vec3,
  target: Vec3,
  len1: number,
  len2: number,
  poleHint: Vec3
): Vec3 {
  const toTarget = sub(target, root);
  const rawDist = len3(toTarget);
  const minD = Math.abs(len1 - len2) + 0.015;
  const maxD = len1 + len2 - 0.005;
  const d = Math.max(minD, Math.min(maxD, rawDist || 0.001));
  const axis = normalize3(toTarget);

  // Project pole hint orthogonal to root->target axis
  const poleRel = sub(poleHint, root);
  const proj = dot3(poleRel, axis);
  const perpRaw = sub(poleRel, scaleVec(axis, proj));
  const perp =
    len3(perpRaw) > 1e-4
      ? normalize3(perpRaw)
      : normalize3({ x: -axis.y, y: axis.x, z: 0.1 });

  const cosAlpha = Math.max(
    -1,
    Math.min(1, (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d))
  );
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  return add(
    root,
    add(scaleVec(axis, cosAlpha * len1), scaleVec(perp, sinAlpha * len1))
  );
}

function interpolateLimb3D(
  newRoot: Vec3,
  root0: Vec3,
  mid0: Vec3,
  end0: Vec3,
  root1: Vec3,
  mid1: Vec3,
  end1: Vec3,
  t: number
): { mid: Vec3; end: Vec3 } {
  const endMoved = dist3(end0, end1);
  const l1 = lerp(dist3(root0, mid0), dist3(root1, mid1), t);
  const l2 = lerp(dist3(mid0, end0), dist3(mid1, end1), t);

  // Planted / anchored limb (feet on floor, hands on mat/bench/bar): lock end-effector with 3D 2-bone IK
  if (endMoved < 0.06) {
    const end = lerpVec3(end0, end1, t);
    const poleHint = lerpVec3(mid0, mid1, t);
    const mid = solveTwoBoneIK3D(newRoot, end, l1, l2, poleHint);
    return { mid, end };
  }

  // Free-swinging limb (overhead arm reach, kettlebell swing, burpee jump): true 3D spherical arc
  const mid = lerpPolarChild3D(newRoot, root0, mid0, root1, mid1, t);
  const end = lerpPolarChild3D(mid, mid0, end0, mid1, end1, t);
  return { mid, end };
}

/* ============================================================================
 * POSE BUILDER HELPER (Converts crisp biomechanical coordinates into stereo 3D)
 * Units: meters. Y = 0 is top of gym mat. +X = athlete forward. +Z = camera right.
 * ========================================================================== */

interface StereoPoseInput {
  facing?: 1 | -1;
  pelvis: [number, number];
  chest: [number, number];
  neck: [number, number];
  head: [number, number];
  /** Shoulder lateral half-width in meters */
  shoulderW?: number;
  hipW?: number;
  /** Left/Right arms: [x, y, zOffsetFromCenter] */
  elbowL: [number, number, number];
  handL: [number, number, number];
  elbowR: [number, number, number];
  handR: [number, number, number];
  /** Left/Right legs: [x, y, zOffsetFromCenter] */
  kneeL: [number, number, number];
  ankleL: [number, number, number];
  toeL: [number, number, number];
  kneeR: [number, number, number];
  ankleR: [number, number, number];
  toeR: [number, number, number];
}

function makePose(p: StereoPoseInput): ThreePose {
  const sw = p.shoulderW ?? 0.2;
  const hw = p.hipW ?? 0.11;
  const f = p.facing ?? 1;
  return {
    facing: f,
    pelvis: { x: p.pelvis[0], y: p.pelvis[1], z: 0 },
    chest: { x: p.chest[0], y: p.chest[1], z: 0 },
    neck: { x: p.neck[0], y: p.neck[1], z: 0 },
    head: { x: p.head[0], y: p.head[1], z: 0 },
    shoulderL: { x: p.chest[0], y: p.chest[1], z: -sw },
    shoulderR: { x: p.chest[0], y: p.chest[1], z: sw },
    elbowL: { x: p.elbowL[0], y: p.elbowL[1], z: p.elbowL[2] },
    handL: { x: p.handL[0], y: p.handL[1], z: p.handL[2] },
    elbowR: { x: p.elbowR[0], y: p.elbowR[1], z: p.elbowR[2] },
    handR: { x: p.handR[0], y: p.handR[1], z: p.handR[2] },
    hipL: { x: p.pelvis[0], y: p.pelvis[1], z: -hw },
    hipR: { x: p.pelvis[0], y: p.pelvis[1], z: hw },
    kneeL: { x: p.kneeL[0], y: p.kneeL[1], z: p.kneeL[2] },
    ankleL: { x: p.ankleL[0], y: p.ankleL[1], z: p.ankleL[2] },
    toeL: { x: p.toeL[0], y: p.toeL[1], z: p.toeL[2] },
    kneeR: { x: p.kneeR[0], y: p.kneeR[1], z: p.kneeR[2] },
    ankleR: { x: p.ankleR[0], y: p.ankleR[1], z: p.ankleR[2] },
    toeR: { x: p.toeR[0], y: p.toeR[1], z: p.toeR[2] },
  };
}

/* ============================================================================
 * ALL 11 BIOMECHANICAL 3D EXERCISE SPECIFICATIONS
 * ========================================================================== */

const HIP_START = makePose({
  pelvis: [-0.04, 0.56],
  chest: [-0.02, 1.04],
  neck: [-0.01, 1.15],
  head: [0.01, 1.32],
  elbowL: [-0.14, 0.78, -0.27],
  handL: [0.0, 0.62, -0.17],
  elbowR: [-0.14, 0.78, 0.27],
  handR: [0.0, 0.62, 0.17],
  // Left leg back kneeling on mat, Right leg forward planted
  kneeL: [-0.18, 0.08, -0.11],
  ankleL: [-0.56, 0.08, -0.11],
  toeL: [-0.66, 0.06, -0.11],
  kneeR: [0.42, 0.52, 0.12],
  ankleR: [0.44, 0.08, 0.12],
  toeR: [0.6, 0.03, 0.12],
});

const HIP_MID = makePose({
  pelvis: [0.1, 0.53],
  chest: [0.1, 1.01],
  neck: [0.1, 1.12],
  head: [0.12, 1.29],
  elbowL: [0.36, 1.06, -0.18],
  handL: [0.62, 1.18, -0.1],
  elbowR: [0.36, 1.06, 0.18],
  handR: [0.62, 1.18, 0.1],
  kneeL: [-0.18, 0.08, -0.11],
  ankleL: [-0.56, 0.08, -0.11],
  toeL: [-0.66, 0.06, -0.11],
  kneeR: [0.54, 0.5, 0.12],
  ankleR: [0.44, 0.08, 0.12],
  toeR: [0.6, 0.03, 0.12],
});

const HIP_PEAK = makePose({
  pelvis: [0.22, 0.5],
  chest: [0.14, 0.99],
  neck: [0.12, 1.1],
  head: [0.13, 1.27],
  elbowL: [0.12, 1.32, -0.16],
  handL: [0.08, 1.63, -0.07],
  elbowR: [0.12, 1.32, 0.16],
  handR: [0.08, 1.63, 0.07],
  kneeL: [-0.18, 0.08, -0.11],
  ankleL: [-0.56, 0.08, -0.11],
  toeL: [-0.66, 0.06, -0.11],
  kneeR: [0.62, 0.49, 0.12],
  ankleR: [0.44, 0.08, 0.12],
  toeR: [0.6, 0.03, 0.12],
});

const PUSHUP_INCLINE_TOP = makePose({
  pelvis: [-0.14, 0.62],
  chest: [0.34, 0.9],
  neck: [0.45, 0.96],
  head: [0.58, 1.04],
  elbowL: [0.44, 0.68, -0.25],
  handL: [0.52, 0.44, -0.24],
  elbowR: [0.44, 0.68, 0.25],
  handR: [0.52, 0.44, 0.24],
  kneeL: [-0.52, 0.36, -0.12],
  ankleL: [-0.88, 0.11, -0.12],
  toeL: [-0.83, 0.03, -0.12],
  kneeR: [-0.52, 0.36, 0.12],
  ankleR: [-0.88, 0.11, 0.12],
  toeR: [-0.83, 0.03, 0.12],
});

const PUSHUP_INCLINE_BOT = makePose({
  pelvis: [-0.12, 0.44],
  chest: [0.4, 0.63],
  neck: [0.51, 0.69],
  head: [0.64, 0.76],
  elbowL: [0.22, 0.56, -0.37],
  handL: [0.52, 0.44, -0.24],
  elbowR: [0.22, 0.56, 0.37],
  handR: [0.52, 0.44, 0.24],
  kneeL: [-0.5, 0.25, -0.12],
  ankleL: [-0.88, 0.11, -0.12],
  toeL: [-0.83, 0.03, -0.12],
  kneeR: [-0.5, 0.25, 0.12],
  ankleR: [-0.88, 0.11, 0.12],
  toeR: [-0.83, 0.03, 0.12],
});

const PUSHUP_FLOOR_TOP = makePose({
  pelvis: [-0.1, 0.44],
  chest: [0.46, 0.56],
  neck: [0.58, 0.59],
  head: [0.73, 0.62],
  elbowL: [0.47, 0.3, -0.25],
  handL: [0.5, 0.04, -0.25],
  elbowR: [0.47, 0.3, 0.25],
  handR: [0.5, 0.04, 0.25],
  kneeL: [-0.52, 0.26, -0.12],
  ankleL: [-0.92, 0.1, -0.12],
  toeL: [-0.88, 0.03, -0.12],
  kneeR: [-0.52, 0.26, 0.12],
  ankleR: [-0.92, 0.1, 0.12],
  toeR: [-0.88, 0.03, 0.12],
});

const PUSHUP_FLOOR_BOT = makePose({
  pelvis: [-0.08, 0.24],
  chest: [0.48, 0.24],
  neck: [0.6, 0.26],
  head: [0.75, 0.29],
  elbowL: [0.24, 0.27, -0.39],
  handL: [0.5, 0.04, -0.25],
  elbowR: [0.24, 0.27, 0.39],
  handR: [0.5, 0.04, 0.25],
  kneeL: [-0.5, 0.15, -0.12],
  ankleL: [-0.92, 0.1, -0.12],
  toeL: [-0.88, 0.03, -0.12],
  kneeR: [-0.5, 0.15, 0.12],
  ankleR: [-0.92, 0.1, 0.12],
  toeR: [-0.88, 0.03, 0.12],
});

const PLANK_BASE = makePose({
  pelvis: [-0.1, 0.34],
  chest: [0.44, 0.36],
  neck: [0.56, 0.37],
  head: [0.71, 0.39],
  elbowL: [0.44, 0.07, -0.21],
  handL: [0.74, 0.06, -0.14],
  elbowR: [0.44, 0.07, 0.21],
  handR: [0.74, 0.06, 0.14],
  kneeL: [-0.5, 0.22, -0.11],
  ankleL: [-0.9, 0.1, -0.11],
  toeL: [-0.86, 0.03, -0.11],
  kneeR: [-0.5, 0.22, 0.11],
  ankleR: [-0.9, 0.1, 0.11],
  toeR: [-0.86, 0.03, 0.11],
});

const PLANK_BRACED = makePose({
  pelvis: [-0.09, 0.39],
  chest: [0.46, 0.4],
  neck: [0.58, 0.41],
  head: [0.73, 0.42],
  elbowL: [0.44, 0.07, -0.21],
  handL: [0.74, 0.06, -0.14],
  elbowR: [0.44, 0.07, 0.21],
  handR: [0.74, 0.06, 0.14],
  kneeL: [-0.5, 0.25, -0.11],
  ankleL: [-0.9, 0.1, -0.11],
  toeL: [-0.86, 0.03, -0.11],
  kneeR: [-0.5, 0.25, 0.11],
  ankleR: [-0.9, 0.1, 0.11],
  toeR: [-0.86, 0.03, 0.11],
});

const BACK_START = makePose({
  pelvis: [-0.14, 0.1],
  chest: [0.38, 0.12],
  neck: [0.5, 0.14],
  head: [0.64, 0.16],
  elbowL: [0.68, 0.13, -0.24],
  handL: [0.98, 0.13, -0.28],
  elbowR: [0.68, 0.13, 0.24],
  handR: [0.98, 0.13, 0.28],
  kneeL: [-0.56, 0.09, -0.12],
  ankleL: [-0.96, 0.08, -0.12],
  toeL: [-1.06, 0.05, -0.12],
  kneeR: [-0.56, 0.09, 0.12],
  ankleR: [-0.96, 0.08, 0.12],
  toeR: [-1.06, 0.05, 0.12],
});

const BACK_PEAK = makePose({
  pelvis: [-0.14, 0.1],
  chest: [0.36, 0.3],
  neck: [0.47, 0.36],
  head: [0.6, 0.43],
  elbowL: [0.16, 0.42, -0.4],
  handL: [0.44, 0.48, -0.34],
  elbowR: [0.16, 0.42, 0.4],
  handR: [0.44, 0.48, 0.34],
  kneeL: [-0.56, 0.13, -0.12],
  ankleL: [-0.96, 0.19, -0.12],
  toeL: [-1.06, 0.21, -0.12],
  kneeR: [-0.56, 0.13, 0.12],
  ankleR: [-0.96, 0.19, 0.12],
  toeR: [-1.06, 0.21, 0.12],
});

const ROW_START = makePose({
  facing: -1,
  pelvis: [0.14, 0.32],
  chest: [-0.36, 0.46],
  neck: [-0.47, 0.5],
  head: [-0.6, 0.55],
  elbowL: [-0.35, 0.78, -0.24],
  handL: [-0.34, 1.08, -0.26],
  elbowR: [-0.35, 0.78, 0.24],
  handR: [-0.34, 1.08, 0.26],
  kneeL: [0.52, 0.2, -0.12],
  ankleL: [0.88, 0.08, -0.12],
  toeL: [0.92, 0.18, -0.12],
  kneeR: [0.52, 0.2, 0.12],
  ankleR: [0.88, 0.08, 0.12],
  toeR: [0.92, 0.18, 0.12],
});

const ROW_PEAK = makePose({
  facing: -1,
  pelvis: [0.18, 0.52],
  chest: [-0.34, 0.88],
  neck: [-0.45, 0.94],
  head: [-0.58, 1.01],
  elbowL: [-0.54, 0.74, -0.35],
  handL: [-0.34, 1.08, -0.26],
  elbowR: [-0.54, 0.74, 0.35],
  handR: [-0.34, 1.08, 0.26],
  kneeL: [0.54, 0.3, -0.12],
  ankleL: [0.88, 0.08, -0.12],
  toeL: [0.92, 0.18, -0.12],
  kneeR: [0.54, 0.3, 0.12],
  ankleR: [0.88, 0.08, 0.12],
  toeR: [0.92, 0.18, 0.12],
});

const HOLLOW_BASE = makePose({
  facing: -1,
  pelvis: [0.06, 0.11],
  chest: [-0.38, 0.22],
  neck: [-0.48, 0.28],
  head: [-0.6, 0.36],
  elbowL: [-0.7, 0.38, -0.19],
  handL: [-0.98, 0.5, -0.15],
  elbowR: [-0.7, 0.38, 0.19],
  handR: [-0.98, 0.5, 0.15],
  kneeL: [0.46, 0.22, -0.09],
  ankleL: [0.86, 0.36, -0.09],
  toeL: [0.98, 0.42, -0.09],
  kneeR: [0.46, 0.22, 0.09],
  ankleR: [0.86, 0.36, 0.09],
  toeR: [0.98, 0.42, 0.09],
});

const HOLLOW_TUCK = makePose({
  facing: -1,
  pelvis: [0.06, 0.1],
  chest: [-0.4, 0.26],
  neck: [-0.5, 0.33],
  head: [-0.62, 0.42],
  elbowL: [-0.72, 0.44, -0.19],
  handL: [-1.0, 0.58, -0.15],
  elbowR: [-0.72, 0.44, 0.19],
  handR: [-1.0, 0.58, 0.15],
  kneeL: [0.46, 0.18, -0.09],
  ankleL: [0.86, 0.28, -0.09],
  toeL: [0.98, 0.33, -0.09],
  kneeR: [0.46, 0.18, 0.09],
  ankleR: [0.86, 0.28, 0.09],
  toeR: [0.98, 0.33, 0.09],
});

const SPLIT_SQUAT_TOP = makePose({
  pelvis: [0.0, 0.88],
  chest: [0.02, 1.36],
  neck: [0.02, 1.47],
  head: [0.03, 1.63],
  elbowL: [-0.04, 1.08, -0.25],
  handL: [0.04, 0.92, -0.2],
  elbowR: [-0.04, 1.08, 0.25],
  handR: [0.04, 0.92, 0.2],
  kneeL: [-0.26, 0.48, -0.12],
  ankleL: [-0.48, 0.12, -0.12],
  toeL: [-0.4, 0.03, -0.12],
  kneeR: [0.28, 0.48, 0.13],
  ankleR: [0.38, 0.08, 0.13],
  toeR: [0.54, 0.03, 0.13],
});

const SPLIT_SQUAT_BOT = makePose({
  pelvis: [0.02, 0.56],
  chest: [0.04, 1.04],
  neck: [0.04, 1.15],
  head: [0.05, 1.31],
  elbowL: [0.16, 0.86, -0.21],
  handL: [0.36, 0.96, -0.12],
  elbowR: [0.16, 0.86, 0.21],
  handR: [0.36, 0.96, 0.12],
  kneeL: [-0.08, 0.16, -0.12],
  ankleL: [-0.48, 0.12, -0.12],
  toeL: [-0.4, 0.03, -0.12],
  kneeR: [0.42, 0.52, 0.13],
  ankleR: [0.38, 0.08, 0.13],
  toeR: [0.54, 0.03, 0.13],
});

const BURPEE_SQUAT = makePose({
  pelvis: [-0.28, 0.4],
  chest: [0.1, 0.69],
  neck: [0.19, 0.77],
  head: [0.3, 0.89],
  elbowL: [0.22, 0.36, -0.24],
  handL: [0.28, 0.04, -0.24],
  elbowR: [0.22, 0.36, 0.24],
  handR: [0.28, 0.04, 0.24],
  kneeL: [0.12, 0.42, -0.16],
  ankleL: [-0.06, 0.08, -0.16],
  toeL: [0.1, 0.03, -0.16],
  kneeR: [0.12, 0.42, 0.16],
  ankleR: [-0.06, 0.08, 0.16],
  toeR: [0.1, 0.03, 0.16],
});

const BURPEE_JUMP = makePose({
  pelvis: [0.0, 0.94],
  chest: [0.0, 1.42],
  neck: [0.0, 1.53],
  head: [0.0, 1.69],
  elbowL: [0.02, 1.68, -0.18],
  handL: [0.04, 1.92, -0.14],
  elbowR: [0.02, 1.68, 0.18],
  handR: [0.04, 1.92, 0.14],
  kneeL: [0.02, 0.51, -0.12],
  ankleL: [0.0, 0.11, -0.12],
  toeL: [0.14, 0.05, -0.12],
  kneeR: [0.02, 0.51, 0.12],
  ankleR: [0.0, 0.11, 0.12],
  toeR: [0.14, 0.05, 0.12],
});

const KB_HINGE = makePose({
  pelvis: [-0.28, 0.74],
  chest: [0.16, 0.96],
  neck: [0.26, 1.02],
  head: [0.39, 1.1],
  elbowL: [0.02, 0.68, -0.16],
  handL: [-0.14, 0.44, -0.06],
  elbowR: [0.02, 0.68, 0.16],
  handR: [-0.14, 0.44, 0.06],
  kneeL: [0.06, 0.44, -0.18],
  ankleL: [0.0, 0.08, -0.18],
  toeL: [0.16, 0.03, -0.18],
  kneeR: [0.06, 0.44, 0.18],
  ankleR: [0.0, 0.08, 0.18],
  toeR: [0.16, 0.03, 0.18],
});

const KB_DRIVE = makePose({
  pelvis: [0.0, 0.88],
  chest: [0.04, 1.36],
  neck: [0.04, 1.47],
  head: [0.05, 1.63],
  elbowL: [0.28, 1.24, -0.14],
  handL: [0.56, 1.22, -0.06],
  elbowR: [0.28, 1.24, 0.14],
  handR: [0.56, 1.22, 0.06],
  kneeL: [0.04, 0.48, -0.18],
  ankleL: [0.0, 0.08, -0.18],
  toeL: [0.16, 0.03, -0.18],
  kneeR: [0.04, 0.48, 0.18],
  ankleR: [0.0, 0.08, 0.18],
  toeR: [0.16, 0.03, 0.18],
});

const KB_FLOAT = makePose({
  pelvis: [0.04, 0.9],
  chest: [0.02, 1.38],
  neck: [0.02, 1.49],
  head: [0.03, 1.65],
  elbowL: [0.34, 1.38, -0.13],
  handL: [0.64, 1.41, -0.05],
  elbowR: [0.34, 1.38, 0.13],
  handR: [0.64, 1.41, 0.05],
  kneeL: [0.02, 0.49, -0.18],
  ankleL: [0.0, 0.08, -0.18],
  toeL: [0.16, 0.03, -0.18],
  kneeR: [0.02, 0.49, 0.18],
  ankleR: [0.0, 0.08, 0.18],
  toeR: [0.16, 0.03, 0.18],
});

const GOBLET_TOP = makePose({
  pelvis: [-0.02, 0.88],
  chest: [0.0, 1.36],
  neck: [0.0, 1.47],
  head: [0.02, 1.63],
  elbowL: [0.1, 1.1, -0.19],
  handL: [0.24, 1.26, -0.07],
  elbowR: [0.1, 1.1, 0.19],
  handR: [0.24, 1.26, 0.07],
  kneeL: [0.04, 0.48, -0.17],
  ankleL: [0.0, 0.08, -0.17],
  toeL: [0.16, 0.03, -0.17],
  kneeR: [0.04, 0.48, 0.17],
  ankleR: [0.0, 0.08, 0.17],
  toeR: [0.16, 0.03, 0.17],
});

const GOBLET_BOT = makePose({
  pelvis: [-0.2, 0.46],
  chest: [0.02, 0.92],
  neck: [0.06, 1.03],
  head: [0.1, 1.19],
  elbowL: [0.16, 0.68, -0.18],
  handL: [0.26, 0.86, -0.07],
  elbowR: [0.16, 0.68, 0.18],
  handR: [0.26, 0.86, 0.07],
  kneeL: [0.22, 0.44, -0.22],
  ankleL: [0.0, 0.08, -0.17],
  toeL: [0.16, 0.03, -0.17],
  kneeR: [0.22, 0.44, 0.22],
  ankleR: [0.0, 0.08, 0.17],
  toeR: [0.16, 0.03, 0.17],
});

export const THREE_EXERCISE_SPECS: Record<
  ExerciseAnimationId,
  ThreeExerciseSpec
> = {
  hip_back_mobility: {
    cycleMs: 6000,
    prop: 'mat',
    activeZones: ['hips', 'back'],
    cameraPos: { x: 0.82, y: 1.04, z: 2.75 },
    cameraTarget: { x: 0.06, y: 0.74, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: HIP_START,
        phase: {
          nl: 'Startpositie · Knie op mat',
          en: 'Start stance · Knee grounded',
        },
      },
      {
        t: 0.24,
        pose: HIP_MID,
        phase: {
          nl: 'Heup naar voren · Armen omhoog',
          en: 'Drive hip forward · Raise arms',
        },
      },
      {
        t: 0.46,
        pose: HIP_PEAK,
        phase: {
          nl: '2 sec strekking · Borst openen',
          en: 'Hold stretch 2s · Open chest',
        },
      },
      {
        t: 0.6,
        pose: HIP_PEAK,
        phase: {
          nl: '2 sec strekking · Rustig uitademen',
          en: 'Hold stretch 2s · Exhale slowly',
        },
      },
      {
        t: 0.8,
        pose: HIP_MID,
        phase: {
          nl: 'Rustig terug naar neutraal',
          en: 'Return smoothly to neutral',
        },
      },
      {
        t: 1,
        pose: HIP_START,
        phase: {
          nl: 'Startpositie · Knie op mat',
          en: 'Start stance · Knee grounded',
        },
      },
    ],
  },

  pushup_incline: {
    cycleMs: 4800,
    prop: 'incline_bench',
    activeZones: ['chest', 'arms', 'core'],
    cameraPos: { x: 0.68, y: 0.96, z: 2.4 },
    cameraTarget: { x: -0.05, y: 0.56, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: PUSHUP_INCLINE_TOP,
        phase: {
          nl: 'Strakke plank · Armen gestrekt',
          en: 'Rigid plank · Arms locked',
        },
      },
      {
        t: 0.44,
        pose: PUSHUP_INCLINE_BOT,
        phase: {
          nl: 'Gecontroleerd zakken · Ellebogen 45°',
          en: 'Controlled lower · Elbows 45°',
        },
      },
      {
        t: 0.56,
        pose: PUSHUP_INCLINE_BOT,
        phase: {
          nl: 'Borst bij rand · Korte pauze',
          en: 'Chest near edge · Brief pause',
        },
      },
      {
        t: 1,
        pose: PUSHUP_INCLINE_TOP,
        phase: {
          nl: 'Krachtig uitdrukken',
          en: 'Press cleanly to top',
        },
      },
    ],
  },

  pushup_floor: {
    cycleMs: 4400,
    prop: 'mat',
    activeZones: ['chest', 'arms', 'core'],
    cameraPos: { x: 0.65, y: 0.84, z: 2.35 },
    cameraTarget: { x: -0.06, y: 0.36, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: PUSHUP_FLOOR_TOP,
        phase: {
          nl: 'Hoge plank · Romp aangespannen',
          en: 'High plank · Core braced',
        },
      },
      {
        t: 0.45,
        pose: PUSHUP_FLOOR_BOT,
        phase: {
          nl: 'Zakken tot vlak boven mat',
          en: 'Lower just above mat',
        },
      },
      {
        t: 0.58,
        pose: PUSHUP_FLOOR_BOT,
        phase: {
          nl: 'Borst laag · Ellebogen 45°',
          en: 'Chest hover · Elbows 45°',
        },
      },
      {
        t: 1,
        pose: PUSHUP_FLOOR_TOP,
        phase: {
          nl: 'Volledig uitstrekken',
          en: 'Full lockout',
        },
      },
    ],
  },

  plank_core: {
    cycleMs: 5200,
    prop: 'mat',
    activeZones: ['core', 'back'],
    isometric: true,
    cameraPos: { x: 0.65, y: 0.82, z: 2.3 },
    cameraTarget: { x: -0.05, y: 0.34, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: PLANK_BASE,
        phase: {
          nl: 'Ellebogen onder schouders · Rechte lijn',
          en: 'Elbows under shoulders · Straight line',
        },
      },
      {
        t: 0.5,
        pose: PLANK_BRACED,
        phase: {
          nl: 'Bekken kantelen · Core aanspannen',
          en: 'Tuck pelvis · Brace deep core',
        },
      },
      {
        t: 1,
        pose: PLANK_BASE,
        phase: {
          nl: 'Rustig doorademen · Vasthouden',
          en: 'Steady nasal breathing · Hold',
        },
      },
    ],
  },

  back_ywt: {
    cycleMs: 5200,
    prop: 'mat',
    activeZones: ['back', 'hips'],
    cameraPos: { x: 0.72, y: 0.88, z: 2.35 },
    cameraTarget: { x: 0.0, y: 0.28, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: BACK_START,
        phase: {
          nl: 'Buikligging · Armen gestrekt (Y)',
          en: 'Prone start · Arms forward (Y)',
        },
      },
      {
        t: 0.42,
        pose: BACK_PEAK,
        phase: {
          nl: 'Borst optillen · Ellebogen trekken (W)',
          en: 'Lift chest · Pull elbows back (W)',
        },
      },
      {
        t: 0.62,
        pose: BACK_PEAK,
        phase: {
          nl: 'Schouderbladen 2 sec samenknijpen',
          en: 'Squeeze shoulder blades 2s',
        },
      },
      {
        t: 1,
        pose: BACK_START,
        phase: {
          nl: 'Gecontroleerd terug laten zakken',
          en: 'Lower under smooth control',
        },
      },
    ],
  },

  inverted_row: {
    cycleMs: 4800,
    prop: 'bar',
    activeZones: ['back', 'arms', 'core'],
    cameraPos: { x: -0.62, y: 0.96, z: 2.4 },
    cameraTarget: { x: 0.05, y: 0.62, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: ROW_START,
        phase: {
          nl: 'Uitgehangen · Schouders actief',
          en: 'Dead hang · Shoulders engaged',
        },
      },
      {
        t: 0.44,
        pose: ROW_PEAK,
        phase: {
          nl: 'Borst naar stang trekken',
          en: 'Pull chest toward bar',
        },
      },
      {
        t: 0.58,
        pose: ROW_PEAK,
        phase: {
          nl: 'Bovenin vasthouden · Schouderbladen',
          en: 'Pause at top · Squeeze back',
        },
      },
      {
        t: 1,
        pose: ROW_START,
        phase: {
          nl: 'Langzaam gecontroleerd zakken',
          en: 'Controlled eccentric lower',
        },
      },
    ],
  },

  hollow_hold: {
    cycleMs: 5000,
    prop: 'mat',
    activeZones: ['core', 'hips'],
    isometric: true,
    cameraPos: { x: -0.58, y: 0.82, z: 2.3 },
    cameraTarget: { x: 0.0, y: 0.3, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: HOLLOW_BASE,
        phase: {
          nl: 'Onderrug in de mat drukken',
          en: 'Press lower back into mat',
        },
      },
      {
        t: 0.5,
        pose: HOLLOW_TUCK,
        phase: {
          nl: 'Ribben laag · Spanning vasthouden',
          en: 'Ribs tucked · Hold full tension',
        },
      },
      {
        t: 1,
        pose: HOLLOW_BASE,
        phase: {
          nl: 'Gecontroleerd doorademen',
          en: 'Controlled steady breathing',
        },
      },
    ],
  },

  split_squat: {
    cycleMs: 4600,
    prop: 'mat',
    activeZones: ['legs', 'hips'],
    cameraPos: { x: 0.72, y: 1.12, z: 2.55 },
    cameraTarget: { x: 0.02, y: 0.85, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: SPLIT_SQUAT_TOP,
        phase: {
          nl: 'Uitvalspas · Romp rechtop',
          en: 'Split stance · Tall torso',
        },
      },
      {
        t: 0.46,
        pose: SPLIT_SQUAT_BOT,
        phase: {
          nl: 'Recht omlaag · Knie vlak boven mat',
          en: 'Drop vertically · Hover knee',
        },
      },
      {
        t: 0.56,
        pose: SPLIT_SQUAT_BOT,
        phase: {
          nl: 'Controle onderin · Spanning',
          en: 'Controlled bottom · Tension',
        },
      },
      {
        t: 1,
        pose: SPLIT_SQUAT_TOP,
        phase: {
          nl: 'Uitduwen via voorste hak',
          en: 'Drive up through front heel',
        },
      },
    ],
  },

  squat_burpee: {
    cycleMs: 5600,
    prop: 'mat',
    activeZones: ['legs', 'core', 'chest'],
    cameraPos: { x: 0.72, y: 1.12, z: 2.7 },
    cameraTarget: { x: -0.05, y: 0.82, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: BURPEE_SQUAT,
        phase: {
          nl: '1. Diepe squat · Handen naar vloer',
          en: '1. Deep squat · Hands down',
        },
      },
      {
        t: 0.28,
        pose: PUSHUP_FLOOR_TOP,
        phase: {
          nl: '2. Uitstappen naar strakke plank',
          en: '2. Step back to rigid plank',
        },
      },
      {
        t: 0.54,
        pose: BURPEE_SQUAT,
        phase: {
          nl: '3. Voeten aantrekken onder heupen',
          en: '3. Snap feet under hips',
        },
      },
      {
        t: 0.78,
        pose: BURPEE_JUMP,
        phase: {
          nl: '4. Explosief opstrekken',
          en: '4. Explosive tall drive',
        },
      },
      {
        t: 1,
        pose: BURPEE_SQUAT,
        phase: {
          nl: '1. Diepe squat · Handen naar vloer',
          en: '1. Deep squat · Hands down',
        },
      },
    ],
  },

  kettlebell_swing: {
    cycleMs: 3400,
    prop: 'kettlebell',
    activeZones: ['hips', 'back', 'legs'],
    cameraPos: { x: 0.78, y: 1.14, z: 2.55 },
    cameraTarget: { x: 0.1, y: 0.86, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: KB_HINGE,
        phase: {
          nl: '1. Heupscharnier · Rug recht',
          en: '1. Hip hinge · Flat back',
        },
      },
      {
        t: 0.36,
        pose: KB_DRIVE,
        phase: {
          nl: '2. Explosieve heupstrekking',
          en: '2. Explosive hip snap',
        },
      },
      {
        t: 0.52,
        pose: KB_FLOAT,
        phase: {
          nl: '3. Zweefmoment · Core strak',
          en: '3. Top float · Core braced',
        },
      },
      {
        t: 1,
        pose: KB_HINGE,
        phase: {
          nl: '4. Gecontroleerd terugscharnieren',
          en: '4. Controlled hinge back',
        },
      },
    ],
  },

  kettlebell_goblet_squat: {
    cycleMs: 4800,
    prop: 'kettlebell',
    activeZones: ['legs', 'hips', 'core'],
    cameraPos: { x: 0.74, y: 1.1, z: 2.5 },
    cameraTarget: { x: 0.02, y: 0.84, z: 0 },
    keyframes: [
      {
        t: 0,
        pose: GOBLET_TOP,
        phase: {
          nl: 'Kettlebell bij borst · Romp rechtop',
          en: 'Kettlebell racked · Tall torso',
        },
      },
      {
        t: 0.45,
        pose: GOBLET_BOT,
        phase: {
          nl: 'Diep zakken · Knieën naar buiten',
          en: 'Sit deep · Knees track out',
        },
      },
      {
        t: 0.58,
        pose: GOBLET_BOT,
        phase: {
          nl: 'Pauze onderin · Core strak',
          en: 'Bottom pause · Core braced',
        },
      },
      {
        t: 1,
        pose: GOBLET_TOP,
        phase: {
          nl: 'Krachtig omhoog via hakken',
          en: 'Drive up through heels',
        },
      },
    ],
  },
};

export function resolveThreeExerciseSpec(
  animationId: ExerciseAnimationId
): ThreeExerciseSpec {
  return (
    THREE_EXERCISE_SPECS[animationId] ?? THREE_EXERCISE_SPECS.hip_back_mobility
  );
}

/**
 * Samples a continuous, C2-smooth, bone-length-preserving 3D pose at cycle progress `rawT`.
 */
export function sampleThreePose(
  spec: ThreeExerciseSpec,
  rawT: number,
  bodyType: BodyType = 'male'
): SampledThreePose {
  const t = ((rawT % 1) + 1) % 1;
  const kfs = spec.keyframes;
  let k0 = kfs[0];
  let k1 = kfs[kfs.length - 1];

  for (let i = 0; i < kfs.length - 1; i++) {
    if (t >= kfs[i].t && t <= kfs[i + 1].t) {
      k0 = kfs[i];
      k1 = kfs[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, k1.t - k0.t);
  const localT = smootherstep01((t - k0.t) / span);
  const p0 = k0.pose;
  const p1 = k1.pose;

  // Subtle organic breathing ribcage lift
  const breathY =
    Math.sin(t * Math.PI * 2) * (spec.isometric ? 0.014 : 0.007);

  const pelvis = lerpVec3(p0.pelvis, p1.pelvis, localT);
  const chestBase = lerpPolarChild3D(
    pelvis,
    p0.pelvis,
    p0.chest,
    p1.pelvis,
    p1.chest,
    localT
  );
  const chest: Vec3 = { x: chestBase.x, y: chestBase.y + breathY, z: chestBase.z };
  const neck = lerpPolarChild3D(
    chest,
    p0.chest,
    p0.neck,
    p1.chest,
    p1.neck,
    localT
  );
  const head = lerpPolarChild3D(
    neck,
    p0.neck,
    p0.head,
    p1.neck,
    p1.head,
    localT
  );

  // Subtle gender shoulder/hip proportion adjustment
  const shoulderScale = bodyType === 'female' ? 0.86 : 1.0;
  const hipScale = bodyType === 'female' ? 1.06 : 1.0;

  const shoulderL: Vec3 = {
    x: chest.x,
    y: chest.y,
    z: lerp(p0.shoulderL.z, p1.shoulderL.z, localT) * shoulderScale,
  };
  const shoulderR: Vec3 = {
    x: chest.x,
    y: chest.y,
    z: lerp(p0.shoulderR.z, p1.shoulderR.z, localT) * shoulderScale,
  };
  const hipL: Vec3 = {
    x: pelvis.x,
    y: pelvis.y,
    z: lerp(p0.hipL.z, p1.hipL.z, localT) * hipScale,
  };
  const hipR: Vec3 = {
    x: pelvis.x,
    y: pelvis.y,
    z: lerp(p0.hipR.z, p1.hipR.z, localT) * hipScale,
  };

  const armL = interpolateLimb3D(
    shoulderL,
    p0.shoulderL,
    p0.elbowL,
    p0.handL,
    p1.shoulderL,
    p1.elbowL,
    p1.handL,
    localT
  );
  const armR = interpolateLimb3D(
    shoulderR,
    p0.shoulderR,
    p0.elbowR,
    p0.handR,
    p1.shoulderR,
    p1.elbowR,
    p1.handR,
    localT
  );
  const legL = interpolateLimb3D(
    hipL,
    p0.hipL,
    p0.kneeL,
    p0.ankleL,
    p1.hipL,
    p1.kneeL,
    p1.ankleL,
    localT
  );
  const legR = interpolateLimb3D(
    hipR,
    p0.hipR,
    p0.kneeR,
    p0.ankleR,
    p1.hipR,
    p1.kneeR,
    p1.ankleR,
    localT
  );

  const toeL = lerpPolarChild3D(
    legL.end,
    p0.ankleL,
    p0.toeL,
    p1.ankleL,
    p1.toeL,
    localT
  );
  const toeR = lerpPolarChild3D(
    legR.end,
    p0.ankleR,
    p0.toeR,
    p1.ankleR,
    p1.toeR,
    localT
  );

  const clampFloor = (v: Vec3, minY: number): Vec3 =>
    v.y < minY ? { x: v.x, y: minY, z: v.z } : v;

  const handL = clampFloor(armL.end, 0.02);
  const handR = clampFloor(armR.end, 0.02);
  const kneeL = clampFloor(legL.mid, 0.03);
  const kneeR = clampFloor(legR.mid, 0.03);
  const ankleL = clampFloor(legL.end, 0.03);
  const ankleR = clampFloor(legR.end, 0.03);
  const toeLClamped = clampFloor(toeL, 0.02);
  const toeRClamped = clampFloor(toeR, 0.02);

  const exertion = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 - Math.PI / 2);

  return {
    pose: {
      facing: p0.facing,
      pelvis,
      chest,
      neck,
      head,
      shoulderL,
      elbowL: armL.mid,
      handL,
      shoulderR,
      elbowR: armR.mid,
      handR,
      hipL,
      kneeL,
      ankleL,
      toeL: toeLClamped,
      hipR,
      kneeR,
      ankleR,
      toeR: toeRClamped,
    },
    phase: k0.phase,
    exertion,
  };
}

export function getThreePhaseLabel(
  animationId: ExerciseAnimationId,
  rawT: number,
  lang: Language
): string {
  const spec = resolveThreeExerciseSpec(animationId);
  return sampleThreePose(spec, rawT).phase[lang];
}
