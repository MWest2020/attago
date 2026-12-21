import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Minus,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CUSTOM_LIMITS,
  EXERCISE_CATALOG,
  defaultDose,
  estimateSeconds,
  formatDose,
  getCatalogExercise,
  getDailyPicks,
} from '../config/workoutProgram';
import { UI_COPY } from '../data/translations';
import type { CustomExercise, Language, UserProfile } from '../types/calisthenics';
import { searchExercises } from '../utils/exerciseSearch';

const CARD =
  'rounded-xl border bg-white dark:bg-[#161914] border-black/10 dark:border-white/[0.09]';
const MUTED = 'text-[#5A6156] dark:text-[#9CA396]';

interface StepperProps {
  label: string;
  value: number;
  limits: { min: number; max: number; step: number };
  lessLabel: string;
  moreLabel: string;
  onChange: (next: number) => void;
}

function Stepper({ label, value, limits, lessLabel, moreLabel, onChange }: StepperProps) {
  const set = (next: number) =>
    onChange(Math.min(limits.max, Math.max(limits.min, next)));
  const button =
    'w-11 h-11 rounded-lg bg-black/[0.05] dark:bg-white/[0.07] flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default';
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={`${label}: ${lessLabel}`}
          disabled={value <= limits.min}
          onClick={() => set(value - limits.step)}
          className={button}
        >
          <Minus className="w-4 h-4" />
        </button>
        <span
          aria-live="polite"
          className="w-11 text-center font-mono text-base font-semibold tabular-nums"
        >
          {value}
        </span>
        <button
          type="button"
          aria-label={`${label}: ${moreLabel}`}
          disabled={value >= limits.max}
          onClick={() => set(value + limits.step)}
          className={button}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface MyExercisesProps {
  profile: UserProfile;
  lang: Language;
  onChange: (next: UserProfile) => void;
}

/** The daily workout as an editable list; the first change turns the automatic plan into an own list */
export function MyExercises({ profile, lang, onChange }: MyExercisesProps) {
  const t = UI_COPY[lang].screen2.mine;
  const picks = getDailyPicks(profile);
  const isCustom = profile.customExercises !== undefined;
  const [openId, setOpenId] = useState<string | null>(null);
  /** 'add', or the id of the exercise that is being replaced */
  const [picking, setPicking] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const options = useMemo(() => {
    const chosen = new Set(picks.map((p) => p.exerciseId));
    const found =
      query.trim() === ''
        ? EXERCISE_CATALOG
        : searchExercises(query).map((result) => result.item);
    return found.filter((ex) => !chosen.has(ex.id));
  }, [picks, query]);

  const save = (customExercises: CustomExercise[]) =>
    onChange({ ...profile, customExercises });

  const update = (index: number, patch: Partial<CustomExercise>) =>
    save(picks.map((pick, i) => (i === index ? { ...pick, ...patch } : pick)));

  const move = (index: number, by: 1 | -1) => {
    const next = [...picks];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    save(next);
  };

  const closePicker = () => {
    setPicking(null);
    setQuery('');
  };

  if (picking !== null) {
    const replaced = getCatalogExercise(picking);
    return (
      <div className="space-y-2">
        <p className="text-sm font-semibold">
          {replaced ? t.replaceTitle(replaced.title[lang]) : t.add}
        </p>
        <div className="relative">
          <Search
            aria-hidden="true"
            className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none ${MUTED}`}
          />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={UI_COPY[lang].screen1.searchPlaceholder}
            aria-label={UI_COPY[lang].screen1.searchPlaceholder}
            className={`w-full h-11 pl-9 pr-3 text-base outline-none focus:border-[#EA580C] ${CARD}`}
          />
        </div>
        {options.length === 0 && (
          <p role="status" className={`text-xs ${MUTED}`}>
            {t.noOptions}
          </p>
        )}
        {options.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => {
              const pick = defaultDose(ex, profile);
              save(
                replaced
                  ? picks.map((p) => (p.exerciseId === replaced.id ? pick : p))
                  : [...picks, pick]
              );
              setOpenId(ex.id);
              closePicker();
            }}
            className={`w-full min-h-11 px-3 py-2 text-left cursor-pointer hover:border-[#EA580C]/60 ${CARD}`}
          >
            <span className="block text-[13px] font-semibold leading-snug">
              {ex.title[lang]}
            </span>
            <span className={`block text-[11px] mt-0.5 ${MUTED}`}>
              {ex.muscles[lang].join(' · ')}
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={closePicker}
          className="w-full h-11 text-sm font-semibold cursor-pointer"
        >
          {t.cancel}
        </button>
      </div>
    );
  }

  const action =
    'h-11 rounded-lg bg-black/[0.05] dark:bg-white/[0.07] flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer disabled:opacity-30 disabled:cursor-default';

  return (
    <div className="space-y-2">
      <p className={`text-xs leading-snug ${MUTED}`}>
        {t.summary(
          picks.length,
          isCustom,
          Math.round(estimateSeconds(picks, profile) / 60)
        )}
        <br />
        {isCustom ? t.customHint : t.autoHint}
      </p>

      <ol className="space-y-2">
        {picks.map((pick, index) => {
          const ex = getCatalogExercise(pick.exerciseId);
          if (!ex) return null;
          const open = openId === ex.id;
          return (
            <li key={ex.id} className={CARD}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : ex.id)}
                className="w-full min-h-12 px-3 py-2 flex items-center gap-2 text-left cursor-pointer"
              >
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-semibold leading-snug">
                    {index + 1}. {ex.title[lang]}
                  </span>
                  <span className="block font-mono text-[11px] tabular-nums text-[#C2410C] dark:text-[#F97316] mt-0.5">
                    {formatDose(ex, pick)}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                />
              </button>

              {open && (
                <div className="px-3 pb-3 space-y-2">
                  {ex.mode !== 'minutes' && (
                    <Stepper
                      label={t.sets}
                      value={pick.sets}
                      limits={CUSTOM_LIMITS.sets}
                      lessLabel={t.less}
                      moreLabel={t.more}
                      onChange={(sets) => update(index, { sets })}
                    />
                  )}
                  <Stepper
                    label={t.amount[ex.mode]}
                    value={pick.amount}
                    limits={CUSTOM_LIMITS[ex.mode]}
                    lessLabel={t.less}
                    moreLabel={t.more}
                    onChange={(amount) => update(index, { amount })}
                  />
                  <div className="grid grid-cols-[1fr_44px_44px_44px] gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPicking(ex.id)}
                      className={action}
                    >
                      <Repeat className="w-4 h-4" />
                      {t.replace}
                    </button>
                    <button
                      type="button"
                      aria-label={t.up}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      className={action}
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={t.down}
                      disabled={index === picks.length - 1}
                      onClick={() => move(index, 1)}
                      className={action}
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={t.remove}
                      disabled={picks.length === 1}
                      onClick={() => save(picks.filter((_, i) => i !== index))}
                      className={action}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {picks.length < CUSTOM_LIMITS.maxExercises && (
        <button
          type="button"
          onClick={() => setPicking('add')}
          className="w-full h-11 rounded-xl border border-dashed border-[#EA580C]/60 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#EA580C]" />
          {t.add}
        </button>
      )}

      {isCustom && (
        <button
          type="button"
          onClick={() => {
            setOpenId(null);
            onChange({ ...profile, customExercises: undefined });
          }}
          className={`w-full h-11 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${MUTED}`}
        >
          <RotateCcw className="w-4 h-4" />
          {t.reset}
        </button>
      )}
    </div>
  );
}
