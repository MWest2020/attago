import { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Check,
  Copy,
  Dumbbell,
  Globe,
  ListChecks,
  Mail,
  Moon,
  Play,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Target,
  UserCheck,
} from 'lucide-react';
import {
  EXERCISE_CATALOG,
  MUSCLE_GROUP_LABELS,
  PARTNER_CONTACT,
  type MuscleGroupId,
} from '../config/workoutProgram';
import { ASSETS } from '../data/translations';
import type {
  BodyType,
  ExerciseAnimationId,
  FigureAppearance,
  Language,
  ThemeMode,
  VisualStyle,
} from '../types/calisthenics';
import { ExerciseAnimator } from './ExerciseAnimator';

interface LandingSiteProps {
  lang: Language;
  theme: ThemeMode;
  appearance: FigureAppearance;
  onLaunchApp: (screenIndex?: 0 | 1 | 2) => void;
  onOpenLibrary: () => void;
  onOpenAccess: () => void;
  onOpenFigureModal: () => void;
  onOpenOptions: () => void;
  onBodyTypeChange: (next: BodyType) => void;
  onVisualStyleChange?: (next: VisualStyle) => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
}

const HERO_DEMOS: {
  id: ExerciseAnimationId;
  label: { nl: string; en: string };
}[] = [
  { id: 'hip_back_mobility', label: { nl: 'Anti-Zitten', en: 'Anti-Sitting' } },
  { id: 'kettlebell_swing', label: { nl: 'Kettlebell Swing', en: 'Kettlebell Swing' } },
  { id: 'pushup_incline', label: { nl: 'Push-ups', en: 'Push-ups' } },
  { id: 'plank_core', label: { nl: 'Plank & Core', en: 'Plank & Core' } },
];

const GROUP_ORDER: MuscleGroupId[] = [
  'hips_mobility',
  'chest_push',
  'upper_back_pull',
  'core_stability',
  'shoulders_arms',
  'quads_legs',
  'glutes_hamstrings',
  'conditioning',
  'kettlebell_hinge',
  'kettlebell_squat_press',
];

export function LandingSite({
  lang,
  theme,
  appearance,
  onLaunchApp,
  onOpenLibrary,
  onOpenAccess,
  onOpenFigureModal,
  onOpenOptions,
  onBodyTypeChange,
  onVisualStyleChange,
  onToggleTheme,
  onToggleLang,
}: LandingSiteProps) {
  const isNl = lang === 'nl';
  const [heroDemo, setHeroDemo] = useState<ExerciseAnimationId>('hip_back_mobility');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(PARTNER_CONTACT.email).catch(() => {});
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  const screensOverview = isNl
    ? [
        {
          num: '01',
          title: 'Training',
          body: 'Een plan voor vandaag in een 5-daagse cyclus, met 30 oefeningen. Zoek een oefening op naam of spier, of druk op GO voor een begeleide workout met timer en korte houdingstips bij elke set.',
          cta: 'Open Training',
          idx: 0 as const,
        },
        {
          num: '02',
          title: 'Mijn Leven',
          body: 'Vijf duidelijke tegels: Mijn oefeningen, Training, Werk & zitten, Materiaal en Focus. Pas het automatische plan aan of stel zelf je lijst met oefeningen samen.',
          cta: 'Open Mijn Leven',
          idx: 1 as const,
        },
        {
          num: '03',
          title: 'Menu',
          body: 'Opties, licht of donker thema, Nederlands of Engels en de volledige versie. Alles overzichtelijk bij elkaar, zonder omwegen.',
          cta: 'Open Menu',
          idx: 2 as const,
        },
      ]
    : [
        {
          num: '01',
          title: 'Training',
          body: 'A plan for today in a 5-day cycle, with 30 exercises. Search any exercise by name or muscle, or tap GO for a guided workout with a timer and short form cues through every set.',
          cta: 'Open Training',
          idx: 0 as const,
        },
        {
          num: '02',
          title: 'My Life',
          body: 'Five clear tiles: My exercises, Training, Work & sitting, Equipment, and Focus. Adjust the automatic plan or build your own list of exercises.',
          cta: 'Open My Life',
          idx: 1 as const,
        },
        {
          num: '03',
          title: 'Menu',
          body: 'Options, light or dark theme, Dutch or English, and the full version. Everything in one calm place.',
          cta: 'Open Menu',
          idx: 2 as const,
        },
      ];

  const myLifeTiles = isNl
    ? [
        {
          id: 'training',
          icon: SlidersHorizontal,
          title: 'Training',
          sub: 'Niveau, intensiteit en duur',
        },
        {
          id: 'life',
          icon: Briefcase,
          title: 'Werk & zitten',
          sub: 'Kantoor, staand of onderweg',
        },
        {
          id: 'equipment',
          icon: Dumbbell,
          title: 'Materiaal',
          sub: 'Lichaamsgewicht of kettlebell',
        },
        {
          id: 'focus',
          icon: Target,
          title: 'Focus',
          sub: 'Houding, mobiliteit, core of conditie',
        },
      ]
    : [
        {
          id: 'training',
          icon: SlidersHorizontal,
          title: 'Training',
          sub: 'Level, intensity and duration',
        },
        {
          id: 'life',
          icon: Briefcase,
          title: 'Work & sitting',
          sub: 'Office, standing or driving',
        },
        {
          id: 'equipment',
          icon: Dumbbell,
          title: 'Equipment',
          sub: 'Bodyweight or kettlebell',
        },
        {
          id: 'focus',
          icon: Target,
          title: 'Focus',
          sub: 'Posture, mobility, core or stamina',
        },
      ];

  const privacyItems = isNl
    ? [
        'Geen account',
        'Geen reclame',
        'Geen tracking',
        'Jouw plan blijft op je apparaat',
      ]
    : [
        'No account',
        'No ads',
        'No tracking',
        'Your plan stays on your device',
      ];

  return (
    <div className="h-dvh w-full max-w-full overflow-y-auto overflow-x-hidden scroll-smooth bg-[#F4F5F0] dark:bg-[#0B0C0A] text-[#141712] dark:text-[#F3F4F0]">
      {/* Strict 3-Zone Sticky Header */}
      <header className="sticky top-0 z-30 h-16 border-b border-black/10 dark:border-white/[0.08] bg-[#F4F5F0]/90 dark:bg-[#0B0C0A]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-6">
          <a
            href="#top"
            className="font-display text-xl sm:text-2xl font-bold tracking-[0.09em] whitespace-nowrap shrink-0"
          >
            ATTAGO
          </a>

          <nav
            aria-label="Website navigation"
            className="hidden md:flex items-center gap-7 text-xs font-semibold text-[#474F43] dark:text-[#A9B0A4]"
          >
            <a
              href="#screens"
              className="hover:text-[#141712] dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {isNl ? '3 Schermen' : '3 Screens'}
            </a>
            <a
              href="#your-plan"
              className="hover:text-[#141712] dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {isNl ? 'Jouw plan' : 'Your plan'}
            </a>
            <a
              href="#catalog"
              className="hover:text-[#141712] dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {isNl ? '30 Oefeningen' : '30 Exercises'}
            </a>
            <a
              href="#pricing"
              className="hover:text-[#141712] dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {isNl ? '€1 Eenmalig' : '€1 Once'}
            </a>
            <a
              href="#partners"
              className="hover:text-[#141712] dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {isNl ? 'Gezocht' : 'Partners'}
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onLaunchApp(0)}
            className="h-10 px-3.5 sm:px-5 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold tracking-wide flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>{isNl ? 'Open Live App' : 'Open Live App'}</span>
          </button>
        </div>
      </header>

      {/* HERO SECTION — Rugged Workbench Backdrop + Live Interactive Athlete */}
      <section
        id="top"
        className="relative overflow-hidden border-b border-black/10 dark:border-white/[0.08]"
      >
        <img
          src={ASSETS.workbenchBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#F4F5F0]/88 via-[#F4F5F0]/82 to-[#F4F5F0] dark:from-[#0B0C0A]/78 dark:via-[#0B0C0A]/72 dark:to-[#0B0C0A] pointer-events-none"
        />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-6 min-w-0 space-y-5 sm:space-y-6">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A5D3F] dark:text-[#8AA678]">
              {isNl
                ? 'BROWSER · ANDROID KOMT NAAR GOOGLE PLAY'
                : 'BROWSER · ANDROID COMING TO GOOGLE PLAY'}
            </div>

            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight leading-[0.98] break-words">
              {isNl ? (
                <>
                  STERK ZONDER SPORTSCHOOL.
                  <span className="block text-[#EA580C]">
                    €1 VOOR HET LEVEN.
                  </span>
                </>
              ) : (
                <>
                  STRONG WITHOUT A GYM.
                  <span className="block text-[#EA580C]">€1 FOR LIFE.</span>
                </>
              )}
            </h1>

            <p className="text-base sm:text-lg text-[#384034] dark:text-[#CFD5CA] leading-relaxed max-w-xl">
              {isNl
                ? 'Een dagelijkse workout die past bij jouw leven, met lichaamsgewicht of kettlebell. Volg het automatische 5-daagse plan of maak je eigen lijst. Elke oefening zie je als geanimeerde figuur, echte videoclip of 3D-atleet.'
                : 'A daily workout that fits your life, with bodyweight or a kettlebell. Follow the automatic 5-day plan or build your own list. Every exercise is shown as an animated figure, a real video clip, or a 3D athlete.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onLaunchApp(0)}
                className="h-12 px-5 sm:px-6 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white font-display text-lg font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-colors shadow-lg"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{isNl ? 'START LIVE APP' : 'LAUNCH LIVE APP'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenLibrary}
                className="h-12 px-4 sm:px-5 rounded-lg bg-white/85 dark:bg-[#161A14]/90 hover:border-[#EA580C]/60 border border-black/15 dark:border-white/15 text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Dumbbell className="w-4 h-4 text-[#4A5D3F] dark:text-[#8AA678] shrink-0" />
                <span>
                  {isNl ? 'Bekijk alle 30 oefeningen' : 'Browse all 30 exercises'}
                </span>
              </button>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-1.5 text-xs font-medium text-[#525A4D] dark:text-[#9CA396]">
              <span>{isNl ? '7 dagen gratis proberen' : '7 days free'}</span>
              <span aria-hidden="true">·</span>
              <span>{isNl ? 'Geen abonnement' : 'No subscription'}</span>
              <span aria-hidden="true">·</span>
              <span>{isNl ? 'NL & Engels' : 'Dutch & English'}</span>
            </div>
          </div>

          {/* Interactive Live Athlete Preview Card */}
          <div className="lg:col-span-6 min-w-0">
            <div className="rounded-2xl bg-white/95 dark:bg-[#131611]/95 border border-black/12 dark:border-white/12 p-3.5 sm:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.28)] space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4A5D3F] dark:text-[#8AA678]">
                    {isNl ? 'Zo ziet een oefening eruit' : 'See an exercise'}
                  </div>
                  <div className="font-display text-xl font-bold tracking-wide leading-tight mt-0.5">
                    {isNl
                      ? 'Figuur, videoclip of 3D — 8 atleten, man en vrouw'
                      : 'Figure, video clip or 3D — 8 athletes, men and women'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {HERO_DEMOS.map((demo) => {
                  const active = heroDemo === demo.id;
                  return (
                    <button
                      key={demo.id}
                      type="button"
                      onClick={() => setHeroDemo(demo.id)}
                      className={`h-8 px-2 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer truncate ${
                        active
                          ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
                          : 'bg-[#F4F5F0] dark:bg-[#191D16] border-black/10 dark:border-white/10 text-[#4C5347] dark:text-[#A9B0A4] hover:border-[#EA580C]/60'
                      }`}
                    >
                      {demo.label[lang]}
                    </button>
                  );
                })}
              </div>

              <ExerciseAnimator
                animationId={heroDemo}
                appearance={appearance}
                lang={lang}
                showControls
                onBodyTypeChange={onBodyTypeChange}
                onVisualStyleChange={onVisualStyleChange}
                onOpenColorPicker={onOpenFigureModal}
              />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: THREE CLEAR SCREENS */}
      <section
        id="screens"
        className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-8 sm:space-y-10"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A5D3F] dark:text-[#8AA678]">
              {isNl ? 'HOE DE APP WERKT' : 'HOW THE APP WORKS'}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide">
              {isNl ? 'DRIE DUIDELIJKE SCHERMEN.' : 'THREE CLEAR SCREENS.'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onLaunchApp(0)}
            className="text-xs font-bold text-[#EA580C] hover:underline flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <span>
              {isNl ? 'Probeer alle 3 schermen live' : 'Try all 3 screens live'}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {screensOverview.map((card) => (
            <div
              key={card.num}
              className="rounded-2xl bg-white dark:bg-[#131611] border border-black/10 dark:border-white/[0.09] p-5 sm:p-6 flex flex-col justify-between gap-6 min-w-0"
            >
              <div className="space-y-3">
                <div className="font-mono text-sm font-bold text-[#EA580C]">
                  {card.num}
                </div>
                <h3 className="font-display text-2xl font-bold tracking-wide">
                  {card.title}
                </h3>
                <p className="text-sm text-[#4A5246] dark:text-[#B4BCB0] leading-relaxed">
                  {card.body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLaunchApp(card.idx)}
                className="h-10 px-4 rounded-lg bg-[#E9EDE3] dark:bg-[#1C2119] hover:bg-[#4A5D3F] hover:text-white text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>{card.cta}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: YOUR PLAN, YOUR EXERCISES — MY LIFE TILES + CUSTOM LIST + SEARCH */}
      <section
        id="your-plan"
        className="border-t border-black/10 dark:border-white/[0.08] bg-white/60 dark:bg-[#10130E]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Five My Life Tiles Visual */}
          <div className="lg:col-span-6 min-w-0">
            <div className="rounded-2xl bg-[#F4F5F0] dark:bg-[#131611] border border-black/10 dark:border-white/[0.09] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-black/10 dark:border-white/[0.08] pb-2.5">
                <span className="font-display text-lg font-bold tracking-wide">
                  {isNl ? 'Mijn Leven' : 'My Life'}
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4A5D3F] dark:text-[#8AA678]">
                  {isNl ? '5 tegels' : '5 tiles'}
                </span>
              </div>

              {/* Primary wide tile: Mijn oefeningen / My exercises */}
              <div className="rounded-xl bg-white dark:bg-[#171B15] border border-[#EA580C]/40 p-3.5 flex items-center gap-3">
                <span className="w-10 h-10 rounded-lg bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                  <ListChecks className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-lg font-bold leading-tight tracking-wide">
                    {isNl ? 'Mijn oefeningen' : 'My exercises'}
                  </div>
                  <div className="text-xs text-[#5A6156] dark:text-[#9CA396] leading-snug mt-0.5">
                    {isNl
                      ? 'Eigen lijst maken of terug naar automatisch'
                      : 'Build your own list or return to automatic'}
                  </div>
                </div>
              </div>

              {/* 2x2 grid for the other 4 tiles */}
              <div className="grid grid-cols-2 gap-2.5">
                {myLifeTiles.map(({ id, icon: Icon, title, sub }) => (
                  <div
                    key={id}
                    className="rounded-xl bg-white dark:bg-[#171B15] border border-black/10 dark:border-white/[0.08] p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 min-w-0"
                  >
                    <span className="w-9 h-9 rounded-lg bg-[#EA580C]/12 dark:bg-[#232920] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#EA580C] dark:text-[#F97316]" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-display text-base sm:text-lg font-bold leading-tight tracking-wide break-words">
                        {title}
                      </div>
                      <div className="text-xs leading-snug text-[#5A6156] dark:text-[#9CA396]">
                        {sub}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Plain-language explanation */}
          <div className="lg:col-span-6 min-w-0 space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A5D3F] dark:text-[#8AA678]">
                {isNl ? 'AUTOMATISCH OF HELEMAAL ZELF' : 'AUTOMATIC OR ALL YOURS'}
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide">
                {isNl ? 'Jouw plan, jouw oefeningen' : 'Your plan, your exercises'}
              </h2>
            </div>

            <div className="space-y-4 text-sm sm:text-base text-[#3E463A] dark:text-[#C5CCC0] leading-relaxed">
              <p>
                {isNl
                  ? 'In Mijn Leven stel je in een paar tikken je training, werk en zittijd, materiaal en focus in. De app maakt daar automatisch je plan voor vandaag van.'
                  : 'In My Life you set your training, work and sitting time, equipment, and focus in a few taps. The app builds your plan for today automatically.'}
              </p>

              <p>
                {isNl
                  ? 'Wil je zelf kiezen? Open Mijn oefeningen en maak je eigen lijst. Voeg oefeningen toe, vervang ze, zet ze in een andere volgorde, haal weg wat niet past en kies zelf het aantal sets en herhalingen of seconden. Je kunt op elk moment terug naar het automatische plan.'
                  : 'Want to pick your own? Open My exercises to build your own list. Add, replace, reorder, or remove exercises, and set the sets and reps or seconds yourself. You can go back to the automatic plan at any time.'}
              </p>
            </div>

            <div className="rounded-xl bg-[#F4F5F0] dark:bg-[#161914] border border-black/10 dark:border-white/[0.08] p-4 flex items-start gap-3">
              <span className="w-9 h-9 rounded-lg bg-[#4A5D3F]/15 dark:bg-[#232C1E] flex items-center justify-center shrink-0 mt-0.5">
                <Search className="w-4 h-4 text-[#4A5D3F] dark:text-[#8AA678]" />
              </span>
              <p className="text-xs sm:text-sm text-[#3E463A] dark:text-[#C5CCC0] leading-relaxed">
                {isNl
                  ? 'Zoek direct in alle 30 oefeningen op naam of spiergroep. Elke oefening toont de gebruikte spieren, met keuze uit een geanimeerde figuur, echte videoclips van 8 atleten (man en vrouw) of een 3D-atleet.'
                  : 'Search all 30 exercises by name or muscle group. Every exercise shows the muscles used, with a choice of an animated figure, real video clips of 8 athletes (men and women), or a 3D athlete.'}
              </p>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => onLaunchApp(1)}
                className="h-11 px-5 rounded-lg bg-[#4A5D3F] hover:bg-[#3F5036] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <span>{isNl ? 'Open Mijn Leven' : 'Open My Life'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: 30 EXERCISES (10 MUSCLE GROUPS x 3) — SYNCED WITH CONFIG */}
      <section
        id="catalog"
        className="border-y border-black/10 dark:border-white/[0.08] bg-[#ECEFE7]/60 dark:bg-[#0F120D]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A5D3F] dark:text-[#8AA678]">
                {isNl
                  ? '3 OEFENINGEN PER SPIERGROEP · 5-DAAGSE CYCLUS'
                  : '3 EXERCISES PER MUSCLE GROUP · 5-DAY CYCLE'}
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide">
                {isNl
                  ? '30 OEFENINGEN · CALISTHENICS & KETTLEBELL'
                  : '30 EXERCISES · CALISTHENICS & KETTLEBELL'}
              </h2>
              <p className="text-sm text-[#4A5246] dark:text-[#B4BCB0] leading-relaxed">
                {isNl
                  ? 'Inclusief gebruikte spieren, korte houdingstips en videoclips voor 8 verschillende atleten.'
                  : 'With muscles used, short form cues, and video clips for 8 different athletes.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLibrary}
              className="h-10 px-4 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>
                {isNl ? 'Bekijk alle oefeningen' : 'Browse all exercises'}
              </span>
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {GROUP_ORDER.map((groupId) => {
              const items = EXERCISE_CATALOG.filter(
                (ex) => ex.muscleGroup === groupId
              );
              return (
                <div
                  key={groupId}
                  className="rounded-xl bg-white dark:bg-[#151813] border border-black/10 dark:border-white/[0.08] p-4 space-y-2.5 min-w-0"
                >
                  <div className="font-display text-base font-bold tracking-wide text-[#4A5D3F] dark:text-[#8AA678] leading-tight">
                    {MUSCLE_GROUP_LABELS[groupId][lang]}
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#384034] dark:text-[#C8CEC2]">
                    {items.map((item) => (
                      <li key={item.id} className="leading-snug">
                        · {item.title[lang]}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: PRIVACY STRIP */}
      <section
        aria-label={isNl ? 'Privacy' : 'Privacy'}
        className="border-b border-black/10 dark:border-white/[0.08] bg-white dark:bg-[#121510]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-[#4A5D3F]/15 dark:bg-[#232C1E] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#4A5D3F] dark:text-[#8AA678]" />
            </span>
            <div className="min-w-0">
              <div className="font-display text-xl font-bold tracking-wide leading-tight">
                {isNl ? 'Jouw data blijft van jou.' : 'Your data stays yours.'}
              </div>
              <p className="text-xs sm:text-sm text-[#4A5246] dark:text-[#B4BCB0]">
                {isNl
                  ? 'Geen account, geen reclame, geen tracking. Je plan blijft op je eigen apparaat.'
                  : 'No account, no ads, no tracking. Your plan stays on your device.'}
              </p>
            </div>
          </div>

          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[#384034] dark:text-[#CFD5CA]">
            {privacyItems.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#4A5D3F] dark:text-[#8AA678] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* SECTION 6: €1 ONE-TIME PRICING */}
      <section
        id="pricing"
        className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20"
      >
        <div className="rounded-2xl bg-[#E6EDD9] dark:bg-[#161E13] border border-[#4A5D3F]/40 dark:border-[#647D55]/45 p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 min-w-0 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#35472B] dark:text-[#9AB887]">
              {isNl
                ? 'EERLIJKE PRIJS · GEEN ABONNEMENT'
                : 'FAIR PRICE · NO SUBSCRIPTION'}
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-wide leading-none break-words">
              {isNl
                ? '7 DAGEN GRATIS. DAARNA EENMALIG €1.'
                : '7 DAYS FREE. THEN €1 ONCE.'}
            </h2>
            <p className="text-sm sm:text-base text-[#2F3B28] dark:text-[#CDD5C7] leading-relaxed">
              {isNl
                ? 'Probeer Attago 7 dagen gratis. Daarna ontgrendel je de volledige versie eenmalig voor €1, zonder abonnement. De Android-app komt naar Google Play.'
                : 'Try Attago free for 7 days. Then a one-time €1 purchase unlocks the full version, with no subscription. The Android app is coming to Google Play.'}
            </p>
          </div>

          <div className="lg:col-span-5 min-w-0 flex flex-col sm:flex-row lg:flex-col gap-3">
            <button
              type="button"
              onClick={onOpenAccess}
              className="h-12 px-5 sm:px-6 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white font-display text-lg font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Sparkles className="w-5 h-5 shrink-0" />
              <span>{isNl ? '7 DAGEN GRATIS / €1 UNLOCK' : '7 DAYS FREE / €1 UNLOCK'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenOptions}
              className="h-11 px-5 rounded-lg bg-white/85 dark:bg-[#10130E] border border-black/15 dark:border-white/15 text-xs font-semibold cursor-pointer hover:border-[#EA580C]/60 transition-colors"
            >
              {isNl ? 'Geef beta-feedback' : 'Share beta feedback'}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 7: PARTNERS WANTED -> mark@westerweel.work */}
      <section
        id="partners"
        className="border-t border-black/10 dark:border-white/[0.08] bg-[#ECEFE7]/60 dark:bg-[#0F120D]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-6">
          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-white dark:bg-[#151813] border border-black/10 dark:border-white/[0.08] p-5 sm:p-6 space-y-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#EA580C]/12 dark:bg-[#232920] flex items-center justify-center">
                <UserCheck className="w-5 h-5 text-[#EA580C]" />
              </div>
              <h3 className="font-display text-2xl font-bold tracking-wide">
                {isNl
                  ? 'Gezocht: Trainers & Instagram Profielen'
                  : 'Wanted: Trainers & Instagram Profiles'}
              </h3>
              <p className="text-sm text-[#4A5246] dark:text-[#B4BCB0] leading-relaxed">
                {isNl
                  ? 'Ben je calisthenics-trainer of sportfysio en wil je binnenkort met jouw profiel en persoonlijke techniek-reviews in de app staan? Stuur een bericht.'
                  : 'Are you a calisthenics coach or sports physio interested in featuring your profile and form reviews inside the app? Send us a message.'}
              </p>
              <a
                href={PARTNER_CONTACT.mailtoTrainers}
                className="inline-flex items-center gap-2 text-xs font-bold text-[#EA580C] hover:underline break-all"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>{PARTNER_CONTACT.email}</span>
              </a>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#151813] border border-black/10 dark:border-white/[0.08] p-5 sm:p-6 space-y-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#EA580C]/12 dark:bg-[#232920] flex items-center justify-center">
                <ShoppingBag className="w-5 h-5 text-[#EA580C]" />
              </div>
              <h3 className="font-display text-2xl font-bold tracking-wide">
                {isNl
                  ? 'Gezocht: Approved Gear Partners'
                  : 'Wanted: Approved Gear Partners'}
              </h3>
              <p className="text-sm text-[#4A5246] dark:text-[#B4BCB0] leading-relaxed">
                {isNl
                  ? 'We testen binnenkort onze eerste selectie ringen, mobiliteitsbanden, polsbandages en kettlebells. Tips of samenwerken?'
                  : 'We are curating our first lineup of tested wood rings, mobility bands, wrist wraps, and kettlebells. Tips or partnership ideas?'}
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={PARTNER_CONTACT.mailtoGear}
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#EA580C] hover:underline break-all"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>{PARTNER_CONTACT.email}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D3F] dark:text-[#8AA678] hover:underline cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>{isNl ? 'Gekopieerd' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>{isNl ? 'Kopieer e-mail' : 'Copy email'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CLEAN FOOTER */}
      <footer className="border-t border-black/10 dark:border-white/[0.08] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#596154] dark:text-[#939A8E]">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <span className="font-display text-base font-bold tracking-wider text-[#141712] dark:text-[#F3F4F0]">
              ATTAGO
            </span>
            <span>
              {isNl
                ? 'Let op: geen medisch advies. Gebruik op eigen risico.'
                : 'Note: not medical advice. Use at your own risk.'}
            </span>
            <a
              href="/privacy"
              className="font-semibold text-[#141712] dark:text-[#F3F4F0] hover:text-[#EA580C] hover:underline transition-colors"
            >
              {isNl ? 'Privacy' : 'Privacy'}
            </a>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              className="h-8 px-2.5 rounded-md border border-black/10 dark:border-white/10 hover:border-[#EA580C]/60 flex items-center gap-1.5 cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>{isNl ? 'Licht' : 'Light'}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#4A5D3F]" />
                  <span>{isNl ? 'Donker' : 'Dark'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onToggleLang}
              className="h-8 px-2.5 rounded-md border border-black/10 dark:border-white/10 hover:border-[#EA580C]/60 flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang.toUpperCase()}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
