import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  Dumbbell,
  ListChecks,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import { estimateSeconds, getDailyPicks } from '../config/workoutProgram';
import { UI_COPY } from '../data/translations';
import type {
  Difficulty,
  EquipmentMode,
  FocusTarget,
  GeneratedPlan,
  Language,
  Occupation,
  UserProfile,
} from '../types/calisthenics';
import { MyExercises } from './MyExercises';

const DIFFICULTIES: Difficulty[] = ['rookie', 'operator', 'veteran'];
const OCCUPATIONS: Occupation[] = ['office', 'standing', 'driver'];
const EQUIPMENT: EquipmentMode[] = ['bodyweight', 'kettlebell'];
const TARGETS: FocusTarget[] = [
  'posture_back',
  'mobility',
  'core_strength',
  'conditioning',
];

type Section = 'training' | 'life' | 'equipment' | 'focus' | 'mine';

const TILE =
  'rounded-xl border bg-white dark:bg-[#161914] border-black/10 dark:border-white/[0.09] hover:border-[#EA580C]/65 transition-colors cursor-pointer text-left';

function Slider({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <label className="block space-y-3">
      <span className="flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="font-mono font-semibold tabular-nums text-[#C2410C] dark:text-[#F97316]">
          {valueLabel}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueLabel}
        onChange={(e) => onChange(Number(e.target.value))}
        className="tactical-slider"
      />
    </label>
  );
}

function Choice({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`w-full h-12 px-3.5 rounded-xl border text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors ${
        active
          ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
          : 'bg-white dark:bg-[#161914] border-black/10 dark:border-white/[0.09]'
      }`}
    >
      <span>{label}</span>
      {active && <Check className="w-4 h-4" />}
    </button>
  );
}

interface LifeCheckScreenProps {
  profile: UserProfile;
  plan: GeneratedPlan;
  lang: Language;
  onChange: (next: UserProfile) => void;
}

/** SCREEN 2 — one tile per subject with the current choice; the controls are behind the tile */
export function LifeCheckScreen({ profile, plan, lang, onChange }: LifeCheckScreenProps) {
  const t = UI_COPY[lang].screen2;
  const [section, setSection] = useState<Section | null>(null);
  const picks = getDailyPicks(profile);

  const toggleTarget = (target: FocusTarget) => {
    const next = profile.targets.includes(target)
      ? profile.targets.filter((item) => item !== target)
      : [...profile.targets, target];
    if (next.length > 0) onChange({ ...profile, targets: next });
  };

  const equipmentLabel = (mode: EquipmentMode) =>
    mode === 'kettlebell' ? t.equipmentKettlebell : t.equipmentBodyweight;

  const tiles = [
    {
      id: 'training',
      icon: SlidersHorizontal,
      sub: `${t.difficultyOptions[profile.difficulty]} · ${profile.intensity}/10 · ${profile.duration} min`,
    },
    {
      id: 'life',
      icon: Briefcase,
      sub: `${t.occupations[profile.occupation]}${profile.sitsAlot ? ` · ${t.sitsShort}` : ''}`,
    },
    { id: 'equipment', icon: Dumbbell, sub: equipmentLabel(profile.equipment) },
    {
      id: 'focus',
      icon: Target,
      sub: profile.targets.map((target) => t.targets[target]).join(', '),
    },
  ] as const;

  if (section !== null) {
    const bodies: Record<Section, ReactNode> = {
      training: (
        <div className="space-y-7 pt-2">
          <Slider
            label={t.difficulty}
            valueLabel={t.difficultyOptions[profile.difficulty]}
            min={0}
            max={2}
            step={1}
            value={DIFFICULTIES.indexOf(profile.difficulty)}
            onChange={(i) => onChange({ ...profile, difficulty: DIFFICULTIES[i] })}
          />
          <Slider
            label={t.intensity}
            valueLabel={`${profile.intensity}/10`}
            min={1}
            max={10}
            step={1}
            value={profile.intensity}
            onChange={(intensity) => onChange({ ...profile, intensity })}
          />
          <Slider
            label={t.duration}
            valueLabel={`${profile.duration} min`}
            min={10}
            max={45}
            step={5}
            value={profile.duration}
            onChange={(duration) => onChange({ ...profile, duration })}
          />
        </div>
      ),
      life: (
        <div className="space-y-2">
          {OCCUPATIONS.map((occupation) => (
            <Choice
              key={occupation}
              label={t.occupations[occupation]}
              active={profile.occupation === occupation}
              onClick={() =>
                onChange({
                  ...profile,
                  occupation,
                  sitsAlot: occupation !== 'standing',
                })
              }
            />
          ))}
          <label className="flex items-center justify-between h-12 px-1 text-sm font-medium cursor-pointer">
            {t.sitsQuestion}
            <input
              type="checkbox"
              checked={profile.sitsAlot}
              onChange={(e) => onChange({ ...profile, sitsAlot: e.target.checked })}
              className="w-6 h-6 accent-[#EA580C] cursor-pointer"
            />
          </label>
          <div className="rounded-xl bg-[#FDF2EC] dark:bg-[#1B1713] border border-[#EA580C]/35 px-3 py-2.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#C2410C] dark:text-[#F97316]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{plan.riskHeadline}</span>
            </div>
            <p className="text-xs leading-snug text-[#4B3629] dark:text-[#D1C9C1]">
              {plan.riskBody}
            </p>
          </div>
        </div>
      ),
      equipment: (
        <div className="space-y-2">
          {EQUIPMENT.map((equipment) => (
            <Choice
              key={equipment}
              label={equipmentLabel(equipment)}
              active={profile.equipment === equipment}
              onClick={() => onChange({ ...profile, equipment })}
            />
          ))}
        </div>
      ),
      focus: (
        <div className="space-y-2">
          {TARGETS.map((target) => (
            <Choice
              key={target}
              label={t.targets[target]}
              active={profile.targets.includes(target)}
              onClick={() => toggleTarget(target)}
            />
          ))}
        </div>
      ),
      mine: <MyExercises profile={profile} lang={lang} onChange={onChange} />,
    };

    return (
      <div className="flex flex-col h-full min-h-0">
        <div className="flex items-center gap-1 px-1.5 py-1 border-b border-black/10 dark:border-white/[0.08] shrink-0">
          <button
            type="button"
            onClick={() => setSection(null)}
            aria-label={t.back}
            className="w-11 h-11 flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-[19px] leading-none font-bold tracking-wide">
            {t.sections[section]}
          </h2>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3">
          {section !== 'mine' && profile.customExercises && (
            <p className="text-xs leading-snug text-[#5A6156] dark:text-[#9CA396] pb-3">
              {t.customActive}
            </p>
          )}
          {bodies[section]}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto px-3.5 pb-2.5 pt-2 gap-2.5">
      <h2 className="font-display text-[19px] leading-none font-bold tracking-wide border-b border-black/10 dark:border-white/[0.08] pb-2 shrink-0">
        {t.title}
      </h2>

      <button
        type="button"
        onClick={() => setSection('mine')}
        className={`${TILE} w-full p-3.5 flex items-center gap-3 shrink-0`}
      >
        <span className="w-11 h-11 rounded-lg bg-[#EA580C] text-white flex items-center justify-center shrink-0">
          <ListChecks className="w-5 h-5" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block font-display text-[18px] font-bold leading-tight tracking-wide">
            {t.sections.mine}
          </span>
          <span className="block text-xs text-[#5A6156] dark:text-[#9CA396] mt-0.5">
            {t.mine.summary(
              picks.length,
              profile.customExercises !== undefined,
              Math.round(estimateSeconds(picks, profile) / 60)
            )}
          </span>
        </span>
        <ArrowRight className="w-4 h-4 text-[#EA580C] shrink-0" />
      </button>

      <div className="flex-[1_0_auto] grid grid-cols-2 auto-rows-fr gap-2.5">
        {tiles.map(({ id, icon: Icon, sub }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`${TILE} p-3.5 flex flex-col justify-between gap-2`}
          >
            <span className="w-9 h-9 rounded-lg bg-[#EA580C]/12 dark:bg-[#232920] flex items-center justify-center shrink-0">
              <Icon className="w-4.5 h-4.5 text-[#EA580C] dark:text-[#F97316]" />
            </span>
            <span className="space-y-1">
              <span className="block font-display text-[17px] font-bold leading-tight tracking-wide">
                {t.sections[id]}
              </span>
              <span className="block text-xs leading-snug text-[#5A6156] dark:text-[#9CA396] line-clamp-2">
                {sub}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
