export type Language = 'nl' | 'en';

export type ThemeMode = 'dark' | 'light';

export type BodyType = 'male' | 'female';

export type SkinToneId = 'light' | 'warm_light' | 'olive' | 'brown' | 'deep';
export type HairColorId = 'black' | 'brown' | 'blonde' | 'auburn' | 'grey';
export type OutfitColorId = 'olive' | 'black' | 'orange' | 'navy' | 'sand';
export type PhenotypeId = 'europe' | 'africa' | 'asia' | 'latam';
export type VisualStyle = 'three3d' | 'clip' | 'studio' | 'schema';

export interface FigureAppearance {
  bodyType: BodyType;
  phenotype?: PhenotypeId;
  skinTone: SkinToneId;
  hairColor: HairColorId;
  outfitColor: OutfitColorId;
  visualStyle?: VisualStyle;
}

export type Difficulty = 'rookie' | 'operator' | 'veteran';

export type Occupation = 'office' | 'standing' | 'driver';

export type FocusTarget =
  | 'posture_back'
  | 'mobility'
  | 'core_strength'
  | 'conditioning';

export type EquipmentMode = 'bodyweight' | 'kettlebell';

export interface NotificationPrefs {
  enabled: boolean;
  reminderTime: '07:30' | '12:30' | '18:30';
}

export interface UserProfile {
  appearance: FigureAppearance;
  intensity: number; // 1 to 10
  duration: number; // 10 to 45 minutes
  difficulty: Difficulty;
  occupation: Occupation;
  sitsAlot: boolean;
  equipment: EquipmentMode;
  targets: FocusTarget[];
  /** The user's own list for the daily workout; not set = the automatic plan */
  customExercises?: CustomExercise[];
}

export interface CustomExercise {
  /** id in EXERCISE_CATALOG */
  exerciseId: string;
  sets: number;
  /** Repetitions, seconds or minutes, depending on the exercise */
  amount: number;
}

export type ExerciseAnimationId =
  | 'hip_back_mobility'
  | 'pushup_incline'
  | 'pushup_floor'
  | 'plank_core'
  | 'back_ywt'
  | 'inverted_row'
  | 'hollow_hold'
  | 'split_squat'
  | 'squat_burpee'
  | 'kettlebell_swing'
  | 'kettlebell_goblet_squat';

export interface ExerciseItem {
  id: string;
  order: number;
  title: string;
  prescription: string;
  durationSeconds: number;
  restSeconds: number;
  sets: number;
  cue: string;
  category: 'mobility' | 'push' | 'core' | 'pull_back' | 'conditioning';
  animationId: ExerciseAnimationId;
  muscles: string[];
}

export interface GeneratedPlan {
  riskHeadline: string;
  riskBody: string;
  riskTags: string[];
  focusLabel: string;
  focusBody: string;
  planSubtitle: string;
  beginnerCaption: string;
  exercises: ExerciseItem[];
  estimatedKcal: number;
}

export interface CoachProfile {
  id: string;
  name: string;
  role: { nl: string; en: string };
  specialty: { nl: string; en: string };
  location: string;
  instagram: string;
  reviewFee: string;
  responseTime: { nl: string; en: string };
  bio: { nl: string; en: string };
  image: string;
}

export interface GearItem {
  id: string;
  name: { nl: string; en: string };
  category: { nl: string; en: string };
  price: string;
  partner: string;
  affiliateUrl: string;
  image: string;
  summary: { nl: string; en: string };
  founderNote: { nl: string; en: string };
  specs: { nl: string[]; en: string[] };
}

export type AccessStatus = 'preview' | 'trial' | 'lifetime';
