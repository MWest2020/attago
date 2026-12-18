import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Activity, Palette, Pause, Play, RotateCcw } from 'lucide-react';
import {
  HAIR_COLORS,
  OUTFIT_COLORS,
  SKIN_TONES,
} from '../data/translations';
import type {
  BodyType,
  ExerciseAnimationId,
  FigureAppearance,
  Language,
  PhenotypeId,
  VisualStyle,
} from '../types/calisthenics';
import { resolveStudioSequence } from '../utils/studioAnimationEngine';
import { StudioExerciseStage } from './StudioExerciseStage';
import { ThreeExerciseStage } from './ThreeExerciseStage';
import { VideoClipStage } from './VideoClipStage';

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
type GuideJoint = 'handF' | 'shoulder' | 'hip' | 'none';

interface AnimationSpec {
  cycleMs: number;
  prop: 'mat' | 'incline_bench' | 'bar' | 'kettlebell';
  /** Index 0 = primary target muscle; indices 1+ = secondary supporting muscles */
  activeZones: MuscleZone[];
  /** Primary joint to trace a subtle motion-path guide arc */
  guideJoint: GuideJoint;
  /** Subtle isometric breathing motion when primary pose holds steady */
  isometric?: boolean;
  keyframes: Keyframe[];
}

const MUSCLE_LABELS: Record<MuscleZone, { nl: string; en: string }> = {
  chest: { nl: 'Borst', en: 'Chest' },
  back: { nl: 'Rug', en: 'Back' },
  core: { nl: 'Core & Buik', en: 'Core & Abs' },
  hips: { nl: 'Heupen & Billen', en: 'Hips & Glutes' },
  legs: { nl: 'Benen (Quads)', en: 'Legs (Quads)' },
  arms: { nl: 'Schouders & Armen', en: 'Shoulders & Arms' },
};

/* ============================================================================
 * BIOMECHANICAL MATH — Polar Arc Interpolation + 2-Bone Analytical IK
 * Guarantees rigid bone lengths (zero rubbery limb shrinking) and grounded feet/hands
 * ========================================================================== */
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Point, b: Point, t: number): Point {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

function easeCosine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function dist(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function lerpPolarChild(
  newParent: Point,
  parent0: Point,
  child0: Point,
  parent1: Point,
  child1: Point,
  t: number
): Point {
  const a0 = Math.atan2(child0.y - parent0.y, child0.x - parent0.x);
  const a1 = Math.atan2(child1.y - parent1.y, child1.x - parent1.x);
  const l0 = dist(parent0, child0);
  const l1 = dist(parent1, child1);
  const angle = lerpAngle(a0, a1, t);
  const len = lerp(l0, l1, t);
  return {
    x: newParent.x + Math.cos(angle) * len,
    y: newParent.y + Math.sin(angle) * len,
  };
}

function solveTwoBoneIK(
  root: Point,
  target: Point,
  len1: number,
  len2: number,
  bendSign: number
): Point {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const dRaw = Math.hypot(dx, dy);
  const minD = Math.abs(len1 - len2) + 0.5;
  const maxD = len1 + len2 - 0.25;
  const d = Math.max(minD, Math.min(maxD, dRaw || 0.001));
  const ux = dx / (dRaw || 1);
  const uy = dy / (dRaw || 1);
  const cosAlpha = Math.max(
    -1,
    Math.min(1, (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d))
  );
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha)) * bendSign;
  // Perpendicular vector (-uy, ux) has positive cross product with (ux, uy)
  const px = -uy;
  const py = ux;
  return {
    x: root.x + (ux * cosAlpha + px * sinAlpha) * len1,
    y: root.y + (uy * cosAlpha + py * sinAlpha) * len1,
  };
}

function getBendSign(
  root0: Point,
  mid0: Point,
  end0: Point,
  root1: Point,
  mid1: Point,
  end1: Point
): number {
  const c0 =
    (end0.x - root0.x) * (mid0.y - root0.y) -
    (end0.y - root0.y) * (mid0.x - root0.x);
  const c1 =
    (end1.x - root1.x) * (mid1.y - root1.y) -
    (end1.y - root1.y) * (mid1.x - root1.x);
  const dominant = Math.abs(c0) >= Math.abs(c1) ? c0 : c1;
  return dominant >= 0 ? 1 : -1;
}

function interpolateLimb(
  newRoot: Point,
  root0: Point,
  mid0: Point,
  end0: Point,
  root1: Point,
  mid1: Point,
  end1: Point,
  t: number
): { mid: Point; end: Point } {
  const endMoved = dist(end0, end1);
  const len1 = lerp(dist(root0, mid0), dist(root1, mid1), t);
  const len2 = lerp(dist(mid0, end0), dist(mid1, end1), t);

  // Planted / anchored limb (feet on floor, hands on mat/bench/bar): lock end-effector via 2-bone IK
  if (endMoved < 3.5) {
    const end = lerpPt(end0, end1, t);
    const bendSign = getBendSign(root0, mid0, end0, root1, mid1, end1);
    const mid = solveTwoBoneIK(newRoot, end, len1, len2, bendSign);
    return { mid, end };
  }

  // Free-swinging limb (kettlebell swing, overhead reach, burpee jump): true circular polar arc
  const mid = lerpPolarChild(newRoot, root0, mid0, root1, mid1, t);
  const end = lerpPolarChild(mid, mid0, end0, mid1, end1, t);
  return { mid, end };
}

function samplePose(
  keyframes: Keyframe[],
  rawT: number,
  isometric = false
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

  // Subtle living ribcage breath for isometric holds
  const breathY = isometric ? Math.sin(t * Math.PI * 2) * 0.9 : 0;

  const hip = lerpPt(p0.hip, p1.hip, localT);
  const shoulderBase = lerpPolarChild(hip, p0.hip, p0.shoulder, p1.hip, p1.shoulder, localT);
  const shoulder = { x: shoulderBase.x, y: shoulderBase.y + breathY };
  const neck = lerpPolarChild(shoulder, p0.shoulder, p0.neck, p1.shoulder, p1.neck, localT);
  const head = lerpPolarChild(neck, p0.neck, p0.head, p1.neck, p1.head, localT);

  const armF = interpolateLimb(
    shoulder,
    p0.shoulder,
    p0.elbowF,
    p0.handF,
    p1.shoulder,
    p1.elbowF,
    p1.handF,
    localT
  );
  const armB = interpolateLimb(
    shoulder,
    p0.shoulder,
    p0.elbowB,
    p0.handB,
    p1.shoulder,
    p1.elbowB,
    p1.handB,
    localT
  );
  const legF = interpolateLimb(
    hip,
    p0.hip,
    p0.kneeF,
    p0.ankleF,
    p1.hip,
    p1.kneeF,
    p1.ankleF,
    localT
  );
  const legB = interpolateLimb(
    hip,
    p0.hip,
    p0.kneeB,
    p0.ankleB,
    p1.hip,
    p1.kneeB,
    p1.ankleB,
    localT
  );

  const toeF = lerpPolarChild(legF.end, p0.ankleF, p0.toeF, p1.ankleF, p1.toeF, localT);
  const toeB = lerpPolarChild(legB.end, p0.ankleB, p0.toeB, p1.ankleB, p1.toeB, localT);

  return {
    pose: {
      head,
      neck,
      shoulder,
      hip,
      elbowF: armF.mid,
      handF: armF.end,
      elbowB: armB.mid,
      handB: armB.end,
      kneeF: legF.mid,
      ankleF: legF.end,
      toeF,
      kneeB: legB.mid,
      ankleB: legB.end,
      toeB,
      facing: p0.facing,
    },
    phase: k0.phase,
  };
}

/* ============================================================================
 * SCULPTED ANATOMY BUILDERS
 * ========================================================================== */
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

function buildRimHighlight(
  a: Point,
  b: Point,
  offsetA: number,
  offsetB: number
): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  // Bias specular rim toward top-right studio key light (0.4, -0.9)
  if (nx * 0.4 - ny * 0.9 < 0) {
    nx = -nx;
    ny = -ny;
  }
  const p0 = {
    x: a.x + dx * 0.14 + nx * offsetA,
    y: a.y + dy * 0.14 + ny * offsetA,
  };
  const pm = {
    x: a.x + dx * 0.48 + nx * ((offsetA + offsetB) * 0.56),
    y: a.y + dy * 0.48 + ny * ((offsetA + offsetB) * 0.56),
  };
  const p1 = {
    x: a.x + dx * 0.84 + nx * offsetB,
    y: a.y + dy * 0.84 + ny * offsetB,
  };
  return `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${pm.x.toFixed(1)} ${pm.y.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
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

  const topF = pt(-0.04, isMale ? 11.4 : 8.4);
  const chestF = pt(0.24, isMale ? 14.8 : 14.4);
  const ribF = pt(0.46, isMale ? 11.4 : 8.3);
  const waistF = pt(0.68, isMale ? 9.8 : 6.9);
  const hipF = pt(0.95, isMale ? 10.9 : 10.7);
  const hipCap = pt(1.12, isMale ? -1.5 : -2.6);
  const gluteB = pt(0.94, isMale ? -12.0 : -14.6);
  const lowerBackB = pt(0.66, isMale ? -8.8 : -7.6);
  const midBackB = pt(0.32, isMale ? -13.0 : -10.5);
  const upperBackB = pt(-0.03, isMale ? -11.2 : -8.8);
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

  const topEndAlong = isMale ? 0.81 : 0.54;
  const topGarment = toPath([
    neckCap,
    topF,
    chestF,
    pt(topEndAlong, isMale ? 10.6 : 9.1),
    pt(topEndAlong + 0.03, 0),
    pt(topEndAlong, isMale ? -9.8 : -8.7),
    midBackB,
    upperBackB,
  ]);

  const bottomStart = isMale ? 0.77 : 0.71;
  const bottomGarment = toPath([
    pt(bottomStart, isMale ? 10.7 : 8.9),
    hipF,
    hipCap,
    gluteB,
    pt(bottomStart, isMale ? -10.3 : -9.7),
    pt(bottomStart - 0.02, 0),
  ]);

  const chestRimStart = pt(0.05, isMale ? 9.8 : 7.6);
  const chestRimMid = pt(0.24, isMale ? 12.6 : 12.2);
  const chestRimEnd = pt(isMale ? 0.68 : 0.48, isMale ? 8.8 : 7.4);
  const torsoRimPath = `M ${chestRimStart.x.toFixed(1)} ${chestRimStart.y.toFixed(1)} Q ${chestRimMid.x.toFixed(1)} ${chestRimMid.y.toFixed(1)} ${chestRimEnd.x.toFixed(1)} ${chestRimEnd.y.toFixed(1)}`;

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
    torsoRimPath,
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
  const mid = {
    x: a.x + dx * ((tStart + tEnd) * 0.48),
    y: a.y + dy * ((tStart + tEnd) * 0.48),
  };

  const c1 = { x: mid.x + nx * widthPos, y: mid.y + ny * widthPos };
  const c2 = { x: mid.x - nx * widthNeg, y: mid.y - ny * widthNeg };

  const path = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Z`;
  const f0 = { x: a.x + dx * (tStart + 0.08), y: a.y + dy * (tStart + 0.08) };
  const f1 = { x: a.x + dx * (tEnd - 0.08), y: a.y + dy * (tEnd - 0.08) };

  return { path, fiber: [f0, f1], center: mid };
}

function buildTrainerShoe(
  ankle: Point,
  toe: Point
): { body: string; sole: string; accent: string } {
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

  const heelTop = {
    x: ankle.x - ux * 5 + nx * 2.6,
    y: ankle.y - uy * 5 + ny * 2.6,
  };
  const heelBot = {
    x: ankle.x - ux * 6.2 - nx * 3.8,
    y: ankle.y - uy * 6.2 - ny * 3.8,
  };
  const toeBot = {
    x: toe.x + ux * 5.8 - nx * 3.4,
    y: toe.y + uy * 5.8 - ny * 3.4,
  };
  const toeTop = {
    x: toe.x + ux * 5.3 + nx * 2.4,
    y: toe.y + uy * 5.3 + ny * 2.4,
  };
  const instep = {
    x: (ankle.x + toe.x) * 0.5 + nx * 5.8,
    y: (ankle.y + toe.y) * 0.5 + ny * 5.8,
  };
  const stripeA = {
    x: ankle.x + ux * 1.2 + nx * 1.0,
    y: ankle.y + uy * 1.2 + ny * 1.0,
  };
  const stripeB = {
    x: ankle.x + ux * 8.2 - nx * 1.6,
    y: ankle.y + uy * 8.2 - ny * 1.6,
  };

  return {
    body: `M ${heelTop.x.toFixed(1)} ${heelTop.y.toFixed(1)} Q ${instep.x.toFixed(1)} ${instep.y.toFixed(1)} ${toeTop.x.toFixed(1)} ${toeTop.y.toFixed(1)} L ${toeBot.x.toFixed(1)} ${toeBot.y.toFixed(1)} L ${heelBot.x.toFixed(1)} ${heelBot.y.toFixed(1)} Z`,
    sole: `M ${heelBot.x.toFixed(1)} ${heelBot.y.toFixed(1)} L ${toeBot.x.toFixed(1)} ${toeBot.y.toFixed(1)}`,
    accent: `M ${stripeA.x.toFixed(1)} ${stripeA.y.toFixed(1)} L ${stripeB.x.toFixed(1)} ${stripeB.y.toFixed(1)}`,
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

  const wristL = {
    x: hand.x - ux * 1.4 * scale + nx * 2.5 * scale,
    y: hand.y - uy * 1.4 * scale + ny * 2.5 * scale,
  };
  const wristR = {
    x: hand.x - ux * 1.4 * scale - nx * 2.5 * scale,
    y: hand.y - uy * 1.4 * scale - ny * 2.5 * scale,
  };
  const knuckleL = {
    x: hand.x + ux * 3.8 * scale + nx * 2.8 * scale,
    y: hand.y + uy * 3.8 * scale + ny * 2.8 * scale,
  };
  const knuckleR = {
    x: hand.x + ux * 3.8 * scale - nx * 2.4 * scale,
    y: hand.y + uy * 3.8 * scale - ny * 2.4 * scale,
  };
  const tip = {
    x: hand.x + ux * 6.4 * scale + nx * 0.2 * scale,
    y: hand.y + uy * 6.4 * scale + ny * 0.2 * scale,
  };

  return [
    `M ${wristL.x.toFixed(1)} ${wristL.y.toFixed(1)}`,
    `Q ${knuckleL.x.toFixed(1)} ${knuckleL.y.toFixed(1)} ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`,
    `Q ${knuckleR.x.toFixed(1)} ${knuckleR.y.toFixed(1)} ${wristR.x.toFixed(1)} ${wristR.y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

/* ============================================================================
 * 11 BIOMECHANICAL EXERCISE ANIMATION SPECS
 * ========================================================================== */
const ANIMATIONS: Record<ExerciseAnimationId, AnimationSpec> = {
  hip_back_mobility: {
    cycleMs: 5600,
    prop: 'mat',
    activeZones: ['hips', 'back'],
    guideJoint: 'handF',
    keyframes: [
      {
        t: 0,
        phase: {
          nl: 'Startpositie · Knie op mat',
          en: 'Start stance · Knee grounded',
        },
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
        phase: {
          nl: 'Heup naar voren · Borst openen',
          en: 'Drive hip forward · Open chest',
        },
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
        phase: {
          nl: '2 sec strekking vasthouden · Uitademen',
          en: 'Hold stretch 2s · Exhale slowly',
        },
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
        phase: {
          nl: 'Rustig terug naar neutraal',
          en: 'Return smoothly to neutral',
        },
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
    cycleMs: 4600,
    prop: 'incline_bench',
    activeZones: ['chest', 'arms', 'core'],
    guideJoint: 'shoulder',
    keyframes: [
      {
        t: 0,
        phase: {
          nl: 'Strakke lijn · Armen gestrekt',
          en: 'Rigid plank · Arms locked',
        },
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
        phase: {
          nl: 'Gecontroleerd zakken (2 sec)',
          en: 'Controlled lower (2 sec)',
        },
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
        phase: {
          nl: 'Borst richting rand · Ellebogen 45°',
          en: 'Chest to edge · Elbows 45°',
        },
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
    cycleMs: 4200,
    prop: 'mat',
    activeZones: ['chest', 'arms', 'core'],
    guideJoint: 'shoulder',
    keyframes: [
      {
        t: 0,
        phase: {
          nl: 'Hoge plank · Romp aangespannen',
          en: 'High plank · Core braced',
        },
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
        phase: {
          nl: 'Zakken tot vlak boven mat',
          en: 'Lower just above mat',
        },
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
        phase: {
          nl: 'Korte pauze · Explosief omhoog',
          en: 'Brief pause · Drive up',
        },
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
    cycleMs: 5000,
    prop: 'mat',
    activeZones: ['core', 'back'],
    guideJoint: 'none',
    isometric: true,
    keyframes: [
      {
        t: 0,
        phase: {
          nl: 'Ellebogen onder schouders · Rechte lijn',
          en: 'Elbows under shoulders · Straight line',
        },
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
        phase: {
          nl: 'Bekken kantelen · Buik & billen spannen',
          en: 'Tuck pelvis · Brace core & glutes',
        },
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
        phase: {
          nl: 'Rustig doorademen · Vasthouden',
          en: 'Steady nasal breathing · Hold',
        },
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
    cycleMs: 5000,
    prop: 'mat',
    activeZones: ['back', 'hips'],
    guideJoint: 'handF',
    keyframes: [
      {
        t: 0,
        phase: {
          nl: 'Buikligging · Armen gestrekt vooruit (Y)',
          en: 'Prone start · Arms forward (Y)',
        },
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
        phase: {
          nl: 'Borst optillen · Ellebogen naar achteren (W)',
          en: 'Lift chest · Squeeze elbows back (W)',
        },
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
        phase: {
          nl: 'Schouderbladen 2 sec samenknijpen',
          en: 'Hold shoulder-blade squeeze 2s',
        },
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
        phase: {
          nl: 'Gecontroleerd terug laten zakken',
          en: 'Lower under control',
        },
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
    cycleMs: 4600,
    prop: 'bar',
    activeZones: ['back', 'arms', 'core'],
    guideJoint: 'shoulder',
    keyframes: [
      {
        t: 0,
        phase: {
          nl: 'Uitgehangen · Schouders actief',
          en: 'Dead hang · Shoulders engaged',
        },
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
        phase: {
          nl: 'Borst naar stang trekken',
          en: 'Pull chest toward bar',
        },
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
        phase: {
          nl: 'Bovenin 2 sec vasthouden',
          en: 'Pause 2s at top',
        },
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
        phase: {
          nl: 'Langzaam laten zakken',
          en: 'Controlled eccentric lower',
        },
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
    cycleMs: 4800,
    prop: 'mat',
    activeZones: ['core', 'hips'],
    guideJoint: 'none',
    isometric: true,
    keyframes: [
      {
        t: 0,
        phase: {
          nl: 'Onderrug in de mat drukken',
          en: 'Press lower back into mat',
        },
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
        phase: {
          nl: 'Ribben laag · Spanning vasthouden',
          en: 'Ribs tucked · Hold full tension',
        },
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
        phase: {
          nl: 'Gecontroleerd doorademen',
          en: 'Controlled steady breathing',
        },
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
    cycleMs: 4400,
    prop: 'mat',
    activeZones: ['legs', 'hips'],
    guideJoint: 'hip',
    keyframes: [
      {
        t: 0,
        phase: {
          nl: 'Uitvalspas · Romp rechtop',
          en: 'Split stance · Tall torso',
        },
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
        phase: {
          nl: 'Recht omlaag · Knie boven mat',
          en: 'Drop vertically · Hover knee',
        },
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
        phase: {
          nl: 'Uitduwen via voorste hak',
          en: 'Drive up through front heel',
        },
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
    cycleMs: 5000,
    prop: 'mat',
    activeZones: ['legs', 'core', 'chest'],
    guideJoint: 'none',
    keyframes: [
      {
        t: 0,
        phase: {
          nl: '1. Diepe squat · Handen naar vloer',
          en: '1. Deep squat · Hands down',
        },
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
        phase: {
          nl: '2. Uitstappen naar strakke plank',
          en: '2. Kick back to rigid plank',
        },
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
        phase: {
          nl: '3. Voeten aantrekken onder heupen',
          en: '3. Snap feet under hips',
        },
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
        phase: {
          nl: '4. Explosief opstrekken',
          en: '4. Explosive tall drive',
        },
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
        phase: {
          nl: '1. Diepe squat · Handen naar vloer',
          en: '1. Deep squat · Hands down',
        },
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
  kettlebell_swing: {
    cycleMs: 3200,
    prop: 'kettlebell',
    activeZones: ['hips', 'back', 'legs'],
    guideJoint: 'handF',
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
  kettlebell_goblet_squat: {
    cycleMs: 2800,
    prop: 'kettlebell',
    activeZones: ['legs', 'hips', 'core'],
    guideJoint: 'hip',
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

function computeExerciseBounds(spec: AnimationSpec): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const touch = (p: Point, pad = 0) => {
    if (p.x - pad < minX) minX = p.x - pad;
    if (p.x + pad > maxX) maxX = p.x + pad;
    if (p.y - pad < minY) minY = p.y - pad;
    if (p.y + pad > maxY) maxY = p.y + pad;
  };

  for (const kf of spec.keyframes) {
    const p = kf.pose;
    touch(p.head, 12);
    touch(p.shoulder, 14);
    touch(p.hip, 14);
    touch(p.elbowF, 8);
    touch(p.handF, spec.prop === 'kettlebell' ? 24 : 9);
    touch(p.elbowB, 8);
    touch(p.handB, 9);
    touch(p.kneeF, 9);
    touch(p.ankleF, 9);
    touch(p.toeF, 9);
    touch(p.kneeB, 9);
    touch(p.ankleB, 9);
    touch(p.toeB, 9);
  }
  if (spec.prop === 'incline_bench') {
    maxX = Math.max(maxX, 278);
  }
  if (spec.prop === 'bar') {
    minY = Math.min(minY, 16);
  }
  maxY = Math.max(maxY, 158);
  return { minX, maxX, minY, maxY };
}

function buildMotionGuidePath(spec: AnimationSpec): string | null {
  if (spec.guideJoint === 'none') return null;
  const pts: Point[] = [];
  const samples = 24;
  for (let i = 0; i <= samples; i++) {
    const { pose } = samplePose(spec.keyframes, (i / samples) * 0.55, false);
    pts.push(pose[spec.guideJoint]);
  }
  if (pts.length < 2) return null;
  return pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

/* ============================================================================
 * PHENOTYPE-SPECIFIC ATHLETIC HAIR & PROFILE SILHOUETTES
 * ========================================================================== */
function renderPhenotypeHairBack(
  phenotype: PhenotypeId,
  isMale: boolean,
  hairGradId: string,
  bodyOutline: string,
  ponySway: number
) {
  if (isMale) return null;

  if (phenotype === 'africa') {
    const bounce = ponySway * 0.35;
    return (
      <g>
        {/* Sculpted high athletic puff / crown bun */}
        <path
          d={`M -6.2 -4.8 C -10.4 -6.8 -12.6 ${(-3.2 + bounce).toFixed(1)} -12.0 ${(0.6 + bounce).toFixed(1)} C -11.4 ${(3.4 + bounce).toFixed(1)} -8.2 ${(3.6 + bounce).toFixed(1)} -5.5 0.6 Z`}
          fill={`url(#${hairGradId})`}
          stroke={bodyOutline}
          strokeOpacity="0.56"
          strokeWidth="0.78"
          strokeLinejoin="round"
        />
        <circle
          cx="-9.4"
          cy={(-2.6 + bounce).toFixed(1)}
          r="2.9"
          fill={`url(#${hairGradId})`}
          stroke={bodyOutline}
          strokeOpacity="0.45"
          strokeWidth="0.6"
        />
      </g>
    );
  }

  if (phenotype === 'asia') {
    return (
      <path
        d={`M -5.6 -2.4 C -9.6 -3.2 -13.2 ${(1.4 + ponySway * 0.45).toFixed(1)} -13.6 ${(9.8 + ponySway * 0.72).toFixed(1)} C -11.2 ${(8.0 + ponySway * 0.35).toFixed(1)} -8.8 ${(3.8 + ponySway * 0.2).toFixed(1)} -5.2 0.8 Z`}
        fill={`url(#${hairGradId})`}
        stroke={bodyOutline}
        strokeOpacity="0.55"
        strokeWidth="0.75"
        strokeLinejoin="round"
      />
    );
  }

  if (phenotype === 'latam') {
    return (
      <path
        d={`M -5.7 -2.6 C -11.4 -4.4 -14.8 ${(1.0 + ponySway * 0.55).toFixed(1)} -15.4 ${(6.2 + ponySway * 0.75).toFixed(1)} C -13.6 ${(7.8 + ponySway * 0.7).toFixed(1)} -15.0 ${(10.0 + ponySway * 0.9).toFixed(1)} -12.2 ${(10.4 + ponySway * 0.65).toFixed(1)} C -9.4 ${(8.2 + ponySway * 0.4).toFixed(1)} -8.8 ${(3.6 + ponySway * 0.2).toFixed(1)} -5.2 0.8 Z`}
        fill={`url(#${hairGradId})`}
        stroke={bodyOutline}
        strokeOpacity="0.55"
        strokeWidth="0.78"
        strokeLinejoin="round"
      />
    );
  }

  // Europe female: sleek high athletic ponytail
  return (
    <path
      d={`M -5.6 -2.6 C -10.8 -4.0 -14.2 ${(1.6 + ponySway * 0.55).toFixed(1)} -14.8 ${(9.2 + ponySway * 0.85).toFixed(1)} C -11.4 ${(7.2 + ponySway * 0.45).toFixed(1)} -9.2 ${(3.4 + ponySway * 0.2).toFixed(1)} -5.4 0.8 Z`}
      fill={`url(#${hairGradId})`}
      stroke={bodyOutline}
      strokeOpacity="0.55"
      strokeWidth="0.78"
      strokeLinejoin="round"
    />
  );
}

function getHairCrownPath(phenotype: PhenotypeId, isMale: boolean): string {
  if (isMale) {
    switch (phenotype) {
      case 'africa':
        // Crisp architectural tapered fade crown
        return 'M -6.4 -1.6 C -7.0 -6.4 -3.6 -9.7 2.2 -9.4 C 5.2 -9.2 6.8 -7.4 6.7 -5.5 C 4.8 -6.0 2.4 -6.0 -0.8 -5.4 C -3.0 -4.8 -4.4 -3.0 -5.0 -1.0 Z';
      case 'asia':
        // Clean sharp side-swept crop
        return 'M -6.7 0.4 C -7.3 -5.2 -3.8 -9.2 2.2 -9.1 C 5.4 -8.9 7.1 -6.9 6.8 -4.7 C 4.5 -5.8 1.4 -6.0 -1.5 -4.6 C -3.4 -3.6 -4.3 -1.2 -4.9 0.7 Z';
      case 'latam':
        // Sculpted mid-fade with fuller textured wave top
        return 'M -6.8 0.0 C -7.6 -5.8 -3.8 -10.0 2.0 -9.6 C 5.2 -9.4 7.0 -7.2 6.8 -5.0 C 4.6 -5.9 1.6 -6.1 -1.3 -4.9 C -3.4 -4.0 -4.2 -1.6 -4.9 0.4 Z';
      case 'europe':
      default:
        // Sculpted athletic fade
        return 'M -6.7 0.2 C -7.4 -5.4 -4.0 -9.5 1.8 -9.3 C 4.8 -9.2 6.8 -7.4 6.7 -5.2 C 4.6 -6.1 1.6 -6.2 -1.2 -5.0 C -3.2 -4.2 -4.1 -1.8 -4.8 0.5 Z';
    }
  }

  switch (phenotype) {
    case 'africa':
      // Smooth sculpted edges leading back to high crown puff
      return 'M -6.4 0.4 C -7.1 -5.2 -3.7 -9.2 1.8 -9.0 C 4.7 -8.8 6.3 -6.8 6.2 -4.9 C 4.1 -5.5 1.4 -5.6 -1.5 -4.4 C -3.4 -3.5 -4.3 -1.2 -4.9 0.8 Z';
    case 'asia':
      // Sleek straight crown sweep
      return 'M -6.3 0.9 C -6.9 -4.8 -3.7 -8.8 1.7 -8.7 C 4.7 -8.5 6.4 -6.6 6.2 -4.6 C 4.2 -5.5 1.1 -5.5 -1.6 -4.2 C -3.5 -3.3 -4.2 -0.9 -4.8 1.2 Z';
    case 'latam':
      // Fuller wavy crown silhouette
      return 'M -6.4 0.8 C -7.2 -5.3 -3.6 -9.3 1.9 -9.0 C 4.8 -8.8 6.5 -6.7 6.3 -4.7 C 4.2 -5.6 1.3 -5.6 -1.5 -4.3 C -3.5 -3.3 -4.2 -0.9 -4.9 1.1 Z';
    case 'europe':
    default:
      return 'M -6.3 0.8 C -7.0 -5.0 -3.8 -9.0 1.6 -8.8 C 4.6 -8.7 6.3 -6.8 6.2 -4.8 C 4.2 -5.6 1.2 -5.6 -1.5 -4.3 C -3.4 -3.4 -4.2 -1.0 -4.8 1.2 Z';
  }
}

/* ============================================================================
 * EXERCISE ANIMATOR COMPONENT (60FPS RIGGED ATHLETE ENGINE)
 * ========================================================================== */
interface ExerciseAnimatorProps {
  animationId: ExerciseAnimationId;
  appearance: FigureAppearance;
  lang: Language;
  fillContainer?: boolean;
  showControls?: boolean;
  paused?: boolean;
  onBodyTypeChange?: (next: BodyType) => void;
  onVisualStyleChange?: (next: VisualStyle) => void;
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
  onVisualStyleChange,
  onOpenColorPicker,
}: ExerciseAnimatorProps) {
  const uid = useId().replace(/:/g, '');
  const spec = ANIMATIONS[animationId] ?? ANIMATIONS.pushup_incline;
  const activePhenotype: PhenotypeId = appearance.phenotype ?? 'europe';
  const visualStyle: VisualStyle =
    appearance.visualStyle === 'three3d' ||
    appearance.visualStyle === 'clip' ||
    appearance.visualStyle === 'studio' ||
    appearance.visualStyle === 'schema'
      ? appearance.visualStyle
      : 'three3d';
  const studioSpec = useMemo(
    () =>
      resolveStudioSequence(animationId, appearance.bodyType, activePhenotype),
    [animationId, appearance.bodyType, activePhenotype]
  );
  const activeCycleMs =
    visualStyle === 'studio' ? studioSpec.cycleMs : spec.cycleMs;
  const usesReactProgressLoop =
    visualStyle === 'studio' || visualStyle === 'schema';

  const [internalPaused, setInternalPaused] = useState(false);
  const [showMuscles, setShowMuscles] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 0.75 | 1 | 1.5>(1);
  const [progress, setProgress] = useState(0);
  const [restartToken, setRestartToken] = useState(0);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({
    w: 320,
    h: 180,
  });
  const [isStageVisible, setIsStageVisible] = useState(true);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  // Respect prefers-reduced-motion on initial mount while letting user press Play
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInternalPaused(true);
      setProgress(0.45);
    }
  }, []);

  // Measure container size & visibility so portrait phones get hero framing
  // and hidden responsive copies pause their RAF loop (zero wasted CPU/GPU)
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const visible = rect.width > 20 && rect.height > 20;
      setIsStageVisible(visible);
      if (visible) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isPaused = externalPaused || internalPaused;

  useEffect(() => {
    setProgress(0);
    lastTsRef.current = null;
  }, [animationId]);

  useEffect(() => {
    if (!usesReactProgressLoop || isPaused || !isStageVisible) {
      lastTsRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTsRef.current !== null) {
        const dt = Math.min(64, now - lastTsRef.current);
        setProgress((prev) => (prev + (dt * speed) / activeCycleMs) % 1);
      }
      lastTsRef.current = now;
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
    };
  }, [usesReactProgressLoop, isPaused, isStageVisible, speed, activeCycleMs]);

  const bounds = useMemo(() => computeExerciseBounds(spec), [spec]);
  const guidePath = useMemo(() => buildMotionGuidePath(spec), [spec]);

  // Compute aspect-matched studio camera viewBox (fills portrait phones cleanly without letterbox waste)
  const camera = useMemo(() => {
    const aspect = Math.max(0.45, Math.min(2.6, stageSize.w / stageSize.h));
    const cx = (bounds.minX + bounds.maxX) / 2;
    const padX = fillContainer && aspect < 1.05 ? 36 : 58;
    const padTop = 34;
    const padBot = 30;
    const needW = Math.max(132, bounds.maxX - bounds.minX + padX * 2);
    const needH = Math.max(122, bounds.maxY - bounds.minY + padTop + padBot);

    let vbW: number;
    let vbH: number;
    if (needW / needH > aspect) {
      vbW = needW;
      vbH = needW / aspect;
    } else {
      vbH = needH;
      vbW = needH * aspect;
    }

    const vbX = cx - vbW / 2;
    // Anchor gym floor cleanly near bottom ~80% while guaranteeing headroom above minY
    const idealFloorRatio = aspect < 1.05 ? 0.78 : 0.84;
    let vbY = 154 - vbH * idealFloorRatio;
    if (bounds.minY - padTop < vbY) {
      vbY = bounds.minY - padTop;
    }
    if (bounds.maxY + 22 > vbY + vbH) {
      vbY = bounds.maxY + 22 - vbH;
    }

    return { vbX, vbY, vbW, vbH, aspect };
  }, [bounds, fillContainer, stageSize.h, stageSize.w]);

  const { pose, phase } = useMemo(
    () => samplePose(spec.keyframes, progress, spec.isometric),
    [spec.keyframes, progress, spec.isometric]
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

  const thighRStart = isMale ? 11.4 : 10.9;
  const thighREnd = isMale ? 7.1 : 6.2;
  const calfRStart = isMale ? 6.8 : 5.9;
  const calfREnd = isMale ? 4.1 : 3.5;
  const upperArmStart = isMale ? 7.6 : 5.8;
  const upperArmEnd = isMale ? 5.6 : 4.4;
  const forearmStart = isMale ? 5.4 : 4.2;
  const forearmEnd = isMale ? 3.7 : 3.0;

  // Spine-aligned head angle & front-consistent flip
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

  // Smooth anatomical effort wave synced with peak rep contraction
  const exertionWave = 0.5 + 0.5 * Math.sin(progress * Math.PI * 2 - Math.PI / 2);
  const primaryFillOpacity = 0.56 + exertionWave * 0.30;
  const secondaryFillOpacity = 0.36 + exertionWave * 0.22;

  const sleeveMidF = lerpPt(pose.shoulder, pose.elbowF, 0.46);
  const sleeveMidB = lerpPt(pose.shoulder, pose.elbowB, 0.46);
  const shortsMidF = lerpPt(pose.hip, pose.kneeF, 0.52);
  const shortsMidB = lerpPt(pose.hip, pose.kneeB, 0.52);
  const sockMidF = lerpPt(pose.kneeF, pose.ankleF, 0.80);

  const shoeF = buildTrainerShoe(pose.ankleF, pose.toeF);
  const shoeB = buildTrainerShoe(pose.ankleB, pose.toeB);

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

  const zoneAnchors: Record<MuscleZone, Point> = {
    chest: torso.chestPt,
    back: torso.backPt,
    core: torso.corePt,
    hips: torso.hipsPt,
    legs: legMuscleF.center,
    arms: armMuscleF.center,
  };

  // Unique SVG gradient & filter IDs per instance
  const wallGradId = `wall-${uid}`;
  const floorGradId = `floor-${uid}`;
  const spotId = `spot-${uid}`;
  const skinGradId = `skin-${uid}`;
  const headGradId = `head-${uid}`;
  const topGradId = `top-${uid}`;
  const hairGradId = `hair-${uid}`;
  const bottomGradId = `bot-${uid}`;
  const primaryMuscleGradId = `pmusc-${uid}`;
  const secondaryMuscleGradId = `smusc-${uid}`;
  const muscleGlowId = `mglow-${uid}`;

  const bodyOutline = '#0D100B';
  const muscleRim = (zone: MuscleZone) =>
    isPrimaryZone(zone) ? '#FFE6D6' : '#FEF3C7';
  const muscleGrad = (zone: MuscleZone) =>
    isPrimaryZone(zone)
      ? `url(#${primaryMuscleGradId})`
      : `url(#${secondaryMuscleGradId})`;
  const muscleOpacity = (zone: MuscleZone) =>
    isPrimaryZone(zone) ? primaryFillOpacity : secondaryFillOpacity;

  // Dynamic contact shadow helper: sharper & darker near floor (y = 152)
  const contactShadow = (pt: Point, baseRx: number) => {
    const height = Math.max(0, 152 - pt.y);
    const factor = Math.max(0.18, 1 - height / 95);
    return {
      cx: pt.x,
      rx: baseRx * (0.85 + (1 - factor) * 0.9),
      ry: 2.8 * (0.9 + (1 - factor) * 0.5),
      opacity: 0.44 * factor,
    };
  };

  const footShadowF = contactShadow(pose.ankleF, 15);
  const footShadowB = contactShadow(pose.ankleB, 14);
  const handShadowF = contactShadow(pose.handF, 11);
  const bodyCenterShadow = contactShadow(
    lerpPt(pose.hip, pose.shoulder, 0.4),
    56
  );

  // Fullscreen callout layout adapts to live camera bounds so tags never clip
  const showCallouts = showMuscles && fillContainer && camera.vbW >= 180;
  const hairCrownPath = getHairCrownPath(activePhenotype, isMale);
  const guidePoint =
    spec.guideJoint !== 'none' ? pose[spec.guideJoint] : null;

  return (
    <div
      className={`w-full flex flex-col ${fillContainer ? 'h-full min-h-0' : ''}`}
    >
      <div
        ref={stageRef}
        className={`relative w-full overflow-hidden bg-[#0C0F0B] ${
          fillContainer
            ? 'flex-1 min-h-0 rounded-none border-0'
            : 'aspect-[16/9] rounded-xl border border-black/10 dark:border-white/[0.08]'
        }`}
      >
        {visualStyle === 'three3d' ? (
          isStageVisible ? (
            <ThreeExerciseStage
              animationId={animationId}
              appearance={appearance}
              lang={lang}
              showMuscles={showMuscles}
              isPaused={isPaused}
              speed={speed}
              restartToken={restartToken}
              fillContainer={fillContainer}
              interactiveOrbit={fillContainer && showControls}
            />
          ) : (
            <div className="w-full h-full bg-[#0D100C]" />
          )
        ) : visualStyle === 'clip' ? (
          isStageVisible ? (
            <VideoClipStage
              animationId={animationId}
              appearance={appearance}
              lang={lang}
              showMuscles={showMuscles}
              isPaused={isPaused}
              speed={speed}
              restartToken={restartToken}
              fillContainer={fillContainer}
              showControls={showControls}
              onSwitchStyle={onVisualStyleChange}
            />
          ) : (
            <div className="w-full h-full bg-[#0B0E0A]" />
          )
        ) : visualStyle === 'studio' ? (
          <StudioExerciseStage
            animationId={animationId}
            appearance={appearance}
            lang={lang}
            progress={progress}
            showMuscles={showMuscles}
            fillContainer={fillContainer}
            stageAspect={stageSize.w / stageSize.h}
          />
        ) : (
          <div
            data-testid="schema-exercise-stage"
            data-visual-style="schema"
            className="relative w-full h-full"
          >
            {/* Top Stage Bar: Clean Unboxed Target Muscle Legend */}
            <div className="absolute top-2.5 left-3 right-3 z-10 flex items-start justify-between gap-2 pointer-events-none">
              {showMuscles ? (
                <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 px-2.5 py-1 rounded-lg bg-[#0D100C]/76 backdrop-blur-sm border border-white/10 text-[10.5px] sm:text-[11px] font-semibold text-[#F4F5F0]">
                  {spec.activeZones.map((zone, idx) => (
                    <span
                      key={zone}
                      className="inline-flex items-center gap-1.5"
                    >
                      {idx > 0 && (
                        <span aria-hidden="true" className="text-white/35">
                          ·
                        </span>
                      )}
                      <span
                        className={
                          idx === 0 ? 'text-[#FF8A50] font-bold' : 'text-[#E3E7DF]'
                        }
                      >
                        {MUSCLE_LABELS[zone][lang]}
                      </span>
                      {idx === 0 && fillContainer && (
                        <span className="text-[9.5px] text-[#FFA673] font-semibold">
                          · {lang === 'nl' ? 'Primair' : 'Primary'}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              ) : (
                <div />
              )}
            </div>

            {/* 60FPS Sculpted Seamless Anatomical Figure SVG */}
            <svg
              viewBox={`${camera.vbX.toFixed(1)} ${camera.vbY.toFixed(1)} ${camera.vbW.toFixed(1)} ${camera.vbH.toFixed(1)}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-full block"
              role="img"
              aria-label={phase[lang]}
            >
              <defs>
                <linearGradient id={wallGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#181D16" />
                  <stop offset="68%" stopColor="#111510" />
                  <stop offset="100%" stopColor="#0D100C" />
                </linearGradient>
                <linearGradient id={floorGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1A2017" />
                  <stop offset="35%" stopColor="#121610" />
                  <stop offset="100%" stopColor="#090B08" />
                </linearGradient>
                <radialGradient id={spotId} cx="52%" cy="34%" r="58%">
                  <stop offset="0%" stopColor="#7C9A6A" stopOpacity="0.2" />
                  <stop offset="48%" stopColor="#4A5D3F" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={skinGradId} x1="0.08" y1="0" x2="0.82" y2="1">
                  <stop offset="0%" stopColor={skin.light} />
                  <stop offset="52%" stopColor={skin.mid} />
                  <stop offset="100%" stopColor={skin.shadow} />
                </linearGradient>
                <radialGradient id={headGradId} cx="64%" cy="30%" r="68%">
                  <stop offset="0%" stopColor={skin.light} />
                  <stop offset="54%" stopColor={skin.mid} />
                  <stop offset="100%" stopColor={skin.shadow} />
                </radialGradient>
                <linearGradient id={topGradId} x1="0.05" y1="0" x2="0.55" y2="1">
                  <stop offset="0%" stopColor={outfit.topLight} />
                  <stop offset="52%" stopColor={outfit.topMain} />
                  <stop offset="100%" stopColor={outfit.topDark} />
                </linearGradient>
                <linearGradient id={bottomGradId} x1="0" y1="0" x2="0.45" y2="1">
                  <stop offset="0%" stopColor="#3B4237" />
                  <stop offset="48%" stopColor={outfit.bottomMain} />
                  <stop offset="100%" stopColor={outfit.bottomBack} />
                </linearGradient>
                <linearGradient id={hairGradId} x1="0.2" y1="0" x2="0.15" y2="1">
                  <stop offset="0%" stopColor={hair.highlight} />
                  <stop offset="68%" stopColor={hair.main} />
                </linearGradient>
                <linearGradient id={primaryMuscleGradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FF7A29" />
                  <stop offset="52%" stopColor="#FF4500" />
                  <stop offset="100%" stopColor="#BD2400" />
                </linearGradient>
                <linearGradient id={secondaryMuscleGradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FCD34D" />
                  <stop offset="100%" stopColor="#EA580C" />
                </linearGradient>
              </defs>

          {/* STUDIO BACKDROP WALL & OVERHEAD KEY-LIGHT */}
          <rect
            x={camera.vbX - 40}
            y={camera.vbY - 40}
            width={camera.vbW + 80}
            height={152 - (camera.vbY - 40)}
            fill={`url(#${wallGradId})`}
          />
          <rect
            x={camera.vbX - 40}
            y={camera.vbY - 40}
            width={camera.vbW + 80}
            height={camera.vbH + 80}
            fill={`url(#${spotId})`}
          />

          {/* ARCHITECTURAL GYM FLOOR PLANE */}
          <rect
            x={camera.vbX - 40}
            y="152"
            width={camera.vbW + 80}
            height={Math.max(60, camera.vbY + camera.vbH - 152 + 40)}
            fill={`url(#${floorGradId})`}
          />
          <line
            x1={camera.vbX - 40}
            y1="152"
            x2={camera.vbX + camera.vbW + 40}
            y2="152"
            stroke="#5D7352"
            strokeOpacity="0.38"
            strokeWidth="1.1"
          />

          {/* SUBTLE STUDIO DEPTH LINES */}
          <g stroke="#FFFFFF" strokeOpacity="0.032" strokeWidth="0.7">
            <line x1={camera.vbX - 20} y1="68" x2={camera.vbX + camera.vbW + 20} y2="68" />
            <line x1={camera.vbX - 20} y1="110" x2={camera.vbX + camera.vbW + 20} y2="110" />
            <line x1="160" y1={camera.vbY - 10} x2="160" y2="152" />
          </g>

          {/* DYNAMIC GROUND CONTACT SHADOWS */}
          <g pointerEvents="none">
            <ellipse
              cx={bodyCenterShadow.cx}
              cy="155.2"
              rx={bodyCenterShadow.rx}
              ry="4.2"
              fill="#000000"
              fillOpacity={bodyCenterShadow.opacity * 0.72}
            />
            <ellipse
              cx={footShadowB.cx}
              cy="153.8"
              rx={footShadowB.rx}
              ry={footShadowB.ry}
              fill="#000000"
              fillOpacity={footShadowB.opacity}
            />
            <ellipse
              cx={footShadowF.cx}
              cy="154.0"
              rx={footShadowF.rx}
              ry={footShadowF.ry}
              fill="#000000"
              fillOpacity={footShadowF.opacity}
            />
            {pose.handF.y > 136 && (
              <ellipse
                cx={handShadowF.cx}
                cy="153.5"
                rx={handShadowF.rx}
                ry={handShadowF.ry}
                fill="#000000"
                fillOpacity={handShadowF.opacity}
              />
            )}
          </g>

          {/* ENVIRONMENT PROPS */}
          {spec.prop === 'mat' && (
            <g>
              <rect
                x="44"
                y="150.2"
                width="232"
                height="4.6"
                rx="2.3"
                fill="#2E3B28"
                stroke="#4F6445"
                strokeOpacity="0.55"
                strokeWidth="0.7"
              />
              <line
                x1="50"
                y1="151.3"
                x2="270"
                y2="151.3"
                stroke="#7B966C"
                strokeOpacity="0.3"
                strokeWidth="0.7"
              />
            </g>
          )}

          {spec.prop === 'incline_bench' && (
            <g>
              <rect
                x="208"
                y="114"
                width="68"
                height="39"
                rx="4"
                fill="#181D16"
                stroke="#5F7553"
                strokeOpacity="0.65"
                strokeWidth="1.2"
              />
              <rect x="208" y="114" width="68" height="7.5" rx="2.5" fill="#2A3325" />
              <line
                x1="212"
                y1="121.5"
                x2="272"
                y2="121.5"
                stroke="#EA580C"
                strokeOpacity="0.8"
                strokeWidth="1.5"
              />
            </g>
          )}

          {spec.prop === 'bar' && (
            <g>
              <line
                x1="134"
                y1={Math.min(12, camera.vbY)}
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
                stroke="#A5AEA0"
                strokeWidth="4.4"
                strokeLinecap="round"
              />
              <circle cx="134" cy="52" r="5" fill="#EA580C" fillOpacity="0.32" />
            </g>
          )}

          {/* SUBTLE MOVEMENT TRAJECTORY ARC */}
          {guidePath && (
            <g pointerEvents="none">
              <path
                d={guidePath}
                fill="none"
                stroke="#EA580C"
                strokeOpacity="0.24"
                strokeWidth="1.35"
                strokeDasharray="3.2 3.2"
                strokeLinecap="round"
              />
              {guidePoint && (
                <circle
                  cx={guidePoint.x}
                  cy={guidePoint.y}
                  r="2.4"
                  fill="#EA580C"
                  fillOpacity="0.45"
                />
              )}
            </g>
          )}

          {/* NEUTRAL SPINE ALIGNMENT GUIDE ON PLANK */}
          {animationId === 'plank_core' && (
            <line
              x1={pose.shoulder.x}
              y1={pose.shoulder.y - 15}
              x2={pose.ankleF.x}
              y2={pose.ankleF.y - 11}
              stroke="#8AA678"
              strokeOpacity="0.65"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
          )}

          {/* UNIFIED SCULPTED ATHLETE GROUP */}
          <g>
          {/* LAYER 1: FAR (BACK) LIMBS — Seamless Organic Contours Dimmed for 3D Depth */}
          <g opacity="0.88" stroke="none">
            <path
              d={buildSculptedSegment(
                pose.hip,
                pose.kneeB,
                thighRStart * 0.94,
                thighREnd * 0.94,
                thighRStart * 1.02,
                thighRStart * 0.86,
                0.42
              )}
              fill={isMale ? skin.back : outfit.bottomBack}
            />
            <circle
              cx={pose.kneeB.x}
              cy={pose.kneeB.y}
              r={thighREnd * 0.92}
              fill={isMale ? skin.back : outfit.bottomBack}
            />
            {isMale && (
              <path
                d={buildSculptedSegment(
                  pose.hip,
                  shortsMidB,
                  thighRStart * 0.99,
                  thighREnd * 1.12,
                  thighRStart * 1.06,
                  thighRStart * 0.92,
                  0.45
                )}
                fill={outfit.bottomBack}
              />
            )}
            <path
              d={buildSculptedSegment(
                pose.kneeB,
                pose.ankleB,
                calfRStart * 0.93,
                calfREnd * 0.93,
                calfRStart * 0.92,
                calfRStart * 1.14,
                0.35
              )}
              fill={isMale ? skin.back : outfit.bottomBack}
            />
            <path d={shoeB.body} fill="#181C16" />

            <path
              d={buildSculptedSegment(
                pose.shoulder,
                pose.elbowB,
                upperArmStart * 0.92,
                upperArmEnd * 0.92,
                upperArmStart * 1.02,
                upperArmStart * 0.88,
                0.42
              )}
              fill={skin.back}
            />
            <circle
              cx={pose.elbowB.x}
              cy={pose.elbowB.y}
              r={upperArmEnd * 0.88}
              fill={skin.back}
            />
            {isMale && (
              <path
                d={buildSculptedSegment(
                  pose.shoulder,
                  sleeveMidB,
                  upperArmStart * 1.02,
                  upperArmEnd * 1.05,
                  upperArmStart * 1.08,
                  upperArmStart * 0.94,
                  0.48
                )}
                fill={outfit.topDark}
              />
            )}
            <path
              d={buildSculptedSegment(
                pose.elbowB,
                pose.handB,
                forearmStart * 0.92,
                forearmEnd * 0.92,
                forearmStart * 1.02,
                forearmStart * 0.86,
                0.32
              )}
              fill={skin.back}
            />
            <path
              d={buildSculptedHand(pose.elbowB, pose.handB, isMale ? 0.94 : 0.8)}
              fill={skin.back}
            />
          </g>

          {/* LAYER 2: SCULPTED ATHLETIC TORSO, NECK & PHENOTYPE HEAD */}
          <g>
            {/* Anatomical Neck & Trapezius — Seamless Transition */}
            <path
              d={buildSculptedSegment(
                pose.shoulder,
                pose.head,
                isMale ? 5.3 : 4.2,
                isMale ? 4.0 : 3.3,
                isMale ? 4.9 : 3.8,
                isMale ? 4.7 : 3.7,
                0.48
              )}
              fill={`url(#${skinGradId})`}
              stroke="none"
            />

            {/* Torso Base + Performance Garments */}
            <path
              d={torso.fullBody}
              fill={`url(#${skinGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.42"
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
            <path
              d={torso.topGarment}
              fill={`url(#${topGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.44"
              strokeWidth="0.72"
              strokeLinejoin="round"
            />
            {/* Sculptural Rim Light on Torso Front */}
            <path
              d={torso.torsoRimPath}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.16"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d={torso.bottomGarment}
              fill={`url(#${bottomGradId})`}
              stroke={bodyOutline}
              strokeOpacity="0.58"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Tactical Waistband Accent */}
            <line
              x1={torso.waistBandL.x}
              y1={torso.waistBandL.y}
              x2={torso.waistBandR.x}
              y2={torso.waistBandR.y}
              stroke="#EA580C"
              strokeOpacity="0.82"
              strokeWidth="1.5"
              strokeLinecap="round"
            />

            {/* 3D-LIT PHENOTYPE-AUTHENTIC HEAD */}
            <g
              transform={`translate(${pose.head.x.toFixed(1)}, ${pose.head.y.toFixed(1)}) rotate(${headAngleDeg.toFixed(1)}) scale(${headFlipX}, 1)`}
            >
              {renderPhenotypeHairBack(
                activePhenotype,
                isMale,
                hairGradId,
                bodyOutline,
                ponySway
              )}

              {/* Sculpted Cranium & Editorial Side Profile */}
              <path
                d={
                  isMale
                    ? 'M -6.3 -2.2 C -6.9 -7.4 -1.6 -9.4 3.4 -8.2 C 6.2 -7.4 7.0 -4.8 7.0 -2.4 C 7.2 -1.0 8.1 0.1 7.6 1.2 C 7.2 1.8 6.8 2.4 6.6 3.5 C 6.2 5.4 4.3 7.2 1.2 7.5 C -2.8 7.8 -5.9 5.2 -6.4 1.4 Z'
                    : 'M -5.8 -2.1 C -6.4 -7.0 -1.4 -8.8 3.1 -7.6 C 5.7 -6.9 6.5 -4.4 6.5 -2.2 C 6.6 -0.9 7.4 0.0 7.0 1.0 C 6.6 1.6 6.2 2.2 6.0 3.2 C 5.5 5.0 3.8 6.6 0.9 6.9 C -2.6 7.2 -5.4 4.8 -5.9 1.2 Z'
                }
                fill={`url(#${headGradId})`}
                stroke={bodyOutline}
                strokeOpacity="0.64"
                strokeWidth="0.88"
                strokeLinejoin="round"
              />

              {/* Subtle Jawline, Ear & Studio Key-Light Rim */}
              <path
                d={
                  isMale
                    ? 'M -2.2 4.9 Q 1.6 6.2 4.8 4.9'
                    : 'M -1.9 4.5 Q 1.4 5.6 4.2 4.5'
                }
                fill="none"
                stroke={skin.shadow}
                strokeOpacity="0.54"
                strokeWidth="0.75"
                strokeLinecap="round"
              />
              <path
                d="M -2.2 -0.6 C -3.4 -0.4 -3.4 2.0 -1.9 2.2"
                fill="none"
                stroke={skin.shadow}
                strokeOpacity="0.48"
                strokeWidth="0.7"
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
                strokeOpacity="0.24"
                strokeWidth="0.78"
                strokeLinecap="round"
              />

              {/* Phenotype-Matched Hair Crown */}
              <path
                d={hairCrownPath}
                fill={`url(#${hairGradId})`}
                stroke={bodyOutline}
                strokeOpacity="0.54"
                strokeWidth="0.78"
                strokeLinejoin="round"
              />

              {/* Orange Tactical Hair Tie (Female) */}
              {!isMale && (
                <rect
                  x={activePhenotype === 'africa' ? '-7.3' : '-7.1'}
                  y={activePhenotype === 'africa' ? '-4.6' : '-3.3'}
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

            {/* TORSO ANATOMICAL MUSCLE-GROUP OVERLAYS WITH LIGHTWEIGHT HALO GLOW */}
            {showMuscles && (
              <g pointerEvents="none">
                {hasZone('chest') && (
                  <g>
                    <path
                      d={torso.chestMuscle}
                      fill="none"
                      stroke="#FF4D00"
                      strokeOpacity="0.26"
                      strokeWidth="4.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d={torso.chestMuscle}
                      fill="none"
                      stroke={bodyOutline}
                      strokeOpacity="0.65"
                      strokeWidth="1.6"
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
                        strokeOpacity="0.6"
                        strokeWidth="0.72"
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
                        strokeOpacity="0.58"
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
                        strokeOpacity="0.6"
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
                        strokeOpacity="0.55"
                        strokeWidth="0.72"
                        strokeLinecap="round"
                      />
                    ))}
                  </g>
                )}
              </g>
            )}
          </g>

          {/* LAYER 3: NEAR (FRONT) LIMBS — Unified Outer Silhouette + Seamless Joint Blends */}
          <g>
            {/* Unified Outer Contour Pass for Front Leg (No Internal Knee Seam) */}
            <g
              fill="none"
              stroke={bodyOutline}
              strokeOpacity="0.52"
              strokeWidth="1.7"
              strokeLinejoin="round"
            >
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
              />
              <circle cx={pose.kneeF.x} cy={pose.kneeF.y} r={thighREnd * 0.96} />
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
              />
            </g>

            {/* Front Thigh + Seamless Knee + Calf Fill */}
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
              stroke="none"
            />
            <circle
              cx={pose.kneeF.x}
              cy={pose.kneeF.y}
              r={thighREnd * 0.96}
              fill={isMale ? `url(#${skinGradId})` : `url(#${bottomGradId})`}
            />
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
              stroke="none"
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
                strokeOpacity="0.44"
                strokeWidth="0.72"
                strokeLinejoin="round"
              />
            )}
            <path
              d={buildRimHighlight(pose.hip, pose.kneeF, thighRStart * 0.62, thighREnd * 0.62)}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.18"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
            <path
              d={buildRimHighlight(pose.kneeF, pose.ankleF, calfRStart * 0.56, calfREnd * 0.56)}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.16"
              strokeWidth="1.0"
              strokeLinecap="round"
            />
            <path
              d={buildSculptedSegment(
                sockMidF,
                pose.ankleF,
                calfREnd * 1.16,
                calfREnd * 1.04,
                calfREnd * 1.14,
                calfREnd * 1.1,
                0.5
              )}
              fill="#DCE0D6"
              stroke={bodyOutline}
              strokeOpacity="0.42"
              strokeWidth="0.65"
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
              d={shoeF.accent}
              stroke="#EA580C"
              strokeOpacity="0.85"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <path
              d={shoeF.sole}
              stroke="#E6EAE0"
              strokeWidth="1.7"
              strokeLinecap="round"
            />

            {/* ACTIVE LEG MUSCLE OVERLAY */}
            {showMuscles && hasZone('legs') && (
              <g pointerEvents="none">
                <path
                  d={legMuscleF.path}
                  fill="none"
                  stroke="#FF4D00"
                  strokeOpacity="0.26"
                  strokeWidth="4.4"
                  strokeLinejoin="round"
                />
                <path
                  d={legMuscleF.path}
                  fill="none"
                  stroke={bodyOutline}
                  strokeOpacity="0.65"
                  strokeWidth="1.6"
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
                  strokeOpacity="0.6"
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Unified Outer Contour Pass for Front Arm (No Internal Shoulder/Elbow Seam) */}
            <g
              fill="none"
              stroke={bodyOutline}
              strokeOpacity="0.52"
              strokeWidth="1.6"
              strokeLinejoin="round"
            >
              <circle cx={pose.shoulder.x} cy={pose.shoulder.y} r={upperArmStart * 1.0} />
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
              />
              <circle cx={pose.elbowF.x} cy={pose.elbowF.y} r={upperArmEnd * 0.94} />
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
              />
              <path d={buildSculptedHand(pose.elbowF, pose.handF, isMale ? 1.0 : 0.85)} />
            </g>

            {/* Front Deltoid + Upper Arm + Seamless Elbow + Forearm + Hand Fill */}
            <circle
              cx={pose.shoulder.x}
              cy={pose.shoulder.y}
              r={isMale ? upperArmStart * 0.92 : upperArmStart * 1.02}
              fill={`url(#${skinGradId})`}
            />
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
              stroke="none"
            />
            <circle
              cx={pose.elbowF.x}
              cy={pose.elbowF.y}
              r={upperArmEnd * 0.94}
              fill={`url(#${skinGradId})`}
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
              stroke="none"
            />
            <path
              d={buildSculptedHand(pose.elbowF, pose.handF, isMale ? 1.0 : 0.85)}
              fill={`url(#${skinGradId})`}
              stroke="none"
            />
            {isMale && (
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
                strokeOpacity="0.44"
                strokeWidth="0.72"
                strokeLinejoin="round"
              />
            )}
            <path
              d={buildRimHighlight(pose.shoulder, pose.elbowF, upperArmStart * 0.62, upperArmEnd * 0.6)}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.2"
              strokeWidth="1.05"
              strokeLinecap="round"
            />
            <path
              d={buildRimHighlight(pose.elbowF, pose.handF, forearmStart * 0.56, forearmEnd * 0.56)}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.18"
              strokeWidth="0.9"
              strokeLinecap="round"
            />

            {/* ACTIVE ARM / SHOULDER MUSCLE OVERLAY */}
            {showMuscles && hasZone('arms') && (
              <g pointerEvents="none">
                <path
                  d={armMuscleF.path}
                  fill="none"
                  stroke="#FF4D00"
                  strokeOpacity="0.26"
                  strokeWidth="4.4"
                  strokeLinejoin="round"
                />
                <path
                  d={armMuscleF.path}
                  fill="none"
                  stroke={bodyOutline}
                  strokeOpacity="0.65"
                  strokeWidth="1.6"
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
                  strokeOpacity="0.6"
                  strokeWidth="0.75"
                  strokeLinecap="round"
                />
              </g>
            )}
          </g>
          </g>

          {/* DYNAMIC TACTICAL KETTLEBELL PROP */}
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
                    stroke="#485046"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={bellX}
                    cy={bellY}
                    r="10.2"
                    fill="#1C201B"
                    stroke="#5B6656"
                    strokeWidth="1.2"
                  />
                  <path
                    d={`M ${(bellX - 7.8).toFixed(1)} ${(bellY - 2).toFixed(1)} Q ${bellX.toFixed(1)} ${(bellY + 1.6).toFixed(1)} ${(bellX + 7.8).toFixed(1)} ${(bellY - 2).toFixed(1)}`}
                    fill="none"
                    stroke="#EA580C"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={bellX - 3.3}
                    cy={bellY - 3.7}
                    r="2.3"
                    fill="#FFFFFF"
                    fillOpacity="0.22"
                  />
                </g>
              );
            })()}

          {/* LAYER 4: FULL-SCREEN PRECISION ANATOMICAL CALLOUT POINTERS */}
          {showCallouts && (
            <g pointerEvents="none">
              {spec.activeZones.slice(0, 3).map((zone, idx) => {
                const anchor = zoneAnchors[zone];
                const isPrimary = idx === 0;
                const onRight = idx % 2 === 0;
                const label = MUSCLE_LABELS[zone][lang];
                const boxW = Math.min(80, Math.max(50, label.length * 4.0 + 12));
                const margin = 8;
                const boxX = onRight
                  ? camera.vbX + camera.vbW - margin - boxW
                  : camera.vbX + margin;
                const tagY = camera.vbY + 34 + idx * 28;
                const color = isPrimary ? '#FF4D00' : '#F59E0B';
                const edgeX = onRight ? boxX : boxX + boxW;
                const elbowX = onRight ? edgeX - 14 : edgeX + 14;
                return (
                  <g key={zone}>
                    <polyline
                      points={`${anchor.x.toFixed(1)},${anchor.y.toFixed(1)} ${elbowX.toFixed(1)},${tagY.toFixed(1)} ${edgeX.toFixed(1)},${tagY.toFixed(1)}`}
                      fill="none"
                      stroke={color}
                      strokeOpacity="0.82"
                      strokeWidth={isPrimary ? '1.25' : '0.9'}
                      strokeDasharray={isPrimary ? undefined : '2.5 2'}
                    />
                    <circle
                      cx={anchor.x}
                      cy={anchor.y}
                      r={isPrimary ? 2.7 : 2.0}
                      fill={color}
                      stroke="#FFFFFF"
                      strokeWidth="0.9"
                    />
                    <rect
                      x={boxX}
                      y={tagY - 8.2}
                      width={boxW}
                      height="16.4"
                      rx="3.5"
                      fill="#11140F"
                      fillOpacity="0.88"
                      stroke={color}
                      strokeOpacity="0.85"
                      strokeWidth="0.8"
                    />
                    <text
                      x={boxX + boxW / 2}
                      y={tagY + 2.5}
                      textAnchor="middle"
                      fill="#F4F5F0"
                      fontSize="6.3"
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

            {/* Live Phase Caption Bar */}
            <div className="absolute inset-x-0 bottom-0 px-3.5 py-2 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between gap-3">
              <span
                className={`font-medium text-[#F3F4F0] truncate ${
                  fillContainer ? 'text-xs sm:text-sm' : 'text-[10.5px]'
                }`}
              >
                {phase[lang]}
              </span>
              <div className="w-16 sm:w-24 h-1 rounded-full bg-white/20 overflow-hidden shrink-0">
                <div
                  className="h-full bg-[#EA580C]"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controls Bar (Used in Full-Screen View & Hero Preview) */}
      {showControls && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0 px-4 sm:px-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInternalPaused((p) => !p)}
              className="h-10 px-3 rounded-lg bg-[#E4E7DF] dark:bg-[#1C2119] hover:bg-[#D7DBD1] dark:hover:bg-[#272D22] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#141712] dark:text-[#F3F4F0] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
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
                setInternalPaused(false);
                setProgress(0);
                setRestartToken((n) => n + 1);
              }}
              aria-label={lang === 'nl' ? 'Herstart' : 'Restart'}
              className="h-10 w-10 rounded-lg bg-[#E4E7DF] dark:bg-[#1C2119] hover:bg-[#D7DBD1] dark:hover:bg-[#272D22] border border-black/10 dark:border-white/10 flex items-center justify-center text-[#3A4036] dark:text-[#C2C7BC] cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowMuscles((m) => !m)}
              className={`h-10 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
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
            {onVisualStyleChange && (
              <div
                role="group"
                aria-label={lang === 'nl' ? 'Weergave stijl' : 'Display mode'}
                className="inline-flex items-center p-0.5 rounded-lg bg-[#E4E7DF] dark:bg-[#151813] border border-black/10 dark:border-white/10"
              >
                {(
                  [
                    { id: 'three3d' as const, label: '3D' },
                    { id: 'clip' as const, label: 'Clip' },
                    {
                      id: 'studio' as const,
                      label: lang === 'nl' ? 'Foto' : 'Photo',
                    },
                    {
                      id: 'schema' as const,
                      label: lang === 'nl' ? 'Figuur' : 'Figure',
                    },
                  ]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onVisualStyleChange(mode.id)}
                    className={`h-9 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      visualStyle === mode.id
                        ? mode.id === 'three3d' || mode.id === 'clip'
                          ? 'bg-[#EA580C] text-white'
                          : 'bg-[#4A5D3F] text-white'
                        : 'text-[#555C50] dark:text-[#9BA195]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            )}

            {onBodyTypeChange && (
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#E4E7DF] dark:bg-[#151813] border border-black/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => onBodyTypeChange('male')}
                  className={`h-9 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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
                  className={`h-9 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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
                className="h-10 px-3 rounded-lg bg-[#E4E7DF] dark:bg-[#1C2119] hover:bg-[#D7DBD1] dark:hover:bg-[#272D22] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#141712] dark:text-[#F3F4F0] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Palette className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>{lang === 'nl' ? 'Kleuren' : 'Colors'}</span>
              </button>
            )}

            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#E4E7DF] dark:bg-[#151813] border border-black/10 dark:border-white/10">
              {([0.5, 0.75, 1, 1.5] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeed(spd)}
                  className={`h-9 px-2 rounded-md font-mono text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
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
