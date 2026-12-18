import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Dumbbell,
  Globe,
  Mail,
  Moon,
  Play,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Sun,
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
  AccessStatus,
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
  accessStatus: AccessStatus;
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
  accessStatus,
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
          title: 'Jouw Dagelijks Plan',
          body: 'Direct een 5-daags weekschema op basis van jouw leven. Tik op een oefening en de geanimeerde uitvoering vult direct je hele scherm.',
          cta: 'Open Scherm 1',
          idx: 0 as const,
        },
        {
          num: '02',
          title: 'Klopt Mijn Leven Nog?',
          body: 'Stel intensiteit, duur, zittijd en doelen bij met sliders. Kies met één tik tussen alleen lichaamsgewicht of een + Kettlebell plan.',
          cta: 'Open Scherm 2',
          idx: 1 as const,
        },
        {
          num: '03',
          title: 'Menu & App Opties',
          body: 'Geen rommel of scrollen: alle 30 oefeningen, risico-check, notificaties, Light/Dark mode, taal en €1 lifetime unlock netjes op één plek.',
          cta: 'Open Scherm 3',
          idx: 2 as const,
        },
      ]
    : [
        {
          num: '01',
          title: 'Your Daily Plan',
          body: 'A structured 5-day training cycle built around your daily routine. Tap any exercise to launch the full-screen animated athlete demo.',
          cta: 'Open Screen 1',
          idx: 0 as const,
        },
        {
          num: '02',
          title: 'Still Fit Your Life?',
          body: 'Dial in intensity, duration, sitting load, and focus targets with quick sliders. Switch cleanly between bodyweight and + Kettlebell.',
          cta: 'Open Screen 2',
          idx: 1 as const,
        },
        {
          num: '03',
          title: 'Menu & App Options',
          body: 'Zero clutter, zero scrolling: all 30 exercises, risk check, notifications, Light/Dark mode, language, and €1 lifetime unlock.',
          cta: 'Open Screen 3',
          idx: 2 as const,
        },
      ];

  return (
    <div className="h-dvh w-screen overflow-y-auto scroll-smooth bg-[#F4F5F0] dark:bg-[#0B0C0A] text-[#141712] dark:text-[#F3F4F0]">
      {/* Strict 3-Zone Sticky Header */}
      <header className="sticky top-0 z-30 h-16 border-b border-black/10 dark:border-white/[0.08] bg-[#F4F5F0]/90 dark:bg-[#0B0C0A]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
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
              href="#catalog"
              className="hover:text-[#141712] dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {isNl ? '30 Oefeningen' : '30 Exercises'}
            </a>
            <a
              href="#pricing"
              className="hover:text-[#141712] dark:hover:text-white transition-colors whitespace-nowrap"
            >
              {isNl ? '€1 Lifetime' : '€1 Lifetime'}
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
            className="h-10 px-4 sm:px-5 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold tracking-wide flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Smartphone className="w-4 h-4" />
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

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4A5D3F] dark:text-[#8AA678]">
              {isNl
                ? 'GOOGLE PLAY · APP STORE · BROWSER · BETA'
                : 'GOOGLE PLAY · APP STORE · BROWSER · BETA'}
            </div>

            <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight leading-[0.96]">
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
                ? 'Militair geïnspireerde calisthenics en kettlebell-schema’s afgestemd op jouw werk, zittijd en belastbaarheid. Drie strakke schermen, 0 scrollen, en beeldvullende animaties die elke oefening voordoen.'
                : 'Military-inspired calisthenics and kettlebell plans tailored to your work, sitting hours, and recovery. Three crisp screens, zero scrolling, and full-screen animated demonstrations.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onLaunchApp(0)}
                className="h-12 px-6 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white font-display text-lg font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-colors shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isNl ? 'START LIVE APP' : 'LAUNCH LIVE APP'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenLibrary}
                className="h-12 px-5 rounded-lg bg-white/85 dark:bg-[#161A14]/90 hover:border-[#EA580C]/60 border border-black/15 dark:border-white/15 text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Dumbbell className="w-4 h-4 text-[#4A5D3F] dark:text-[#8AA678]" />
                <span>
                  {isNl ? 'Bekijk alle 30 oefeningen' : 'Browse all 30 exercises'}
                </span>
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#525A4D] dark:text-[#9CA396]">
              <span>{isNl ? '7 dagen gratis proberen' : '7-day free trial'}</span>
              <span>·</span>
              <span>{isNl ? 'Geen abonnement' : 'Zero subscriptions'}</span>
              <span>·</span>
              <span>{isNl ? 'NL & Engels' : 'Dutch & English'}</span>
            </div>
          </div>

          {/* Interactive Live Athlete Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-white/95 dark:bg-[#131611]/95 border border-black/12 dark:border-white/12 p-4 sm:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.28)] space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#4A5D3F] dark:text-[#8AA678]">
                    {isNl ? 'LIVE ANIMATIE ENGINE' : 'LIVE ANIMATION ENGINE'}
                  </div>
                  <div className="font-display text-xl font-bold tracking-wide">
                    {isNl
                      ? 'Aanpasbare atleet (Man/Vrouw & kleuren)'
                      : 'Customizable athlete (Male/Female & colors)'}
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

      {/* SECTION 2: 3 SCREENS, ZERO SCROLLING */}
      <section
        id="screens"
        className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A5D3F] dark:text-[#8AA678]">
              {isNl ? 'ONTWORPEN VOOR DIRECT GEBRUIK' : 'BUILT FOR ZERO FRICTION'}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide">
              {isNl
                ? 'DRIE SCHERMEN. NUL SCROLLEN.'
                : 'THREE SCREENS. ZERO SCROLLING.'}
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
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {screensOverview.map((card) => (
            <div
              key={card.num}
              className="rounded-2xl bg-white dark:bg-[#131611] border border-black/10 dark:border-white/[0.09] p-6 flex flex-col justify-between gap-6"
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
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: 30 EXERCISES (10 MUSCLE GROUPS x 3) — SYNCED WITH GIT CONFIG */}
      <section
        id="catalog"
        className="border-y border-black/10 dark:border-white/[0.08] bg-[#ECEFE7]/60 dark:bg-[#0F120D]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4A5D3F] dark:text-[#8AA678]">
                {isNl
                  ? '3 OEFENINGEN PER SPIERGROEP · 5-DAAGS SCHEMA'
                  : '3 EXERCISES PER MUSCLE GROUP · 5-DAY SPLIT'}
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide">
                {isNl
                  ? '30 OEFENINGEN · CALISTHENICS & KETTLEBELL'
                  : '30 EXERCISES · CALISTHENICS & KETTLEBELL'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenLibrary}
              className="h-10 px-4 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {isNl ? 'Bekijk volledig scherm' : 'Watch full screen'}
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
                  className="rounded-xl bg-white dark:bg-[#151813] border border-black/10 dark:border-white/[0.08] p-4 space-y-2.5"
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

      {/* SECTION 4: €1 LIFETIME PRICING */}
      <section
        id="pricing"
        className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20"
      >
        <div className="rounded-2xl bg-[#E6EDD9] dark:bg-[#161E13] border border-[#4A5D3F]/40 dark:border-[#647D55]/45 p-7 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#35472B] dark:text-[#9AB887]">
              {isNl
                ? 'EERLIJKE PRIJS · GEEN ABONNEMENTEN'
                : 'FAIR PRICING · ZERO SUBSCRIPTIONS'}
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-wide leading-none">
              {isNl
                ? '7 DAGEN GRATIS. DAARNA €1 VOOR HET LEVEN.'
                : '7 DAYS FREE. THEN €1 FOR LIFE.'}
            </h2>
            <p className="text-sm sm:text-base text-[#2F3B28] dark:text-[#CDD5C7] leading-relaxed">
              {isNl
                ? 'Beschikbaar op Google Play, Apple App Store en direct in de browser. Geen maandelijkse kosten, geen verborgen upsells — gewoon duurzaam sterker worden.'
                : 'Available on Google Play, Apple App Store, and right in your browser. No monthly fees, no hidden upsells — just steady bodyweight and kettlebell progress.'}
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
            <button
              type="button"
              onClick={onOpenAccess}
              className="h-12 px-6 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white font-display text-lg font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {accessStatus === 'lifetime' ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
              <span>
                {accessStatus === 'lifetime'
                  ? isNl
                    ? 'LIFETIME ACTIEF'
                    : 'LIFETIME ACTIVE'
                  : isNl
                    ? 'START 7 DAGEN GRATIS / €1 UNLOCK'
                    : 'START 7-DAY TRIAL / €1 UNLOCK'}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenOptions}
              className="h-11 px-5 rounded-lg bg-white/85 dark:bg-[#10130E] border border-black/15 dark:border-white/15 text-xs font-semibold cursor-pointer hover:border-[#EA580C]/60 transition-colors"
            >
              {isNl
                ? 'Geef beta-feedback'
                : 'Share beta feedback'}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 5: PARTNERS WANTED -> mark@westerweel.work */}
      <section
        id="partners"
        className="border-t border-black/10 dark:border-white/[0.08] bg-[#ECEFE7]/60 dark:bg-[#0F120D]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-6">
          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-white dark:bg-[#151813] border border-black/10 dark:border-white/[0.08] p-6 space-y-3">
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
                className="inline-flex items-center gap-2 text-xs font-bold text-[#EA580C] hover:underline"
              >
                <Mail className="w-4 h-4" />
                <span>{PARTNER_CONTACT.email}</span>
              </a>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#151813] border border-black/10 dark:border-white/[0.08] p-6 space-y-3">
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
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#EA580C] hover:underline"
                >
                  <Mail className="w-4 h-4" />
                  <span>{PARTNER_CONTACT.email}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5D3F] dark:text-[#8AA678] hover:underline cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{isNl ? 'Gekopieerd' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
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
                ? 'Let op: Geen medisch advies. Gebruik op eigen risico.'
                : 'Note: Not medical advice. Use at your own risk.'}
            </span>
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
