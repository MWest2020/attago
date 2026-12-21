import type {
  CustomExercise,
  Difficulty,
  EquipmentMode,
  ExerciseAnimationId,
  ExerciseItem,
  FocusTarget,
  Language,
  UserProfile,
} from '../types/calisthenics';

/**
 * COMBAT CALISTHENICS — GIT-CUSTOMIZABLE WORKOUT ENGINE CONFIG
 * ------------------------------------------------------------
 * Edit PROGRAM_RULES, WEEKLY_SPLIT_TEMPLATE, or EXERCISE_CATALOG below
 * to adjust training volume, muscle-group rules, multi-day splits,
 * partner contact info, or exercise progressions.
 */

export const PARTNER_CONTACT = {
  email: 'mark@westerweel.work',
  mailtoTrainers:
    'mailto:mark@westerweel.work?subject=Combat%20Calisthenics%20-%20Trainer%20%2F%20Instagram%20Profiel',
  mailtoGear:
    'mailto:mark@westerweel.work?subject=Combat%20Calisthenics%20-%20Approved%20Gear%20Partner',
} as const;

export const PROGRAM_RULES = {
  /** Standard rule: 3 distinct exercises per muscle / movement group */
  exercisesPerMuscleGroup: 3,
  /** 10 muscle/movement groups x 3 exercises = 30 catalog exercises */
  totalCatalogExercises: 30,
  /** Number of training days generated in each weekly cycle */
  daysInCycle: 5,
} as const;

export type MuscleGroupId =
  | 'hips_mobility'
  | 'chest_push'
  | 'upper_back_pull'
  | 'core_stability'
  | 'shoulders_arms'
  | 'quads_legs'
  | 'glutes_hamstrings'
  | 'conditioning'
  | 'kettlebell_hinge'
  | 'kettlebell_squat_press';

export const MUSCLE_GROUP_LABELS: Record<
  MuscleGroupId,
  { nl: string; en: string }
> = {
  hips_mobility: { nl: 'Heup- & Rugmobiliteit', en: 'Hip & Back Mobility' },
  chest_push: { nl: 'Borst & Duwkracht', en: 'Chest & Push' },
  upper_back_pull: { nl: 'Bovenrug & Trekkracht', en: 'Upper Back & Pull' },
  core_stability: { nl: 'Core & Stabiliteit', en: 'Core & Stability' },
  shoulders_arms: { nl: 'Schouders & Armen', en: 'Shoulders & Arms' },
  quads_legs: { nl: 'Benen & Quadriceps', en: 'Legs & Quads' },
  glutes_hamstrings: { nl: 'Bilspieren & Hamstrings', en: 'Glutes & Hamstrings' },
  conditioning: { nl: 'Conditie & Full Body', en: 'Conditioning & Full Body' },
  kettlebell_hinge: { nl: 'Kettlebell · Heup & Rug', en: 'Kettlebell · Hinge & Back' },
  kettlebell_squat_press: {
    nl: 'Kettlebell · Squat & Press',
    en: 'Kettlebell · Squat & Press',
  },
};

export interface CatalogExercise {
  id: string;
  muscleGroup: MuscleGroupId;
  equipment: EquipmentMode;
  minLevel: Difficulty;
  category: ExerciseItem['category'];
  animationId: ExerciseAnimationId;
  title: { nl: string; en: string };
  cue: { nl: string; en: string };
  muscles: { nl: string[]; en: string[] };
  /** Either rep-based or time-based */
  mode: 'reps' | 'seconds' | 'minutes';
  baseValue: number;
  baseSets: number;
}

/**
 * 30 EXERCISES — STRICTLY 3 EXERCISES PER MUSCLE GROUP (10 GROUPS x 3 = 30)
 * Easy to expand or rebalance directly in Git.
 */
export const EXERCISE_CATALOG: CatalogExercise[] = [
  // 1. HIPS & BACK MOBILITY (3)
  {
    id: 'mob-hip-back',
    muscleGroup: 'hips_mobility',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'mobility',
    animationId: 'hip_back_mobility',
    title: {
      nl: 'Heup- & rugmobiliteit (anti-zitten)',
      en: 'Hip & Back Mobility (Anti-Sitting)',
    },
    cue: {
      nl: 'Duw je achterste heup zacht naar voren, open je borst en strek beide armen rustig omhoog.',
      en: 'Drive back hip gently forward, lift your chest, and reach both arms smoothly overhead.',
    },
    muscles: {
      nl: ['Heupbuigers', 'Bovenrug', 'Onderrug'],
      en: ['Hip Flexors', 'Thoracic Spine', 'Lower Back'],
    },
    mode: 'minutes',
    baseValue: 5,
    baseSets: 1,
  },
  {
    id: 'mob-thoracic-open',
    muscleGroup: 'hips_mobility',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'mobility',
    animationId: 'hip_back_mobility',
    title: {
      nl: 'Borst- & schouderopener (lunge)',
      en: 'Chest & Shoulder Opener (Lunge)',
    },
    cue: {
      nl: 'Blijf lang in je wervelkolom en adem rustig uit terwijl je schouders naar achter opent.',
      en: 'Stay tall through the spine and exhale slowly as you open shoulders overhead.',
    },
    muscles: {
      nl: ['Bovenrug', 'Schouders', 'Heupbuigers'],
      en: ['Upper Back', 'Shoulders', 'Hip Flexors'],
    },
    mode: 'minutes',
    baseValue: 4,
    baseSets: 1,
  },
  {
    id: 'mob-spine-reset',
    muscleGroup: 'hips_mobility',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'mobility',
    animationId: 'back_ywt',
    title: {
      nl: 'Nek- & bovenrug reset (vloer)',
      en: 'Neck & Thoracic Reset (Floor)',
    },
    cue: {
      nl: 'Kin licht ingetrokken, til armen rustig van de mat en ontspan je nek tussen herhalingen.',
      en: 'Keep chin softly tucked, lift arms smoothly off the mat, and relax neck between reps.',
    },
    muscles: {
      nl: ['Nekstabilisatoren', 'Bovenrug', 'Schouderbladen'],
      en: ['Neck Stabilizers', 'Upper Back', 'Scapulae'],
    },
    mode: 'minutes',
    baseValue: 4,
    baseSets: 1,
  },

  // 2. CHEST & PUSH (3)
  {
    id: 'push-incline',
    muscleGroup: 'chest_push',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'push',
    animationId: 'pushup_incline',
    title: {
      nl: 'Push-ups (aangepast · verhoogd)',
      en: 'Push-ups (Modified · Incline)',
    },
    cue: {
      nl: 'Handen verhoogd op bankje of stevige rand. Ellebogen op 45° en één strakke lijn.',
      en: 'Hands elevated on a sturdy bench. Keep elbows at 45° and one straight body line.',
    },
    muscles: { nl: ['Borst', 'Triceps', 'Core'], en: ['Chest', 'Triceps', 'Core'] },
    mode: 'reps',
    baseValue: 10,
    baseSets: 3,
  },
  {
    id: 'push-tactical-floor',
    muscleGroup: 'chest_push',
    equipment: 'bodyweight',
    minLevel: 'operator',
    category: 'push',
    animationId: 'pushup_floor',
    title: {
      nl: 'Tactische Push-ups (vloer)',
      en: 'Tactical Push-ups (Floor)',
    },
    cue: {
      nl: 'Zak gecontroleerd in 2 seconden tot vlak boven de mat en druk krachtig uit.',
      en: 'Lower under control for 2 seconds just above the mat and press cleanly up.',
    },
    muscles: {
      nl: ['Borst', 'Schouders', 'Triceps'],
      en: ['Chest', 'Shoulders', 'Triceps'],
    },
    mode: 'reps',
    baseValue: 12,
    baseSets: 3,
  },
  {
    id: 'push-diamond-tempo',
    muscleGroup: 'chest_push',
    equipment: 'bodyweight',
    minLevel: 'veteran',
    category: 'push',
    animationId: 'pushup_floor',
    title: {
      nl: 'Smalle / Diamond Push-ups',
      en: 'Close-Grip / Diamond Push-ups',
    },
    cue: {
      nl: 'Plaats handen dichter bij elkaar onder borstbeen, houd core en bilspieren strak.',
      en: 'Bring hands closer beneath your sternum and keep core and glutes tightly braced.',
    },
    muscles: {
      nl: ['Binnenborst', 'Triceps', 'Core'],
      en: ['Inner Chest', 'Triceps', 'Core'],
    },
    mode: 'reps',
    baseValue: 10,
    baseSets: 4,
  },

  // 3. UPPER BACK & PULL (3)
  {
    id: 'pull-back-ywt',
    muscleGroup: 'upper_back_pull',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'pull_back',
    animationId: 'back_ywt',
    title: {
      nl: 'Rugversterking (Prone Y-W-T)',
      en: 'Back Strengthening (Prone Y-W-T)',
    },
    cue: {
      nl: 'Til borst licht op, trek ellebogen naar achteren en knijp schouderbladen 2 sec samen.',
      en: 'Lift chest slightly, pull elbows back, and squeeze shoulder blades together for 2s.',
    },
    muscles: {
      nl: ['Bovenrug', 'Schouderbladen', 'Onderrug'],
      en: ['Upper Back', 'Scapulae', 'Lower Back'],
    },
    mode: 'reps',
    baseValue: 8,
    baseSets: 3,
  },
  {
    id: 'pull-inverted-row',
    muscleGroup: 'upper_back_pull',
    equipment: 'bodyweight',
    minLevel: 'operator',
    category: 'pull_back',
    animationId: 'inverted_row',
    title: {
      nl: 'Inverted Rows / Trekkracht',
      en: 'Inverted Rows / Pull',
    },
    cue: {
      nl: 'Trek borst naar lage stang of ringen zonder je heupen te laten zakken.',
      en: 'Pull chest cleanly to a low bar or rings without dropping your hips.',
    },
    muscles: {
      nl: ['Bovenrug', 'Lats', 'Biceps'],
      en: ['Upper Back', 'Lats', 'Biceps'],
    },
    mode: 'reps',
    baseValue: 10,
    baseSets: 3,
  },
  {
    id: 'pull-scapula-hold',
    muscleGroup: 'upper_back_pull',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'pull_back',
    animationId: 'inverted_row',
    title: {
      nl: 'Isometrische Row Hold',
      en: 'Isometric Row Hold',
    },
    cue: {
      nl: 'Houd je schouderbladen actief naar achter en omlaag getrokken met rustige ademhaling.',
      en: 'Hold shoulder blades packed back and down while maintaining calm breathing.',
    },
    muscles: {
      nl: ['Middenrug', 'Lats', 'Grip'],
      en: ['Mid Back', 'Lats', 'Grip'],
    },
    mode: 'seconds',
    baseValue: 25,
    baseSets: 3,
  },

  // 4. CORE & STABILITY (3)
  {
    id: 'core-plank',
    muscleGroup: 'core_stability',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'core',
    animationId: 'plank_core',
    title: { nl: 'Plank & Core', en: 'Plank & Core' },
    cue: {
      nl: 'Ellebogen onder je schouders, bekken licht kantelen (geen holle rug) en rustig doorademen.',
      en: 'Stack elbows under shoulders, tuck pelvis slightly, and breathe steadily.',
    },
    muscles: {
      nl: ['Diepe Core', 'Bilspieren', 'Schouders'],
      en: ['Deep Core', 'Glutes', 'Shoulders'],
    },
    mode: 'seconds',
    baseValue: 30,
    baseSets: 3,
  },
  {
    id: 'core-hollow-hold',
    muscleGroup: 'core_stability',
    equipment: 'bodyweight',
    minLevel: 'operator',
    category: 'core',
    animationId: 'hollow_hold',
    title: { nl: 'Hollow Body Hold', en: 'Hollow Body Hold' },
    cue: {
      nl: 'Druk onderrug volledig plat in de mat met gestrekte armen en laag zwevende benen.',
      en: 'Press lower back flat into the mat with extended arms and low hovering legs.',
    },
    muscles: {
      nl: ['Diepe Core', 'Buikspieren', 'Heupbuigers'],
      en: ['Deep Core', 'Abs', 'Hip Flexors'],
    },
    mode: 'seconds',
    baseValue: 30,
    baseSets: 3,
  },
  {
    id: 'core-brace-march',
    muscleGroup: 'core_stability',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'core',
    animationId: 'plank_core',
    title: {
      nl: 'Anti-Rotatie Plank Brace',
      en: 'Anti-Rotation Plank Brace',
    },
    cue: {
      nl: 'Span buik en bilspieren aan alsof je een stoot opvangt zonder je heupen te draaien.',
      en: 'Brace abs and glutes rigidly against rotation while keeping hips completely level.',
    },
    muscles: {
      nl: ['Schuine Buikspieren', 'Diepe Core', 'Onderrug'],
      en: ['Obliques', 'Deep Core', 'Lower Back'],
    },
    mode: 'seconds',
    baseValue: 35,
    baseSets: 3,
  },

  // 5. SHOULDERS & ARMS (3)
  {
    id: 'shld-incline-press',
    muscleGroup: 'shoulders_arms',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'push',
    animationId: 'pushup_incline',
    title: {
      nl: 'Verhoogde Schouder Press',
      en: 'Elevated Shoulder Press',
    },
    cue: {
      nl: 'Breng schouders licht voorbij je polsen bij het zakken en druk stabiel terug.',
      en: 'Shift shoulders slightly forward over wrists on descent and press steadily back.',
    },
    muscles: {
      nl: ['Schouders', 'Triceps', 'Bovenborst'],
      en: ['Shoulders', 'Triceps', 'Upper Chest'],
    },
    mode: 'reps',
    baseValue: 10,
    baseSets: 3,
  },
  {
    id: 'shld-plank-taps',
    muscleGroup: 'shoulders_arms',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'core',
    animationId: 'plank_core',
    title: {
      nl: 'Schouder-Stabilisatie in Plank',
      en: 'Plank Shoulder Stability',
    },
    cue: {
      nl: 'Duw actief weg uit je schouders en houd je romp stil terwijl je spanning vasthoudt.',
      en: 'Push actively through the floor and keep torso quiet under shoulder tension.',
    },
    muscles: {
      nl: ['Schouders', 'Serratus', 'Core'],
      en: ['Shoulders', 'Serratus', 'Core'],
    },
    mode: 'seconds',
    baseValue: 30,
    baseSets: 3,
  },
  {
    id: 'shld-tempo-triceps',
    muscleGroup: 'shoulders_arms',
    equipment: 'bodyweight',
    minLevel: 'operator',
    category: 'push',
    animationId: 'pushup_floor',
    title: {
      nl: 'Triceps Tempo Push-up',
      en: 'Triceps Tempo Push-up',
    },
    cue: {
      nl: 'Houd ellebogen dicht langs je ribben en strek bovenaan volledig uit.',
      en: 'Keep elbows tucked close to ribs and lock out cleanly at the top.',
    },
    muscles: {
      nl: ['Triceps', 'Voorste Schouder', 'Core'],
      en: ['Triceps', 'Front Delts', 'Core'],
    },
    mode: 'reps',
    baseValue: 10,
    baseSets: 3,
  },

  // 6. QUADS & LEGS (3)
  {
    id: 'leg-split-squat',
    muscleGroup: 'quads_legs',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'conditioning',
    animationId: 'split_squat',
    title: {
      nl: 'Split Squats & Bil-activatie',
      en: 'Split Squats & Glute Activation',
    },
    cue: {
      nl: 'Zak recht omlaag tot achterste knie net boven de mat zweeft en duw op via voorste hak.',
      en: 'Drop vertically until back knee hovers above mat and drive through front heel.',
    },
    muscles: {
      nl: ['Quadriceps', 'Bilspieren', 'Heupstabiliteit'],
      en: ['Quads', 'Glutes', 'Hip Stability'],
    },
    mode: 'reps',
    baseValue: 10,
    baseSets: 3,
  },
  {
    id: 'leg-tempo-lunge',
    muscleGroup: 'quads_legs',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'conditioning',
    animationId: 'split_squat',
    title: {
      nl: 'Tempo Reverse Lunge',
      en: 'Tempo Reverse Lunge',
    },
    cue: {
      nl: 'Stap gecontroleerd terug, houd knie in lijn met tenen en kom krachtig rechtop.',
      en: 'Step back under control, track knee over toes, and stand tall powerfully.',
    },
    muscles: {
      nl: ['Quadriceps', 'Bilspieren', 'Balans'],
      en: ['Quads', 'Glutes', 'Balance'],
    },
    mode: 'reps',
    baseValue: 12,
    baseSets: 3,
  },
  {
    id: 'leg-pause-squat',
    muscleGroup: 'quads_legs',
    equipment: 'bodyweight',
    minLevel: 'operator',
    category: 'conditioning',
    animationId: 'split_squat',
    title: {
      nl: 'Split Squat met 2s Pauze',
      en: '2-Second Pause Split Squat',
    },
    cue: {
      nl: 'Houd onderin 2 seconden volledige spanning vast zonder op je knie te rusten.',
      en: 'Pause 2 full seconds at the bottom under tension without resting the knee.',
    },
    muscles: {
      nl: ['Quadriceps', 'Bilspieren', 'Core'],
      en: ['Quads', 'Glutes', 'Core'],
    },
    mode: 'reps',
    baseValue: 8,
    baseSets: 3,
  },

  // 7. GLUTES & HAMSTRINGS (3)
  {
    id: 'post-hip-drive',
    muscleGroup: 'glutes_hamstrings',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'pull_back',
    animationId: 'hip_back_mobility',
    title: {
      nl: 'Staande Heup- & Bilactivatie',
      en: 'Standing Hip & Glute Drive',
    },
    cue: {
      nl: 'Knijp je bilspieren stevig aan bij volledige heupstrekking zonder holle onderrug.',
      en: 'Squeeze glutes firmly at full hip extension without arching the lower back.',
    },
    muscles: {
      nl: ['Bilspieren', 'Hamstrings', 'Heupen'],
      en: ['Glutes', 'Hamstrings', 'Hips'],
    },
    mode: 'reps',
    baseValue: 12,
    baseSets: 3,
  },
  {
    id: 'post-back-ext',
    muscleGroup: 'glutes_hamstrings',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'pull_back',
    animationId: 'back_ywt',
    title: {
      nl: 'Superman / Achterketen Lift',
      en: 'Superman / Posterior Chain Lift',
    },
    cue: {
      nl: 'Span bilspieren eerst aan, til borst licht op en houd 2 seconden gecontroleerd vast.',
      en: 'Engage glutes first, lift chest smoothly, and hold 2 seconds with control.',
    },
    muscles: {
      nl: ['Onderrug', 'Bilspieren', 'Hamstrings'],
      en: ['Lower Back', 'Glutes', 'Hamstrings'],
    },
    mode: 'reps',
    baseValue: 10,
    baseSets: 3,
  },
  {
    id: 'post-hollow-glute',
    muscleGroup: 'glutes_hamstrings',
    equipment: 'bodyweight',
    minLevel: 'operator',
    category: 'core',
    animationId: 'hollow_hold',
    title: {
      nl: 'Achterketen & Bekken Controle',
      en: 'Posterior Pelvic Control Hold',
    },
    cue: {
      nl: 'Kantel bekken bewust en houd spanning door zowel buik als bilspieren.',
      en: 'Maintain active pelvic tilt with coordinated tension through abs and glutes.',
    },
    muscles: {
      nl: ['Bilspieren', 'Diepe Core', 'Hamstrings'],
      en: ['Glutes', 'Deep Core', 'Hamstrings'],
    },
    mode: 'seconds',
    baseValue: 30,
    baseSets: 3,
  },

  // 8. CONDITIONING & FULL BODY (3)
  {
    id: 'cond-squat-burpee',
    muscleGroup: 'conditioning',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'conditioning',
    animationId: 'squat_burpee',
    title: { nl: 'Tactische Squat-Burpee', en: 'Tactical Squat-Burpee' },
    cue: {
      nl: 'Squat omlaag, stap naar strakke plank, trek voeten terug en strek krachtig op.',
      en: 'Squat down, step to crisp plank, pull feet under hips, and extend tall.',
    },
    muscles: {
      nl: ['Benen', 'Core', 'Conditie'],
      en: ['Legs', 'Core', 'Conditioning'],
    },
    mode: 'seconds',
    baseValue: 35,
    baseSets: 3,
  },
  {
    id: 'cond-tempo-sprawl',
    muscleGroup: 'conditioning',
    equipment: 'bodyweight',
    minLevel: 'operator',
    category: 'conditioning',
    animationId: 'squat_burpee',
    title: {
      nl: 'Combat Sprawl Interval',
      en: 'Combat Sprawl Interval',
    },
    cue: {
      nl: 'Houd een strak ritme aan: snel naar plank, geen doorhangende onderrug, direct omhoog.',
      en: 'Keep a crisp cadence: snap to rigid plank without sagging hips, then stand fast.',
    },
    muscles: {
      nl: ['Full Body', 'Core', 'Conditie'],
      en: ['Full Body', 'Core', 'Conditioning'],
    },
    mode: 'seconds',
    baseValue: 40,
    baseSets: 4,
  },
  {
    id: 'cond-split-drive',
    muscleGroup: 'conditioning',
    equipment: 'bodyweight',
    minLevel: 'rookie',
    category: 'conditioning',
    animationId: 'split_squat',
    title: {
      nl: 'Tempo Split-Squat Interval',
      en: 'Tempo Split-Squat Interval',
    },
    cue: {
      nl: 'Wissel halverwege van been en houd je ademhaling ritmisch en gecontroleerd.',
      en: 'Switch legs halfway and keep breathing rhythmic and controlled.',
    },
    muscles: {
      nl: ['Benen', 'Longen', 'Core'],
      en: ['Legs', 'Cardio', 'Core'],
    },
    mode: 'seconds',
    baseValue: 40,
    baseSets: 3,
  },

  // 9. KETTLEBELL HINGE & BACK (3)
  {
    id: 'kb-swing',
    muscleGroup: 'kettlebell_hinge',
    equipment: 'kettlebell',
    minLevel: 'rookie',
    category: 'pull_back',
    animationId: 'kettlebell_swing',
    title: {
      nl: 'Kettlebell Swing (Heupkracht)',
      en: 'Kettlebell Swing (Hip Hinge)',
    },
    cue: {
      nl: 'Scharnier vanuit de heupen met rechte rug en zwaai krachtig tot borsthoogte.',
      en: 'Hinge cleanly from the hips with a neutral spine and snap powerfully to chest height.',
    },
    muscles: {
      nl: ['Bilspieren', 'Hamstrings', 'Onderrug'],
      en: ['Glutes', 'Hamstrings', 'Lower Back'],
    },
    mode: 'reps',
    baseValue: 12,
    baseSets: 3,
  },
  {
    id: 'kb-deadlift',
    muscleGroup: 'kettlebell_hinge',
    equipment: 'kettlebell',
    minLevel: 'rookie',
    category: 'pull_back',
    animationId: 'kettlebell_swing',
    title: {
      nl: 'Kettlebell Hinge Deadlift',
      en: 'Kettlebell Hinge Deadlift',
    },
    cue: {
      nl: 'Duw heupen recht naar achter met strakke bovenrug en kom rechtop via je hakken.',
      en: 'Push hips straight back with lats engaged and stand tall driving through your heels.',
    },
    muscles: {
      nl: ['Hamstrings', 'Bilspieren', 'Bovenrug'],
      en: ['Hamstrings', 'Glutes', 'Upper Back'],
    },
    mode: 'reps',
    baseValue: 10,
    baseSets: 3,
  },
  {
    id: 'kb-power-swing',
    muscleGroup: 'kettlebell_hinge',
    equipment: 'kettlebell',
    minLevel: 'operator',
    category: 'conditioning',
    animationId: 'kettlebell_swing',
    title: {
      nl: 'Kettlebell Power Swings',
      en: 'Kettlebell Power Swings',
    },
    cue: {
      nl: 'Korte krachtige uitademing bovenaan elke swing, armen blijven ontspannen als touwen.',
      en: 'Sharp exhale at the top of each swing while arms act purely as relaxed straps.',
    },
    muscles: {
      nl: ['Heupen', 'Rug', 'Conditie'],
      en: ['Hips', 'Back', 'Conditioning'],
    },
    mode: 'reps',
    baseValue: 15,
    baseSets: 4,
  },

  // 10. KETTLEBELL SQUAT & PRESS (3)
  {
    id: 'kb-goblet-squat',
    muscleGroup: 'kettlebell_squat_press',
    equipment: 'kettlebell',
    minLevel: 'rookie',
    category: 'conditioning',
    animationId: 'kettlebell_goblet_squat',
    title: {
      nl: 'Kettlebell Goblet Squat',
      en: 'Kettlebell Goblet Squat',
    },
    cue: {
      nl: 'Houd de kettlebell stevig voor de borst, ellebogen laag, zak gecontroleerd diep.',
      en: 'Hold the kettlebell tight to your chest, elbows tucked, and descend with control.',
    },
    muscles: {
      nl: ['Quadriceps', 'Bilspieren', 'Core'],
      en: ['Quads', 'Glutes', 'Core'],
    },
    mode: 'reps',
    baseValue: 10,
    baseSets: 3,
  },
  {
    id: 'kb-pause-goblet',
    muscleGroup: 'kettlebell_squat_press',
    equipment: 'kettlebell',
    minLevel: 'operator',
    category: 'conditioning',
    animationId: 'kettlebell_goblet_squat',
    title: {
      nl: 'Kettlebell Pauze Goblet Squat',
      en: 'Kettlebell Pause Goblet Squat',
    },
    cue: {
      nl: 'Blijf 2 seconden stabiel onderin met rechte rug voordat je krachtig omhoog duwt.',
      en: 'Hold 2 steady seconds in the bottom with an upright chest before driving up.',
    },
    muscles: {
      nl: ['Quadriceps', 'Core', 'Heupmobiliteit'],
      en: ['Quads', 'Core', 'Hip Mobility'],
    },
    mode: 'reps',
    baseValue: 8,
    baseSets: 3,
  },
  {
    id: 'kb-rack-core-squat',
    muscleGroup: 'kettlebell_squat_press',
    equipment: 'kettlebell',
    minLevel: 'veteran',
    category: 'core',
    animationId: 'kettlebell_goblet_squat',
    title: {
      nl: 'Kettlebell Front-Rack Squat',
      en: 'Kettlebell Front-Rack Squat',
    },
    cue: {
      nl: 'Houd ribben laag en polsen recht terwijl je diep zakt met constante rompspanning.',
      en: 'Keep ribs stacked and wrists neutral as you squat deep with constant trunk brace.',
    },
    muscles: {
      nl: ['Benen', 'Diepe Core', 'Schouders'],
      en: ['Legs', 'Deep Core', 'Shoulders'],
    },
    mode: 'reps',
    baseValue: 10,
    baseSets: 4,
  },
];

export interface DayPlanSpec {
  dayNumber: number;
  shortLabel: { nl: string; en: string };
  title: { nl: string; en: string };
  subtitle: string;
  exercises: ExerciseItem[];
}

interface DayTemplate {
  dayNumber: number;
  shortLabel: { nl: string; en: string };
  title: { nl: string; en: string };
  bodyweightGroups: [MuscleGroupId, MuscleGroupId, MuscleGroupId, MuscleGroupId];
  kettlebellGroups: [MuscleGroupId, MuscleGroupId, MuscleGroupId, MuscleGroupId];
  variantIndex: 0 | 1 | 2;
}

/**
 * 5-DAY WEEKLY SPLIT TEMPLATE
 * Each day combines 4 complementary muscle groups; the duration and focus the user chose
 * decide how many exercises come out of them (autoPicks),
 * cycling through the 3 exercises per muscle group so users never stagnate.
 */
export const WEEKLY_SPLIT_TEMPLATE: DayTemplate[] = [
  {
    dayNumber: 1,
    shortLabel: { nl: 'Dag 1', en: 'Day 1' },
    title: {
      nl: 'Basis Calisthenics (+ Mobiliteit)',
      en: 'Foundational Calisthenics (+ Mobility)',
    },
    bodyweightGroups: [
      'hips_mobility',
      'chest_push',
      'core_stability',
      'upper_back_pull',
    ],
    kettlebellGroups: [
      'hips_mobility',
      'kettlebell_hinge',
      'kettlebell_squat_press',
      'chest_push',
    ],
    variantIndex: 0,
  },
  {
    dayNumber: 2,
    shortLabel: { nl: 'Dag 2', en: 'Day 2' },
    title: {
      nl: 'Benen, Heupen & Achterketen',
      en: 'Legs, Hips & Posterior Chain',
    },
    bodyweightGroups: [
      'hips_mobility',
      'quads_legs',
      'glutes_hamstrings',
      'core_stability',
    ],
    kettlebellGroups: [
      'hips_mobility',
      'kettlebell_squat_press',
      'kettlebell_hinge',
      'core_stability',
    ],
    variantIndex: 1,
  },
  {
    dayNumber: 3,
    shortLabel: { nl: 'Dag 3', en: 'Day 3' },
    title: {
      nl: 'Houding, Rug & Actief Herstel',
      en: 'Posture, Back & Active Recovery',
    },
    bodyweightGroups: [
      'hips_mobility',
      'upper_back_pull',
      'shoulders_arms',
      'core_stability',
    ],
    kettlebellGroups: [
      'hips_mobility',
      'upper_back_pull',
      'kettlebell_hinge',
      'core_stability',
    ],
    variantIndex: 2,
  },
  {
    dayNumber: 4,
    shortLabel: { nl: 'Dag 4', en: 'Day 4' },
    title: {
      nl: 'Bovenlichaam Duw & Trek',
      en: 'Upper Body Push & Pull',
    },
    bodyweightGroups: [
      'hips_mobility',
      'chest_push',
      'upper_back_pull',
      'shoulders_arms',
    ],
    kettlebellGroups: [
      'hips_mobility',
      'chest_push',
      'kettlebell_hinge',
      'shoulders_arms',
    ],
    variantIndex: 1,
  },
  {
    dayNumber: 5,
    shortLabel: { nl: 'Dag 5', en: 'Day 5' },
    title: {
      nl: 'Full Body Conditie & Core',
      en: 'Full Body Conditioning & Core',
    },
    bodyweightGroups: [
      'hips_mobility',
      'conditioning',
      'quads_legs',
      'core_stability',
    ],
    kettlebellGroups: [
      'hips_mobility',
      'kettlebell_hinge',
      'kettlebell_squat_press',
      'conditioning',
    ],
    variantIndex: 2,
  },
];

function pickExerciseForGroup(
  group: MuscleGroupId,
  difficulty: Difficulty,
  preferredIndex: 0 | 1 | 2
): CatalogExercise {
  const candidates = EXERCISE_CATALOG.filter((ex) => ex.muscleGroup === group);
  if (difficulty === 'rookie') {
    const rookiePool = candidates.filter((ex) => ex.minLevel === 'rookie');
    if (rookiePool.length > 0) {
      return rookiePool[preferredIndex % rookiePool.length];
    }
  }
  if (difficulty === 'veteran') {
    if (group === 'hips_mobility' && preferredIndex === 0) {
      return candidates[1] ?? candidates[0];
    }
    return candidates[Math.min(candidates.length - 1, preferredIndex === 0 ? 2 : preferredIndex)];
  }
  return candidates[preferredIndex % candidates.length];
}

/** Limits for the user's own list: amount per mode, and sets */
export const CUSTOM_LIMITS = {
  sets: { min: 1, max: 8, step: 1 },
  reps: { min: 1, max: 50, step: 1 },
  seconds: { min: 10, max: 180, step: 5 },
  minutes: { min: 1, max: 20, step: 1 },
  maxExercises: 10,
} as const;

export function getCatalogExercise(id: string): CatalogExercise | undefined {
  return EXERCISE_CATALOG.find((ex) => ex.id === id);
}

/** Sets and amount that fit the user's level and intensity */
export function defaultDose(
  ex: CatalogExercise,
  profile: UserProfile
): CustomExercise {
  const setsOffset =
    profile.difficulty === 'rookie' ? 0 : profile.difficulty === 'operator' ? 1 : 2;
  const repScale =
    (profile.difficulty === 'rookie' ? 1 : profile.difficulty === 'operator' ? 1.25 : 1.5) *
    (0.85 + profile.intensity * 0.03);

  if (ex.mode === 'minutes') {
    return {
      exerciseId: ex.id,
      sets: 1,
      amount: Math.max(3, ex.baseValue + (profile.sitsAlot ? 1 : 0) - 1),
    };
  }
  return {
    exerciseId: ex.id,
    sets: Math.min(5, ex.baseSets + setsOffset),
    amount:
      ex.mode === 'seconds'
        ? Math.max(25, Math.round((ex.baseValue + profile.intensity * 2) / 5) * 5)
        : Math.max(6, Math.round(ex.baseValue * repScale)),
  };
}

/** Muscle groups that get priority per focus; kettlebell groups only count in kettlebell mode */
const FOCUS_GROUPS: Record<FocusTarget, MuscleGroupId[]> = {
  posture_back: ['upper_back_pull', 'shoulders_arms'],
  mobility: ['hips_mobility'],
  core_strength: ['core_stability', 'chest_push', 'kettlebell_squat_press'],
  conditioning: ['conditioning', 'quads_legs', 'kettlebell_hinge'],
};

/** Time to walk over and get ready for the next exercise */
const TRANSITION_SECONDS = 30;

function restSeconds(profile: UserProfile): number {
  return profile.intensity >= 8 ? 35 : profile.intensity >= 5 ? 45 : 55;
}

/** Working time of one set */
function setSeconds(ex: CatalogExercise, amount: number): number {
  if (ex.mode === 'minutes') return amount * 60;
  return ex.mode === 'seconds' ? amount : Math.max(35, amount * 3);
}

/** Estimated time of a list, with rest between sets and the change between exercises */
export function estimateSeconds(picks: CustomExercise[], profile: UserProfile): number {
  const rest = restSeconds(profile);
  return picks.reduce((total, { exerciseId, sets, amount }, index) => {
    const ex = getCatalogExercise(exerciseId);
    if (!ex) return total;
    return (
      total +
      sets * setSeconds(ex, amount) +
      (sets - 1) * rest +
      (index > 0 ? TRANSITION_SECONDS : 0)
    );
  }, 0);
}

/**
 * The automatic plan of one day. It starts with the warm-up of the day, then takes turns between
 * the groups of the chosen focus and the groups of the day, until the chosen duration is full.
 * An exercise that does not fit with all its sets gets fewer sets, down to 2.
 */
function autoPicks(tpl: DayTemplate, profile: UserProfile): CustomExercise[] {
  const withKettlebell = profile.equipment === 'kettlebell';
  const [warmUp, ...dayGroups] = withKettlebell
    ? tpl.kettlebellGroups
    : tpl.bodyweightGroups;
  const available = (Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroupId[]).filter(
    (group) => withKettlebell || !group.startsWith('kettlebell')
  );
  // the first group of every focus comes before the second group of any
  const focusGroups = [0, 1, 2]
    .flatMap((i) => profile.targets.map((target) => FOCUS_GROUPS[target][i]))
    .filter((group) => available.includes(group));

  const turns: MuscleGroupId[] = [];
  for (let i = 0; i < Math.max(focusGroups.length, dayGroups.length); i++) {
    if (focusGroups[i]) turns.push(focusGroups[i]);
    if (dayGroups[i]) turns.push(dayGroups[i]);
  }
  const groups = [...new Set(turns)];
  // only used when the focus and the day leave time over
  const otherGroups = available.filter((group) => !groups.includes(group));

  const budget = profile.duration * 60;
  const pick = (group: MuscleGroupId, round: number) =>
    pickExerciseForGroup(
      group,
      profile.difficulty,
      ((tpl.variantIndex + round) % 3) as 0 | 1 | 2
    );

  const picks = [defaultDose(pick(warmUp, 0), profile)];
  const addFrom = (from: MuscleGroupId[], round: number) => {
    for (const group of from) {
      if (picks.length >= CUSTOM_LIMITS.maxExercises) return;
      const candidate = pick(group, group === warmUp ? round + 1 : round);
      if (picks.some((p) => p.exerciseId === candidate.id)) continue;
      const dose = defaultDose(candidate, profile);
      for (let sets = dose.sets; sets >= Math.min(2, dose.sets); sets--) {
        const next = [...picks, { ...dose, sets }];
        if (estimateSeconds(next, profile) <= budget) {
          picks.push({ ...dose, sets });
          break;
        }
      }
    }
  };
  // each round takes another variant of the same groups
  const rounds = [0, 1, 2];
  rounds.forEach((round) => addFrom(groups, round));
  rounds.forEach((round) => addFrom(otherGroups, round));

  // extra mobility work goes to the end, as a cool-down
  const isExtraMobility = ({ exerciseId }: CustomExercise, index: number) =>
    index > 0 && getCatalogExercise(exerciseId)?.muscleGroup === 'hips_mobility';
  return [
    ...picks.filter((p, i) => !isExtraMobility(p, i)),
    ...picks.filter(isExtraMobility),
  ];
}

/** The list behind today's workout: the user's own one, or else the automatic plan */
export function getDailyPicks(profile: UserProfile): CustomExercise[] {
  return profile.customExercises ?? autoPicks(WEEKLY_SPLIT_TEMPLATE[0], profile);
}

/** Clean a stored list: unknown or double exercises go, numbers are kept within limits */
export function sanitizeCustomExercises(raw: unknown): CustomExercise[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const clamp = (value: unknown, { min, max }: { min: number; max: number }) => {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
  };
  const seen = new Set<string>();
  const list: CustomExercise[] = [];
  for (const entry of raw as Partial<CustomExercise>[]) {
    const ex = getCatalogExercise(String(entry?.exerciseId));
    if (!ex || seen.has(ex.id)) continue;
    seen.add(ex.id);
    list.push({
      exerciseId: ex.id,
      sets: ex.mode === 'minutes' ? 1 : clamp(entry.sets, CUSTOM_LIMITS.sets),
      amount: clamp(entry.amount, CUSTOM_LIMITS[ex.mode]),
    });
  }
  return list.length > 0 ? list.slice(0, CUSTOM_LIMITS.maxExercises) : undefined;
}

export function formatDose(
  ex: CatalogExercise,
  { sets, amount }: Pick<CustomExercise, 'sets' | 'amount'>
): string {
  if (ex.mode === 'minutes') return `${amount} min`;
  return ex.mode === 'seconds' ? `${sets} sets x ${amount} sec` : `${sets} sets x ${amount}`;
}

export function buildMultiDaySchedule(
  profile: UserProfile,
  lang: Language
): DayPlanSpec[] {
  const isNl = lang === 'nl';
  const restSec = restSeconds(profile);

  return WEEKLY_SPLIT_TEMPLATE.map((tpl, dayIndex) => {
    const picks = dayIndex === 0 ? getDailyPicks(profile) : autoPicks(tpl, profile);

    const exercises: ExerciseItem[] = picks.flatMap((pick, idx) => {
      const ex = getCatalogExercise(pick.exerciseId);
      if (!ex) return [];
      return {
        id: `d${tpl.dayNumber}-${ex.id}-${idx}`,
        order: idx + 1,
        title: ex.title[lang],
        prescription: formatDose(ex, pick),
        durationSeconds: setSeconds(ex, pick.amount),
        restSeconds: restSec,
        sets: pick.sets,
        cue: ex.cue[lang],
        category: ex.category,
        animationId: ex.animationId,
        muscles: ex.muscles[lang],
      };
    });

    const prefix = isNl
      ? `WEEK 1 - DAG ${tpl.dayNumber}`
      : `WEEK 1 - DAY ${tpl.dayNumber}`;
    const modeTag =
      profile.equipment === 'kettlebell'
        ? 'Kettlebell · '
        : '';

    return {
      dayNumber: tpl.dayNumber,
      shortLabel: tpl.shortLabel,
      title: tpl.title,
      subtitle: `${prefix}: ${modeTag}${tpl.title[lang]}`,
      exercises,
    };
  });
}
