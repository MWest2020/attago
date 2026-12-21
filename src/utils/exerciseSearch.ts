import {
  EXERCISE_CATALOG,
  MUSCLE_GROUP_LABELS,
  type CatalogExercise,
} from '../config/workoutProgram';

/** Everyday words that do not occur in the catalog texts, mapped to words that do. */
const SYNONYMS: Record<string, string> = {
  opdrukken: 'pushup',
  opdruk: 'pushup',
  optrekken: 'inverted row',
  roeien: 'row',
  uitvalspas: 'lunge',
  uitstappas: 'lunge',
  planken: 'plank',
  kniebuiging: 'squat',
  buikspieroefening: 'core',
  abs: 'core',
};

/** Lowercase, no accents, no punctuation inside words: "Push-ups" becomes "pushups". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-'’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const INDEX = EXERCISE_CATALOG.map((item, index) => {
  const group = MUSCLE_GROUP_LABELS[item.muscleGroup];
  return {
    index,
    item,
    title: normalize(`${item.title.nl} ${item.title.en}`),
    other: normalize(
      [...item.muscles.nl, ...item.muscles.en, group.nl, group.en].join(' ')
    ),
  };
});

export interface ExerciseSearchResult {
  /** Position in EXERCISE_CATALOG */
  index: number;
  item: CatalogExercise;
}

/**
 * Search the catalog on name, muscle and muscle group, in Dutch and English at once.
 * Every word has to match; hits in the name come first.
 */
export function searchExercises(query: string): ExerciseSearchResult[] {
  const words = normalize(query)
    .split(' ')
    .filter(Boolean)
    .flatMap((word) => (SYNONYMS[word] ?? word).split(' '));
  if (words.length === 0) return [];

  return INDEX.map((entry) => ({
    entry,
    matches: words.every(
      (word) => entry.title.includes(word) || entry.other.includes(word)
    ),
    titleHits: words.filter((word) => entry.title.includes(word)).length,
  }))
    .filter(({ matches }) => matches)
    .sort((a, b) => b.titleHits - a.titleHits || a.entry.index - b.entry.index)
    .map(({ entry }) => ({ index: entry.index, item: entry.item }));
}
