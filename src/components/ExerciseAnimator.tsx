import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Palette, Pause, Play, RotateCcw } from 'lucide-react';
import { HAIR_COLORS, OUTFIT_COLORS, SKIN_TONES } from '../data/translations';
import type {
  BodyType,
  ExerciseAnimationId,
  FigureAppearance,
  Language,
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

interface AnimationSpec {
  cycleMs: number;
  prop: 'mat' | 'incline_bench' | 'bar' | 'kettlebell';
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

  return {
    fullBody,
    topGarment,
    bottomGarment,
    seamStart,
    seamEnd,
    chestPt: pt(0.26, 6.8),
    backPt: pt(0.32, -6.8),
    corePt: pt(0.64, 3.2),
  };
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
  const [internalPaused, setInternalPaused] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5>(1);
  const [progress, setProgress] = useState(0);

  const isPaused = externalPaused || internalPaused;
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    setProgress(0);
    lastTsRef.current = null;
  }, [animationId]);

  useEffect(() => {
    if (isPaused) {
      lastTsRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTsRef.current !== null) {
        const dt = Math.min(64, now - lastTsRef.current);
        setProgress((prev) => (prev + (dt * speed) / spec.cycleMs) % 1);
      }
      lastTsRef.current = now;
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
    };
  }, [isPaused, speed, spec.cycleMs]);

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

  const hasZone = (zone: MuscleZone) => spec.activeZones.includes(zone);

  const thighRStart = isMale ? 10.6 : 10.4;
  const thighREnd = isMale ? 6.6 : 5.8;
  const calfRStart = isMale ? 6.4 : 5.6;
  const calfREnd = isMale ? 3.8 : 3.2;
  const upperArmStart = isMale ? 7.0 : 5.3;
  const upperArmEnd = isMale ? 5.2 : 4.1;
  const forearmStart = isMale ? 5.1 : 4.0;
  const forearmEnd = isMale ? 3.4 : 2.8;

  const headDx = pose.head.x - pose.neck.x;
  const headDy = pose.head.y - pose.neck.y;
  const headLen = Math.hypot(headDx, headDy) || 1;
  const hUx = headDx / headLen;
  const hUy = headDy / headLen;
  const ponySway = Math.sin(progress * Math.PI * 2) * 3.8;
  const backHeadX = pose.head.x - pose.facing * 8.6 - hUx * 1.8;
  const backHeadY = pose.head.y - hUy * 1.4;

  const pulseOpacity = 0.28 + 0.3 * Math.sin(progress * Math.PI * 2);

  const sleeveMidF = lerpPt(pose.shoulder, pose.elbowF, 0.48);
  const sleeveMidB = lerpPt(pose.shoulder, pose.elbowB, 0.48);
  const shortsMidF = lerpPt(pose.hip, pose.kneeF, 0.52);
  const shortsMidB = lerpPt(pose.hip, pose.kneeB, 0.52);

  const shoeF = buildTrainerShoe(pose.ankleF, pose.toeF);
  const shoeB = buildTrainerShoe(pose.ankleB, pose.toeB);

  const skinGradId = `skin-${uid}`;
  const topGradId = `top-${uid}`;
  const hairGradId = `hair-${uid}`;
  const glowId = `glow-${uid}`;
  const spotId = `spot-${uid}`;

  return (
    <div
      className={`w-full flex flex-col ${fillContainer ? 'h-full min-h-0' : ''}`}
    >
      <div
        className={`relative w-full overflow-hidden bg-[#ECEEE8] dark:bg-[#0D100C] ${
          fillContainer
            ? 'flex-1 min-h-0 rounded-none border-0'
            : 'aspect-[16/9] rounded-xl border border-black/10 dark:border-white/[0.08]'
        }`}
      >
        <svg
          viewBox="0 0 320 180"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full block"
          role="img"
          aria-label={phase[lang]}
        >
          <defs>
            <radialGradient id={spotId} cx="50%" cy="44%" r="58%">
              <stop offset="0%" stopColor="#647D55" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={skinGradId} x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0%" stopColor={skin.light} />
              <stop offset="55%" stopColor={skin.mid} />
              <stop offset="100%" stopColor={skin.shadow} />
            </linearGradient>
            <linearGradient id={topGradId} x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0%" stopColor={outfit.topLight} />
              <stop offset="50%" stopColor={outfit.topMain} />
              <stop offset="100%" stopColor={outfit.topDark} />
            </linearGradient>
            <linearGradient id={hairGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={hair.highlight} />
              <stop offset="65%" stopColor={hair.main} />
            </linearGradient>
            <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F97316" stopOpacity="0.82" />
              <stop offset="60%" stopColor="#EA580C" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect x="0" y="0" width="320" height="180" fill={`url(#${spotId})`} />

          {/* Subtle Reference Grid */}
          <g stroke="currentColor" className="text-black/[0.05] dark:text-white/[0.04]" strokeWidth="0.9">
            <line x1="0" y1="45" x2="320" y2="45" />
            <line x1="0" y1="90" x2="320" y2="90" />
            <line x1="0" y1="135" x2="320" y2="135" />
            <line x1="80" y1="0" x2="80" y2="180" />
            <line x1="160" y1="0" x2="160" y2="180" />
            <line x1="240" y1="0" x2="240" y2="180" />
          </g>

          {/* Floor Line & Realistic Contact Shadow */}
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
            cy="154"
            rx="64"
            ry="3.4"
            fill="#000000"
            fillOpacity="0.32"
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
              fillOpacity="0.72"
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
                strokeOpacity="0.7"
                strokeWidth="1.4"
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

          {animationId === 'plank_core' && (
            <line
              x1={pose.shoulder.x}
              y1={pose.shoulder.y - 14}
              x2={pose.ankleF.x}
              y2={pose.ankleF.y - 11}
              stroke="#7A9469"
              strokeOpacity="0.5"
              strokeWidth="1.1"
              strokeDasharray="4 4"
            />
          )}

          {/* LAYER 1: BACK LIMBS */}
          <g>
            <path
              d={buildSculptedSegment(
                pose.hip,
                pose.kneeB,
                thighRStart * 0.94,
                thighREnd * 0.94,
                thighRStart * 1.02,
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
                  thighRStart * 1.0,
                  thighREnd * 1.15,
                  thighRStart * 1.06,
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
                calfRStart * 0.94,
                calfREnd * 0.94,
                calfRStart * 0.9,
                calfRStart * 1.12,
                0.35
              )}
              fill={isMale ? skin.back : outfit.bottomBack}
            />
            <path d={shoeB.body} fill="#1C201A" />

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
            {isMale && (
              <path
                d={buildSculptedSegment(
                  pose.shoulder,
                  sleeveMidB,
                  upperArmStart * 1.02,
                  upperArmEnd * 1.06,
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
                forearmStart * 0.85,
                0.32
              )}
              fill={skin.back}
            />
            <circle cx={pose.handB.x} cy={pose.handB.y} r={isMale ? 4.0 : 3.4} fill={skin.back} />
          </g>

          {/* LAYER 2: SCULPTED HUMAN TORSO, NECK & RELATABLE HEAD */}
          <g>
            <path
              d={buildSculptedSegment(
                pose.shoulder,
                pose.head,
                isMale ? 5.8 : 4.5,
                isMale ? 5.0 : 4.0,
                isMale ? 5.4 : 4.2,
                isMale ? 5.4 : 4.2,
                0.5
              )}
              fill={`url(#${skinGradId})`}
            />

            <path d={torso.fullBody} fill={`url(#${skinGradId})`} />
            <path
              d={torso.topGarment}
              fill={`url(#${topGradId})`}
              stroke={outfit.topLight}
              strokeOpacity="0.45"
              strokeWidth="0.85"
            />
            <path
              d={torso.bottomGarment}
              fill={outfit.bottomMain}
              stroke="#465041"
              strokeOpacity="0.4"
              strokeWidth="0.8"
            />

            {/* Female Ponytail with Dynamic Motion */}
            {!isMale && (
              <path
                d={`M ${backHeadX.toFixed(1)} ${backHeadY.toFixed(1)} Q ${(
                  backHeadX -
                  pose.facing * 12
                ).toFixed(1)} ${(backHeadY + 4 + ponySway).toFixed(1)} ${(
                  backHeadX -
                  pose.facing * 16.5
                ).toFixed(1)} ${(backHeadY + 14 + ponySway).toFixed(1)} Q ${(
                  backHeadX -
                  pose.facing * 7.5
                ).toFixed(1)} ${(backHeadY + 11 + ponySway * 0.6).toFixed(1)} ${backHeadX.toFixed(1)} ${(backHeadY + 3.2).toFixed(1)} Z`}
                fill={`url(#${hairGradId})`}
              />
            )}

            {/* Sculpted Head with Jawline & Facial Profile */}
            <ellipse
              cx={pose.head.x}
              cy={pose.head.y}
              rx={isMale ? 10.2 : 9.3}
              ry={isMale ? 10.8 : 10.0}
              fill={`url(#${skinGradId})`}
              stroke={skin.shadow}
              strokeWidth="0.85"
            />
            {/* Nose + Chin Profile */}
            <path
              d={`M ${(pose.head.x + pose.facing * (isMale ? 8.8 : 8.0)).toFixed(1)} ${(pose.head.y - 1.5).toFixed(1)} L ${(pose.head.x + pose.facing * (isMale ? 11.4 : 10.3)).toFixed(1)} ${(pose.head.y + 1.2).toFixed(1)} L ${(pose.head.x + pose.facing * (isMale ? 8.8 : 8.0)).toFixed(1)} ${(pose.head.y + 2.8).toFixed(1)}`}
              fill={skin.mid}
            />
            {/* Subtle Eye & Brow */}
            <circle
              cx={pose.head.x + pose.facing * (isMale ? 5.6 : 5.1)}
              cy={pose.head.y - 1.4}
              r="1.15"
              fill="#1E1A17"
            />
            <line
              x1={pose.head.x + pose.facing * (isMale ? 4.0 : 3.7)}
              y1={pose.head.y - 3.6}
              x2={pose.head.x + pose.facing * (isMale ? 7.0 : 6.4)}
              y2={pose.head.y - 3.3}
              stroke={hair.main}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            {/* Subtle Ear */}
            <ellipse
              cx={pose.head.x - pose.facing * 1.4}
              cy={pose.head.y + 0.8}
              rx="1.8"
              ry="2.6"
              fill={skin.shadow}
            />

            {/* Styled Hair Crown */}
            <path
              d={
                isMale
                  ? `M ${(pose.head.x - pose.facing * 9.8).toFixed(1)} ${(pose.head.y + 1.4).toFixed(1)} A 10.4 10.6 0 0 ${pose.facing === 1 ? 1 : 0} ${(pose.head.x + pose.facing * 8.2).toFixed(1)} ${(pose.head.y - 6.6).toFixed(1)} Q ${(pose.head.x - pose.facing * 1.5).toFixed(1)} ${(pose.head.y - 4.2).toFixed(1)} ${(pose.head.x - pose.facing * 9.8).toFixed(1)} ${(pose.head.y + 1.4).toFixed(1)} Z`
                  : `M ${(pose.head.x - pose.facing * 9.5).toFixed(1)} ${(pose.head.y + 2.8).toFixed(1)} A 9.8 10.2 0 0 ${pose.facing === 1 ? 1 : 0} ${(pose.head.x + pose.facing * 7.8).toFixed(1)} ${(pose.head.y - 5.4).toFixed(1)} Q ${(pose.head.x - pose.facing * 1.6).toFixed(1)} ${(pose.head.y - 3.0).toFixed(1)} ${(pose.head.x - pose.facing * 9.5).toFixed(1)} ${(pose.head.y + 2.8).toFixed(1)} Z`
              }
              fill={`url(#${hairGradId})`}
            />
            {!isMale && (
              <circle
                cx={backHeadX}
                cy={backHeadY + 1.6}
                r="2.2"
                fill="#EA580C"
              />
            )}
          </g>

          {/* LAYER 3: NEAR (FRONT) LIMBS & TRAINER */}
          <g>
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
              fill={isMale ? `url(#${skinGradId})` : outfit.bottomMain}
              stroke={isMale ? skin.shadow : '#3B4437'}
              strokeOpacity="0.45"
              strokeWidth="0.75"
            />
            {isMale && (
              <path
                d={buildSculptedSegment(
                  pose.hip,
                  shortsMidF,
                  thighRStart * 1.06,
                  thighREnd * 1.24,
                  thighRStart * 1.12,
                  thighRStart * 0.94,
                  0.46
                )}
                fill={outfit.bottomMain}
                stroke="#454F40"
                strokeOpacity="0.55"
                strokeWidth="0.8"
              />
            )}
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
              fill={isMale ? `url(#${skinGradId})` : outfit.bottomMain}
              stroke={isMale ? skin.shadow : '#3B4437'}
              strokeOpacity="0.4"
              strokeWidth="0.75"
            />
            <path
              d={shoeF.body}
              fill="#272C24"
              stroke="#4C5845"
              strokeWidth="0.8"
            />
            <path
              d={shoeF.sole}
              stroke="#D5DAD0"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <circle
              cx={pose.ankleF.x}
              cy={pose.ankleF.y + 1.4}
              r="2.1"
              fill="#EA580C"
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
              stroke={skin.shadow}
              strokeOpacity="0.45"
              strokeWidth="0.75"
            />
            {isMale && (
              <path
                d={buildSculptedSegment(
                  pose.shoulder,
                  sleeveMidF,
                  upperArmStart * 1.12,
                  upperArmEnd * 1.16,
                  upperArmStart * 1.16,
                  upperArmStart * 1.0,
                  0.48
                )}
                fill={`url(#${topGradId})`}
                stroke={outfit.topLight}
                strokeOpacity="0.45"
                strokeWidth="0.8"
              />
            )}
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
              stroke={skin.shadow}
              strokeOpacity="0.45"
              strokeWidth="0.75"
            />
            <ellipse
              cx={pose.handF.x}
              cy={pose.handF.y}
              rx={isMale ? 4.6 : 3.9}
              ry={isMale ? 3.5 : 3.0}
              fill={skin.mid}
              stroke={skin.shadow}
              strokeWidth="0.7"
            />
          </g>

          {/* DYNAMIC TACTICAL KETTLEBELL PROP (Anchored to Athlete Hands) */}
          {spec.prop === 'kettlebell' && (() => {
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
                {/* Kettlebell Handle Loop */}
                <path
                  d={`M ${(pose.handF.x - 5.5).toFixed(1)} ${(pose.handF.y - 1).toFixed(1)} Q ${pose.handF.x.toFixed(1)} ${(pose.handF.y - 6.5).toFixed(1)} ${(pose.handF.x + 5.5).toFixed(1)} ${(pose.handF.y - 1).toFixed(1)} L ${(bellX + 4.5).toFixed(1)} ${(bellY - 3).toFixed(1)} L ${(bellX - 4.5).toFixed(1)} ${(bellY - 3).toFixed(1)} Z`}
                  fill="none"
                  stroke="#3A4038"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                {/* Matte Cast-Iron Bell */}
                <circle
                  cx={bellX}
                  cy={bellY}
                  r="9.8"
                  fill="#1D211C"
                  stroke="#525B4E"
                  strokeWidth="1.2"
                />
                {/* Tactical Orange Weight Ring */}
                <path
                  d={`M ${(bellX - 7.5).toFixed(1)} ${(bellY - 2).toFixed(1)} Q ${bellX.toFixed(1)} ${(bellY + 1.5).toFixed(1)} ${(bellX + 7.5).toFixed(1)} ${(bellY - 2).toFixed(1)}`}
                  fill="none"
                  stroke="#EA580C"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                {/* Metallic Specular Highlight */}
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

          {/* LAYER 4: ACTIVE MUSCLE ACTIVATION GLOW */}
          <g style={{ opacity: pulseOpacity }} pointerEvents="none">
            {hasZone('chest') && (
              <circle cx={torso.chestPt.x} cy={torso.chestPt.y} r="17" fill={`url(#${glowId})`} />
            )}
            {hasZone('back') && (
              <circle cx={torso.backPt.x} cy={torso.backPt.y} r="18" fill={`url(#${glowId})`} />
            )}
            {hasZone('core') && (
              <circle cx={torso.corePt.x} cy={torso.corePt.y} r="18" fill={`url(#${glowId})`} />
            )}
            {hasZone('hips') && (
              <circle cx={pose.hip.x} cy={pose.hip.y} r="19" fill={`url(#${glowId})`} />
            )}
            {hasZone('legs') && (
              <circle
                cx={lerp(pose.hip.x, pose.kneeF.x, 0.45)}
                cy={lerp(pose.hip.y, pose.kneeF.y, 0.45)}
                r="19"
                fill={`url(#${glowId})`}
              />
            )}
            {hasZone('arms') && (
              <circle
                cx={lerp(pose.shoulder.x, pose.elbowF.x, 0.55)}
                cy={lerp(pose.shoulder.y, pose.elbowF.y, 0.55)}
                r="14"
                fill={`url(#${glowId})`}
              />
            )}
          </g>
        </svg>

        {/* Live Phase Caption Bar */}
        <div className="absolute inset-x-0 bottom-0 px-3.5 py-1.5 bg-gradient-to-t from-black/80 via-black/45 to-transparent flex items-center justify-between gap-3">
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

      {/* Controls Bar (Used in Full-Screen View & Figure Customizer) */}
      {showControls && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0 px-4 sm:px-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInternalPaused((p) => !p)}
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
              onClick={() => setProgress(0)}
              aria-label={lang === 'nl' ? 'Herstart' : 'Restart'}
              className="h-9 w-9 rounded-lg bg-[#E4E7DF] dark:bg-[#1C2119] hover:bg-[#D7DBD1] dark:hover:bg-[#272D22] border border-black/10 dark:border-white/10 flex items-center justify-center text-[#3A4036] dark:text-[#C2C7BC] cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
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
