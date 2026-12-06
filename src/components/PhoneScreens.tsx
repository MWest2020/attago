import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  Dumbbell,
  Maximize2,
  Palette,
  Play,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { DayPlanSpec } from '../config/workoutProgram';
import { UI_COPY } from '../data/translations';
import type {
  AccessStatus,
  Difficulty,
  ExerciseAnimationId,
  FocusTarget,
  GeneratedPlan,
  Language,
  NotificationPrefs,
  Occupation,
  ThemeMode,
  UserProfile,
} from '../types/calisthenics';
import { ExerciseAnimator } from './ExerciseAnimator';

const DIFFICULTIES: Difficulty[] = ['rookie', 'operator', 'veteran'];
const OCCUPATIONS: Occupation[] = ['office', 'standing', 'driver'];
const TARGETS: FocusTarget[] = [
  'posture_back',
  'mobility',
  'core_strength',
  'conditioning',
];

/* ============================================================================
 * SCREEN 1 — JOUW DAGELIJKS PLAN (Zero-Scroll, Auto Full-Screen on Select)
 * ========================================================================== */
interface DailyPlanScreenProps {
  days: DayPlanSpec[];
  selectedDayIndex: number;
  onSelectDay: (idx: number) => void;
  profile: UserProfile;
  lang: Language;
  checkedIds: string[];
  figureNotifVisit: number | null;
  onToggleChecked: (id: string) => void;
  onSelectExerciseFullscreen: (animationId: ExerciseAnimationId) => void;
  onStartWorkoutFullscreen: () => void;
  onOpenFigureModal: () => void;
  onDismissFigureNotif: () => void;
}

export function DailyPlanScreen({
  days,
  selectedDayIndex,
  onSelectDay,
  profile,
  lang,
  checkedIds,
  figureNotifVisit,
  onToggleChecked,
  onSelectExerciseFullscreen,
  onStartWorkoutFullscreen,
  onOpenFigureModal,
  onDismissFigureNotif,
}: DailyPlanScreenProps) {
  const t = UI_COPY[lang].screen1;
  const activeDay = days[selectedDayIndex] ?? days[0];
  const previewExercise =
    profile.equipment === 'kettlebell' && activeDay.exercises[1]
      ? activeDay.exercises[1]
      : activeDay.exercises[0];
  const allChecked =
    activeDay.exercises.length > 0 &&
    activeDay.exercises.every((ex) => checkedIds.includes(ex.id));

  return (
    <div className="flex flex-col h-full min-h-0 px-3.5 pb-1.5 pt-1 justify-between gap-1.5">
      {/* Compact Header */}
      <div className="flex items-end justify-between gap-2 border-b border-black/10 dark:border-white/[0.08] pb-1 shrink-0">
        <div>
          <div className="text-[9.5px] font-semibold tracking-[0.14em] text-[#4A5D3F] dark:text-[#8AA678]">
            COMBAT CALISTHENICS
          </div>
          <h2 className="font-display text-[18px] leading-none font-bold tracking-wide mt-0.5">
            {t.title}
          </h2>
        </div>
        <span className="font-mono text-[10px] tabular-nums text-[#3E5034] dark:text-[#9AB887] shrink-0">
          {profile.duration}m
        </span>
      </div>

      {/* Multi-Day Cycle Selector (Dag 1 - Dag 5, Zero-Scroll) */}
      <div className="grid grid-cols-5 gap-1 shrink-0">
        {days.map((day, idx) => {
          const active = idx === selectedDayIndex;
          const dayDone =
            day.exercises.length > 0 &&
            day.exercises.every((ex) => checkedIds.includes(ex.id));
          return (
            <button
              key={day.dayNumber}
              type="button"
              onClick={() => onSelectDay(idx)}
              className={`h-6 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer flex items-center justify-center gap-0.5 ${
                active
                  ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
                  : dayDone
                    ? 'bg-[#E4EAD9] dark:bg-[#192115] border-[#4A5D3F]/35 text-[#35472B] dark:text-[#9AB887]'
                    : 'bg-white dark:bg-[#171A15] border-black/10 dark:border-white/[0.09] text-[#555C50] dark:text-[#9BA296] hover:border-[#EA580C]/60'
              }`}
            >
              <span>{day.shortLabel[lang]}</span>
              {dayDone && !active && <Check className="w-2.5 h-2.5" />}
            </button>
          );
        })}
      </div>

      {/* First 3 Logins Dismissible Figure Customization Notification */}
      {figureNotifVisit !== null && (
        <div className="rounded-lg bg-[#FDF2EC] dark:bg-[#1E1712] border border-[#EA580C]/45 px-2.5 py-1 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFigureModal}
            className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer flex-1"
          >
            <Palette className="w-3 h-3 text-[#EA580C] shrink-0" />
            <span className="text-[9.5px] font-semibold text-[#3B2618] dark:text-[#F1E7DF] truncate">
              {t.figureNotifTitle(figureNotifVisit)}
            </span>
          </button>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onOpenFigureModal}
              className="px-1.5 py-0.5 rounded bg-[#EA580C] hover:bg-[#F97316] text-white text-[9px] font-bold cursor-pointer whitespace-nowrap"
            >
              {t.figureNotifCta}
            </button>
            <button
              type="button"
              onClick={onDismissFigureNotif}
              aria-label="Dismiss"
              className="w-4.5 h-4.5 rounded hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center text-[#6A574B] dark:text-[#A89E96] cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Plan Subtitle + Live Athlete Preview */}
      <div className="space-y-1 shrink-0">
        <div className="rounded-lg bg-[#E4EAD9] dark:bg-[#1D2519] border border-[#4A5D3F]/30 dark:border-[#647D55]/45 px-2.5 py-1 flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-bold leading-tight truncate">
            {activeDay.subtitle}
          </span>
          {profile.equipment === 'kettlebell' && (
            <span className="font-mono text-[9.5px] font-bold text-[#EA580C] shrink-0">
              KB
            </span>
          )}
        </div>

        {previewExercise && (
          <div
            onClick={() =>
              onSelectExerciseFullscreen(previewExercise.animationId)
            }
            className="cursor-pointer"
          >
            <ExerciseAnimator
              animationId={previewExercise.animationId}
              appearance={profile.appearance}
              lang={lang}
            />
          </div>
        )}
      </div>

      {/* Zero-Scroll Daily Exercise List — Selecting ANY opens Full Screen */}
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-1">
        {activeDay.exercises.map((ex) => {
          const isChecked = checkedIds.includes(ex.id);
          return (
            <div
              key={ex.id}
              className={`rounded-lg border transition-colors ${
                isChecked
                  ? 'bg-[#E7EDE0] dark:bg-[#161D13] border-[#4A5D3F]/35 dark:border-[#647D55]/40'
                  : 'bg-white dark:bg-[#161914] border-black/10 dark:border-white/[0.08] hover:border-[#EA580C]/55'
              }`}
            >
              <div className="flex items-center gap-2 px-2.5 py-1.5">
                <button
                  type="button"
                  onClick={() => onToggleChecked(ex.id)}
                  aria-label={`Check ${ex.title}`}
                  className={`w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isChecked
                      ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
                      : 'border-black/25 dark:border-white/25 hover:border-[#EA580C]'
                  }`}
                >
                  {isChecked && <Check className="w-3 h-3 stroke-[2.5]" />}
                </button>

                <button
                  type="button"
                  onClick={() => onSelectExerciseFullscreen(ex.animationId)}
                  className="flex-1 text-left min-w-0 cursor-pointer"
                >
                  <div
                    className={`text-[11px] font-semibold leading-tight truncate ${
                      isChecked ? 'line-through opacity-60' : ''
                    }`}
                  >
                    {ex.order}. {ex.title}
                  </div>
                  <div className="font-mono text-[10px] tabular-nums text-[#EA580C]">
                    {ex.prescription}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectExerciseFullscreen(ex.animationId)}
                  aria-label={t.tapHint}
                  className="w-6 h-6 rounded bg-[#EA580C]/12 dark:bg-[#22271F] text-[#EA580C] hover:bg-[#EA580C] hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Primary Action CTA */}
      <div className="pt-1 border-t border-black/10 dark:border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={onStartWorkoutFullscreen}
          className="w-full h-10 rounded-lg bg-[#EA580C] hover:bg-[#F97316] active:scale-[0.98] text-white font-display text-base font-bold tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{allChecked ? t.restartBtn : t.startBtn}</span>
        </button>
        <p className="mt-0.5 text-center text-[9.5px] text-[#61685C] dark:text-[#969D90]">
          {t.tapHint}
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * SCREEN 2 — KLOPT MIJN LEVEN NOG? (Zero-Scroll Lifestyle + Kettlebell Option)
 * ========================================================================== */
interface LifeCheckScreenProps {
  profile: UserProfile;
  plan: GeneratedPlan;
  lang: Language;
  onChange: (next: UserProfile) => void;
  onUpdatePlan: () => void;
}

export function LifeCheckScreen({
  profile,
  plan,
  lang,
  onChange,
  onUpdatePlan,
}: LifeCheckScreenProps) {
  const t = UI_COPY[lang].screen2;
  const difficultyIndex = DIFFICULTIES.indexOf(profile.difficulty);

  const toggleTarget = (target: FocusTarget) => {
    const exists = profile.targets.includes(target);
    if (exists && profile.targets.length === 1) return;
    const nextTargets = exists
      ? profile.targets.filter((item) => item !== target)
      : [...profile.targets, target];
    onChange({ ...profile, targets: nextTargets });
  };

  return (
    <div className="flex flex-col h-full min-h-0 px-3.5 pb-1.5 pt-1 justify-between gap-1.5">
      {/* Header */}
      <div className="border-b border-black/10 dark:border-white/[0.08] pb-1.5 shrink-0">
        <div className="text-[9.5px] font-semibold tracking-[0.14em] text-[#4A5D3F] dark:text-[#8AA678]">
          COMBAT CALISTHENICS
        </div>
        <h2 className="font-display text-[19px] leading-none font-bold tracking-wide mt-0.5">
          {t.title}
        </h2>
      </div>

      {/* Compact Sliders */}
      <div className="space-y-1.5 shrink-0">
        <div className="space-y-0.5">
          <div className="flex justify-between text-[10.5px]">
            <span className="font-medium">{t.intensity}</span>
            <span className="font-mono text-[#EA580C] tabular-nums">
              {profile.intensity}/10
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={profile.intensity}
            onChange={(e) =>
              onChange({ ...profile, intensity: Number(e.target.value) })
            }
            className="tactical-slider"
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex justify-between text-[10.5px]">
            <span className="font-medium">{t.duration(profile.duration)}</span>
            <span className="font-mono text-[#4A5D3F] dark:text-[#8AA678] tabular-nums">
              {profile.duration} min
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={45}
            step={5}
            value={profile.duration}
            onChange={(e) =>
              onChange({ ...profile, duration: Number(e.target.value) })
            }
            className="tactical-slider"
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex justify-between text-[10.5px]">
            <span className="font-medium">
              {t.difficulty(t.difficultyOptions[profile.difficulty])}
            </span>
            <span className="font-mono text-[#4A5D3F] dark:text-[#8AA678]">
              {difficultyIndex + 1}/3
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={2}
            step={1}
            value={difficultyIndex}
            onChange={(e) =>
              onChange({
                ...profile,
                difficulty: DIFFICULTIES[Number(e.target.value)],
              })
            }
            className="tactical-slider"
          />
        </div>
      </div>

      {/* Occupation, Sitting & Kettlebell Plan Toggle */}
      <div className="space-y-1.5 pt-1 border-t border-black/10 dark:border-white/[0.08] shrink-0">
        <div className="text-[10.5px] font-semibold text-[#3C4338] dark:text-[#D6DBD0]">
          {t.lifestyleTitle}
        </div>
        <div className="grid grid-cols-3 gap-1">
          {OCCUPATIONS.map((occ) => {
            const active = profile.occupation === occ;
            return (
              <button
                key={occ}
                type="button"
                onClick={() =>
                  onChange({
                    ...profile,
                    occupation: occ,
                    sitsAlot: occ === 'standing' ? false : true,
                  })
                }
                className={`py-1 px-1.5 rounded-md text-[10px] font-semibold border transition-colors truncate cursor-pointer ${
                  active
                    ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
                    : 'bg-white dark:bg-[#171A15] border-black/10 dark:border-white/[0.09] text-[#4C5347] dark:text-[#A6ABA0]'
                }`}
              >
                {t.occupations[occ]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between bg-white dark:bg-[#161914] border border-black/10 dark:border-white/[0.08] rounded-lg px-2.5 py-1">
          <span className="text-[10.5px] font-medium">{t.sitsQuestion}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChange({ ...profile, sitsAlot: true })}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                profile.sitsAlot
                  ? 'bg-[#4A5D3F] text-white'
                  : 'text-[#6D7468] dark:text-[#8C9385]'
              }`}
            >
              {t.yes}
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...profile, sitsAlot: false })}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                !profile.sitsAlot
                  ? 'bg-[#4A5D3F] text-white'
                  : 'text-[#6D7468] dark:text-[#8C9385]'
              }`}
            >
              {t.no}
            </button>
          </div>
        </div>

        {/* Bodyweight vs + Kettlebell Plan */}
        <div className="flex items-center justify-between bg-white dark:bg-[#161914] border border-black/10 dark:border-white/[0.08] rounded-lg px-2.5 py-1">
          <span className="text-[10.5px] font-medium">{t.equipmentLabel}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChange({ ...profile, equipment: 'bodyweight' })}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                profile.equipment === 'bodyweight'
                  ? 'bg-[#4A5D3F] text-white'
                  : 'text-[#6D7468] dark:text-[#8C9385]'
              }`}
            >
              {t.equipmentBodyweight}
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...profile, equipment: 'kettlebell' })}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                profile.equipment === 'kettlebell'
                  ? 'bg-[#EA580C] text-white'
                  : 'text-[#6D7468] dark:text-[#8C9385]'
              }`}
            >
              {t.equipmentKettlebell}
            </button>
          </div>
        </div>
      </div>

      {/* Focus Targets */}
      <div className="space-y-1 pt-1 border-t border-black/10 dark:border-white/[0.08] shrink-0">
        <div className="text-[10.5px] font-semibold text-[#3C4338] dark:text-[#D6DBD0]">
          {t.targetsTitle}
        </div>
        <div className="grid grid-cols-2 gap-1">
          {TARGETS.map((target) => {
            const active = profile.targets.includes(target);
            return (
              <button
                key={target}
                type="button"
                onClick={() => toggleTarget(target)}
                className={`py-1 px-2 rounded-md text-[10px] font-semibold border text-left truncate transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
                    : 'bg-white dark:bg-[#171A15] border-black/10 dark:border-white/[0.09] text-[#4C5347] dark:text-[#A6ABA0]'
                }`}
              >
                {t.targets[target]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Compact Risk Summary Strip */}
      <div className="rounded-lg bg-[#FDF2EC] dark:bg-[#1B1713] border border-[#EA580C]/35 px-2.5 py-1.5 space-y-0.5 shrink-0">
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#C2410C] dark:text-[#F97316]">
          <AlertTriangle className="w-3 h-3 shrink-0" />
          <span className="truncate">{plan.riskHeadline}</span>
        </div>
        <p className="text-[9.5px] leading-snug text-[#4B3629] dark:text-[#D1C9C1] line-clamp-2">
          {plan.riskBody}
        </p>
      </div>

      {/* Update CTA */}
      <div className="pt-1 border-t border-black/10 dark:border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={onUpdatePlan}
          className="w-full h-9 rounded-lg bg-[#EA580C] hover:bg-[#F97316] active:scale-[0.98] text-white font-display text-base font-bold tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
        >
          <span>{t.updateBtn}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
        <p className="mt-0.5 text-center text-[8.5px] text-[#6A7165] dark:text-[#8A9084]">
          {t.disclaimer}
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * SCREEN 3 — MENU & OPTIES (Zero-Scroll Clean Blocks, Zero Duplicate Controls)
 * ========================================================================== */
interface MenuBlocksScreenProps {
  lang: Language;
  theme: ThemeMode;
  accessStatus: AccessStatus;
  notifications: NotificationPrefs;
  onOpenPros: () => void;
  onOpenGear: () => void;
  onOpenAllDemos: () => void;
  onOpenAccess: () => void;
  onOpenOptions: () => void;
}

export function MenuBlocksScreen({
  lang,
  theme,
  accessStatus,
  notifications,
  onOpenPros,
  onOpenGear,
  onOpenAllDemos,
  onOpenAccess,
  onOpenOptions,
}: MenuBlocksScreenProps) {
  const t = UI_COPY[lang].screen3;

  const themeShort =
    theme === 'dark'
      ? lang === 'nl'
        ? 'Donker'
        : 'Dark'
      : lang === 'nl'
        ? 'Licht'
        : 'Light';
  const notifShort = notifications.enabled ? t.notifOnShort : t.notifOffShort;
  const optionsSummary = `${themeShort} · ${lang.toUpperCase()} · ${notifShort}`;

  const topBlocks = [
    {
      id: 'pros',
      icon: UserCheck,
      title: t.blocks.pros.title,
      sub: t.blocks.pros.sub,
      onClick: onOpenPros,
    },
    {
      id: 'gear',
      icon: ShoppingBag,
      title: t.blocks.gear.title,
      sub: t.blocks.gear.sub,
      onClick: onOpenGear,
    },
    {
      id: 'library',
      icon: Dumbbell,
      title: t.blocks.library.title,
      sub: t.blocks.library.sub,
      onClick: onOpenAllDemos,
    },
    {
      id: 'options',
      icon: Settings,
      title: t.blocks.options.title,
      sub: optionsSummary,
      onClick: onOpenOptions,
      hasNotifDot: notifications.enabled,
    },
  ];

  const accessSub =
    accessStatus === 'lifetime'
      ? lang === 'nl'
        ? 'Ontgrendeld voor het leven · Google Play, App Store & Browser'
        : 'Unlocked for life · Google Play, App Store & Browser'
      : accessStatus === 'trial'
        ? lang === 'nl'
          ? '7-daagse proefperiode actief · Daarna €1 eenmalig'
          : '7-day trial active · Then €1 once for life'
        : t.blocks.access.sub;

  return (
    <div className="flex flex-col h-full min-h-0 px-3.5 pb-2 pt-1 justify-between gap-2.5">
      {/* Header */}
      <div className="border-b border-black/10 dark:border-white/[0.08] pb-1.5 shrink-0">
        <div className="text-[9.5px] font-semibold tracking-[0.14em] text-[#4A5D3F] dark:text-[#8AA678]">
          COMBAT CALISTHENICS
        </div>
        <h2 className="font-display text-[19px] leading-none font-bold tracking-wide mt-0.5">
          {t.title}
        </h2>
        <p className="text-[10.5px] text-[#5E655A] dark:text-[#989F92] mt-0.5">
          {t.subtitle}
        </p>
      </div>

      {/* 2x2 Clean Tactical Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-2.5">
        {topBlocks.map((block) => {
          const Icon = block.icon;
          return (
            <button
              key={block.id}
              type="button"
              onClick={block.onClick}
              className="rounded-xl border p-3.5 text-left flex flex-col justify-between bg-white dark:bg-[#161914] border-black/10 dark:border-white/[0.09] hover:border-[#EA580C]/65 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-lg bg-[#EA580C]/12 dark:bg-[#232920] flex items-center justify-center shrink-0">
                  <Icon className="w-4.5 h-4.5 text-[#EA580C] dark:text-[#F97316]" />
                </div>
                {block.id === 'options' && (
                  <Bell
                    className={`w-3.5 h-3.5 ${
                      notifications.enabled
                        ? 'text-[#4A5D3F] dark:text-[#8AA678]'
                        : 'text-[#9BA296] dark:text-[#575E52]'
                    }`}
                  />
                )}
              </div>

              <div className="space-y-1">
                <div className="font-display text-[16px] font-bold leading-tight tracking-wide">
                  {block.title}
                </div>
                <p className="text-[10.5px] leading-snug text-[#5A6156] dark:text-[#9CA396]">
                  {block.sub}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Full-Width Bottom Tactical Unlock Card (Single Source, No Duplicate Footer) */}
      <button
        type="button"
        onClick={onOpenAccess}
        className="w-full rounded-xl border p-3.5 text-left flex items-center justify-between gap-3 bg-[#E5ECDC] dark:bg-[#1A2216] border-[#4A5D3F]/45 dark:border-[#647D55]/55 hover:border-[#EA580C] transition-colors cursor-pointer shrink-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#EA580C] text-white flex items-center justify-center shrink-0">
            {accessStatus === 'lifetime' ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="font-display text-[16px] font-bold leading-tight tracking-wide">
              {t.blocks.access.title}
            </div>
            <p className="text-[10px] leading-snug text-[#3D4737] dark:text-[#B9C2B3] line-clamp-2 mt-0.5">
              {accessSub}
            </p>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-[#4A5D3F] dark:text-[#8AA678] shrink-0" />
      </button>
    </div>
  );
}
