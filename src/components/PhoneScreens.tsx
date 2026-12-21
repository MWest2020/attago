import {
  ArrowRight,
  Bell,
  Dumbbell,
  List,
  Play,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  OUTFIT_COLORS,
  PHENOTYPES,
  UI_COPY,
  getAvatarPortrait,
} from '../data/translations';
import type {
  AccessStatus,
  ExerciseItem,
  FigureAppearance,
  Language,
  NotificationPrefs,
  ThemeMode,
  UserProfile,
} from '../types/calisthenics';
import { useRecoloredStudioImage } from '../utils/recolorStudioImage';
import { ExerciseAnimator } from './ExerciseAnimator';

/* ============================================================================
 * SCREEN 1 — HERO ANIMATION + EXERCISES DRAWER TRIGGER + GO
 * ========================================================================== */
interface DailyPlanScreenProps {
  exercises: ExerciseItem[];
  profile: UserProfile;
  lang: Language;
  figureNotifVisit: number | null;
  paused?: boolean;
  onSelectExerciseFullscreen: (exerciseId: string) => void;
  onOpenExercisesDrawer: () => void;
  onStartWorkoutFullscreen: () => void;
  onOpenFigureModal: () => void;
  onDismissFigureNotif: () => void;
}

export function DailyPlanScreen({
  exercises,
  profile,
  lang,
  figureNotifVisit,
  paused = false,
  onSelectExerciseFullscreen,
  onOpenExercisesDrawer,
  onStartWorkoutFullscreen,
  onOpenFigureModal,
  onDismissFigureNotif,
}: DailyPlanScreenProps) {
  const t = UI_COPY[lang].screen1;
  const previewExercise =
    profile.equipment === 'kettlebell' && exercises[1]
      ? exercises[1]
      : exercises[0];
  const activePhenotype = profile.appearance.phenotype ?? 'europe';
  const avatarPortrait = getAvatarPortrait(profile.appearance);
  const liveAvatarSrc = useRecoloredStudioImage(
    avatarPortrait.src,
    profile.appearance.skinTone,
    profile.appearance.outfitColor,
    1.15,
    true,
    PHENOTYPES[activePhenotype].defaultSkin
  );

  return (
    <div className="flex flex-col h-full min-h-0 px-3 pb-2.5 pt-2 gap-2">
      {/* First 3 Loads: Dismissible Avatar Customization Hint */}
      {figureNotifVisit !== null && (
        <div className="rounded-xl bg-[#FDF2EC] dark:bg-[#1E1712] border border-[#EA580C]/45 px-2.5 py-1.5 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFigureModal}
            className="flex items-center gap-2 min-w-0 text-left cursor-pointer flex-1"
          >
            <img
              src={liveAvatarSrc}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className={`w-6 h-6 rounded-full object-cover ring-1 ring-[#EA580C]/70 shrink-0 ${avatarPortrait.posClass}`}
            />
            <span className="text-[10.5px] font-semibold text-[#3B2618] dark:text-[#F1E7DF] truncate">
              {t.figureNotifTitle(figureNotifVisit)}
            </span>
          </button>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onOpenFigureModal}
              className="px-2 py-1 rounded-md bg-[#EA580C] hover:bg-[#F97316] text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
            >
              {t.figureNotifCta}
            </button>
            <button
              type="button"
              onClick={onDismissFigureNotif}
              aria-label="Dismiss"
              className="w-6 h-6 rounded-md hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center text-[#6A574B] dark:text-[#A89E96] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Dominant Full-Height Exercise Animation Stage */}
      {previewExercise && (
        <div
          onClick={() =>
            onSelectExerciseFullscreen(previewExercise.id)
          }
          className="relative flex-1 min-h-0 rounded-xl overflow-hidden border border-black/10 dark:border-white/[0.08] cursor-pointer flex flex-col"
        >
          <ExerciseAnimator
            animationId={previewExercise.animationId}
            appearance={profile.appearance}
            lang={lang}
            fillContainer
            paused={paused}
          />
        </div>
      )}

      {/* Clean 2-Button Action Strip: Exercises (Left Drawer) + GO */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenExercisesDrawer}
          className="h-12 px-3.5 rounded-xl bg-white dark:bg-[#171A15] hover:border-[#EA580C]/60 border border-black/12 dark:border-white/12 text-[#141712] dark:text-[#F3F4F0] text-xs font-bold tracking-wide flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
        >
          <List className="w-4 h-4 text-[#4A5D3F] dark:text-[#8AA678]" />
          <span>{t.exercisesBtn}</span>
          <span className="font-mono text-[10.5px] tabular-nums px-1.5 py-0.5 rounded bg-black/[0.06] dark:bg-white/[0.08] text-[#4C5347] dark:text-[#B8BFB3]">
            {exercises.length}
          </span>
        </button>

        <button
          type="button"
          onClick={onStartWorkoutFullscreen}
          className="flex-1 h-12 rounded-xl bg-[#EA580C] hover:bg-[#F97316] active:scale-[0.98] text-white font-display text-2xl font-bold tracking-[0.12em] transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
        >
          <Play className="w-4.5 h-4.5 fill-current" />
          <span>{t.startBtn}</span>
        </button>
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
  appearance: FigureAppearance;
  accessStatus: AccessStatus;
  notifications: NotificationPrefs;
  hideHeader?: boolean;
  onOpenFigureModal: () => void;
  onOpenPros: () => void;
  onOpenGear: () => void;
  onOpenAllDemos: () => void;
  onOpenAccess: () => void;
  onOpenOptions: () => void;
}

export function MenuBlocksScreen({
  lang,
  theme,
  appearance,
  accessStatus,
  notifications,
  hideHeader = false,
  onOpenFigureModal,
  onOpenPros,
  onOpenGear,
  onOpenAllDemos,
  onOpenAccess,
  onOpenOptions,
}: MenuBlocksScreenProps) {
  const t = UI_COPY[lang].screen3;
  const m = UI_COPY[lang].modals;
  const activePhenotype = appearance.phenotype ?? 'europe';
  const avatarPortrait = getAvatarPortrait(appearance);
  const liveAvatarSrc = useRecoloredStudioImage(
    avatarPortrait.src,
    appearance.skinTone,
    appearance.outfitColor,
    1.15,
    true,
    PHENOTYPES[activePhenotype].defaultSkin
  );
  const phenotypeLabel =
    PHENOTYPES[activePhenotype]?.label[lang] ?? PHENOTYPES.europe.label[lang];
  const outfitLabel = OUTFIT_COLORS[appearance.outfitColor].label[lang];
  const genderLabel = appearance.bodyType === 'female' ? m.female : m.male;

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
    <div className="flex flex-col h-full min-h-0 px-3.5 pb-2 pt-2 justify-between gap-2">
      {/* Header */}
      {!hideHeader && (
        <div className="border-b border-black/10 dark:border-white/[0.08] pb-1.5 shrink-0">
          <h2 className="font-display text-[19px] leading-none font-bold tracking-wide">
            {t.title}
          </h2>
          <p className="text-[10.5px] text-[#5E655A] dark:text-[#989F92] mt-0.5">
            {t.subtitle}
          </p>
        </div>
      )}

      {/* Direct Avatar & Phenotype Customizer Card */}
      <button
        type="button"
        onClick={onOpenFigureModal}
        className="w-full rounded-xl border p-2.5 text-left flex items-center justify-between gap-3 bg-white dark:bg-[#161914] border-black/10 dark:border-white/[0.09] hover:border-[#EA580C]/70 transition-colors cursor-pointer shrink-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={liveAvatarSrc}
            alt={m.figureTitle}
            referrerPolicy="no-referrer"
            className={`w-11 h-11 rounded-full object-cover ring-2 ring-[#EA580C]/75 shrink-0 ${avatarPortrait.posClass}`}
          />
          <div className="min-w-0">
            <div className="font-display text-[16px] font-bold leading-tight tracking-wide truncate">
              {lang === 'nl' ? 'Avatar aanpassen' : 'Customize Avatar'}
            </div>
            <p className="text-[10.5px] text-[#5A6156] dark:text-[#9CA396] truncate mt-0.5">
              {genderLabel} · {phenotypeLabel} · {outfitLabel}
            </p>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-[#EA580C] shrink-0" />
      </button>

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
