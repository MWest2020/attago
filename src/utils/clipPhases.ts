import type { ExerciseAnimationId } from '../types/calisthenics';

export type ClipMuscleZone = 'chest' | 'core' | 'back' | 'hips' | 'legs' | 'arms';
type Label = { nl: string; en: string };

export interface ClipInfo {
  /** Target muscles (index 0 = primary) */
  activeZones: ClipMuscleZone[];
  /** Captions across one repetition */
  phases: { start: Label; drive: Label; peak: Label; return: Label };
}

/** Muscles and captions shown on top of an exercise clip. */
export function getClipInfo(animationId: ExerciseAnimationId): ClipInfo {
  switch (animationId) {
    case 'hip_back_mobility':
      return {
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

    case 'pushup_incline':
    case 'pushup_floor':
      return {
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

    case 'kettlebell_swing':
      return {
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

    case 'split_squat':
    case 'squat_burpee':
    case 'kettlebell_goblet_squat':
    default:
      return {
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

/** The caption at a point of the clip (0 = start, 1 = end). */
export function getClipPhase(info: ClipInfo, progress: number): Label {
  const t = ((progress % 1) + 1) % 1;
  if (t < 0.08 || t >= 0.95) return info.phases.start;
  if (t < 0.45) return info.phases.drive;
  if (t < 0.57) return info.phases.peak;
  return info.phases.return;
}
