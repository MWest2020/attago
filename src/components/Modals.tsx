import { useEffect, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Mail,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { PARTNER_CONTACT } from '../config/workoutProgram';
import {
  HAIR_COLORS,
  OUTFIT_COLORS,
  PHENOTYPES,
  SKIN_TONES,
  UI_COPY,
  getAvatarPortrait,
} from '../data/translations';
import type {
  AccessStatus,
  ExerciseAnimationId,
  FigureAppearance,
  GeneratedPlan,
  HairColorId,
  Language,
  NotificationPrefs,
  OutfitColorId,
  PhenotypeId,
  SkinToneId,
  ThemeMode,
} from '../types/calisthenics';
import { useRecoloredStudioImage } from '../utils/recolorStudioImage';
import { ExerciseAnimator } from './ExerciseAnimator';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  closeLabel: string;
  zClass?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

function ModalShell({
  title,
  subtitle,
  onClose,
  closeLabel,
  zClass = 'z-50',
  maxWidthClass = 'max-w-2xl',
  children,
}: ModalShellProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`safe-pad fixed inset-0 ${zClass} bg-black/70 backdrop-blur-sm`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* the padding for the system bars (safe-pad) sits on the overlay, the spacing in here */}
      <div
        className="h-full w-full flex items-center justify-center p-3 sm:p-5"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
      <div
        className={`w-full ${maxWidthClass} max-h-[90dvh] flex flex-col rounded-2xl bg-[#F6F7F3] dark:bg-[#131611] text-[#141712] dark:text-[#F3F4F0] border border-black/15 dark:border-white/12 shadow-[0_28px_70px_rgba(0,0,0,0.65)] overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-black/10 dark:border-white/[0.08] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold tracking-wide leading-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#5A6256] dark:text-[#9CA396] mt-0.5 leading-snug">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="h-9 w-9 rounded-lg bg-black/5 dark:bg-white/[0.07] hover:bg-black/10 dark:hover:bg-white/[0.12] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
          {children}
        </div>
      </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 1. FIGURE CUSTOMIZER MODAL (Male/Female + Skin + Hair + Outfit Colors)
 * ========================================================================== */
interface FigureModalProps {
  appearance: FigureAppearance;
  previewAnimationId: ExerciseAnimationId;
  lang: Language;
  onChange: (next: FigureAppearance) => void;
  onClose: () => void;
}

const PHENOTYPE_KEYS: PhenotypeId[] = ['europe', 'africa', 'asia', 'latam'];
const SKIN_KEYS: SkinToneId[] = ['light', 'warm_light', 'olive', 'brown', 'deep'];
const HAIR_KEYS: HairColorId[] = ['black', 'brown', 'blonde', 'auburn', 'grey'];
const OUTFIT_KEYS: OutfitColorId[] = ['olive', 'black', 'orange', 'navy', 'sand'];

export function FigureModal({
  appearance,
  previewAnimationId,
  lang,
  onChange,
  onClose,
}: FigureModalProps) {
  const m = UI_COPY[lang].modals;
  const activePhenotype: PhenotypeId = appearance.phenotype ?? 'europe';
  const portrait = getAvatarPortrait(appearance);
  const portraitBaseSkin = PHENOTYPES[activePhenotype].defaultSkin;
  const livePortraitSrc = useRecoloredStudioImage(
    portrait.src,
    appearance.skinTone,
    appearance.outfitColor,
    1.15,
    true,
    portraitBaseSkin
  );

  return (
    <ModalShell
      title={m.figureTitle}
      subtitle={m.figureSub}
      onClose={onClose}
      closeLabel={m.close}
      zClass="z-[60]"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Live Dual Preview: Studio Avatar Portrait + Animated Exercise Figure */}
        <div className="grid grid-cols-[104px_1fr] sm:grid-cols-[124px_1fr] gap-2.5 items-stretch">
          <div className="relative rounded-xl overflow-hidden bg-[#0D100C] border border-black/10 dark:border-white/10">
            <img
              src={livePortraitSrc}
              alt={PHENOTYPES[activePhenotype].label[lang]}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${portrait.posClass}`}
            />
            <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-gradient-to-t from-black/85 via-black/45 to-transparent">
              <div className="text-[10px] font-bold text-white leading-tight truncate">
                {PHENOTYPES[activePhenotype].label[lang]}
              </div>
              <div className="text-[9px] text-[#D0D5CC] truncate">
                {appearance.bodyType === 'male' ? m.male : m.female}
              </div>
            </div>
          </div>

          <ExerciseAnimator
            animationId={previewAnimationId}
            appearance={appearance}
            lang={lang}
          />
        </div>

        {/* Visual Style: 3D Athlete (60fps), Offline Video Clip, Studio Photo, or Anatomical Figure */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
            {lang === 'nl' ? 'Weergave Stijl' : 'Display Mode'}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                {
                  id: 'three3d' as const,
                  label: lang === 'nl' ? '3D Atleet' : '3D Athlete',
                },
                {
                  id: 'clip' as const,
                  label: lang === 'nl' ? 'Video Clip' : 'Video Clip',
                },
                {
                  id: 'studio' as const,
                  label: lang === 'nl' ? 'Studio Foto' : 'Studio Photo',
                },
                {
                  id: 'schema' as const,
                  label: lang === 'nl' ? 'Figuur' : 'Figure',
                },
              ]
            ).map((opt) => {
              const currentStyle =
                appearance.visualStyle === 'three3d' ||
                appearance.visualStyle === 'clip' ||
                appearance.visualStyle === 'studio' ||
                appearance.visualStyle === 'schema'
                  ? appearance.visualStyle
                  : 'three3d';
              const active = currentStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChange({ ...appearance, visualStyle: opt.id })
                  }
                  className={`h-10 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EA580C] border-[#EA580C] text-white'
                      : 'bg-white dark:bg-[#191D16] border-black/10 dark:border-white/10 text-[#3B4237] dark:text-[#C4CAC0] hover:border-[#EA580C]/60'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body Type */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
            {m.bodyType}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(['male', 'female'] as const).map((bt) => {
              const active = appearance.bodyType === bt;
              return (
                <button
                  key={bt}
                  type="button"
                  onClick={() => onChange({ ...appearance, bodyType: bt })}
                  className={`h-10 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
                      : 'bg-white dark:bg-[#191D16] border-black/10 dark:border-white/10 text-[#3B4237] dark:text-[#C4CAC0] hover:border-[#EA580C]/60'
                  }`}
                >
                  {bt === 'male' ? m.male : m.female}
                </button>
              );
            })}
          </div>
        </div>

        {/* Phenotype / Region Avatar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
              {lang === 'nl' ? 'Fenotype / Regio' : 'Phenotype / Region'}
            </span>
            <span className="text-[#5A6256] dark:text-[#A4ABA0]">
              {PHENOTYPES[activePhenotype].label[lang]}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {PHENOTYPE_KEYS.map((key) => {
              const item = PHENOTYPES[key];
              const active = activePhenotype === key;
              const thumbSrc =
                appearance.bodyType === 'female'
                  ? item.femalePortrait
                  : item.malePortrait;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...appearance,
                      phenotype: key,
                      skinTone: item.defaultSkin,
                      hairColor: item.defaultHair,
                    })
                  }
                  className={`rounded-lg border p-1.5 flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'border-[#EA580C] bg-[#EA580C]/10 ring-1 ring-[#EA580C]'
                      : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#191D16] hover:border-[#EA580C]/50'
                  }`}
                >
                  <img
                    src={thumbSrc}
                    alt={item.label[lang]}
                    referrerPolicy="no-referrer"
                    className={`w-11 h-11 rounded-full object-cover ring-1 ring-black/15 dark:ring-white/20 ${item.portraitPos}`}
                  />
                  <span className="text-[10.5px] font-semibold truncate max-w-full">
                    {item.label[lang]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Skin Tone */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
              {m.skinTone}
            </span>
            <span className="text-[#5A6256] dark:text-[#A4ABA0]">
              {SKIN_TONES[appearance.skinTone].label[lang]}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {SKIN_KEYS.map((key) => {
              const item = SKIN_TONES[key];
              const active = appearance.skinTone === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChange({ ...appearance, skinTone: key })}
                  className={`rounded-lg border p-2 flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'border-[#EA580C] bg-[#EA580C]/10 ring-1 ring-[#EA580C]'
                      : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#191D16] hover:border-[#EA580C]/50'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full ring-1 ring-black/20 dark:ring-white/25"
                    style={{ backgroundColor: item.mid }}
                  />
                  <span className="text-[10.5px] font-medium truncate max-w-full">
                    {item.label[lang]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hair Color */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
              {m.hairColor}
            </span>
            <span className="text-[#5A6256] dark:text-[#A4ABA0]">
              {HAIR_COLORS[appearance.hairColor].label[lang]}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {HAIR_KEYS.map((key) => {
              const item = HAIR_COLORS[key];
              const active = appearance.hairColor === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChange({ ...appearance, hairColor: key })}
                  className={`rounded-lg border p-2 flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'border-[#EA580C] bg-[#EA580C]/10 ring-1 ring-[#EA580C]'
                      : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#191D16] hover:border-[#EA580C]/50'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full ring-1 ring-black/20 dark:ring-white/25"
                    style={{ backgroundColor: item.main }}
                  />
                  <span className="text-[10.5px] font-medium truncate max-w-full">
                    {item.label[lang]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Outfit Color */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
              {m.outfitColor}
            </span>
            <span className="text-[#5A6256] dark:text-[#A4ABA0]">
              {OUTFIT_COLORS[appearance.outfitColor].label[lang]}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {OUTFIT_KEYS.map((key) => {
              const item = OUTFIT_COLORS[key];
              const active = appearance.outfitColor === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onChange({ ...appearance, outfitColor: key })}
                  className={`rounded-lg border p-2 flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'border-[#EA580C] bg-[#EA580C]/10 ring-1 ring-[#EA580C]'
                      : 'border-black/10 dark:border-white/10 bg-white dark:bg-[#191D16] hover:border-[#EA580C]/50'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full ring-1 ring-black/20 dark:ring-white/25"
                    style={{ backgroundColor: item.topMain }}
                  />
                  <span className="text-[10.5px] font-medium truncate max-w-full">
                    {item.label[lang]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Explicit Save & Close CTA */}
        <button
          type="button"
          onClick={onClose}
          className="w-full h-11 rounded-xl bg-[#EA580C] hover:bg-[#F97316] active:scale-[0.98] text-white font-display text-lg font-bold tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{lang === 'nl' ? 'Opslaan & sluiten' : 'Save & Close'}</span>
        </button>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
 * 2. ADVICE & PROS MODAL (Risk Briefing + Recruiting Notice -> mark@westerweel.work)
 * ========================================================================== */
interface ProsModalProps {
  plan: GeneratedPlan;
  lang: Language;
  onClose: () => void;
}

export function ProsModal({ plan, lang, onClose }: ProsModalProps) {
  const m = UI_COPY[lang].modals;
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(PARTNER_CONTACT.email).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <ModalShell
      title={m.prosTitle}
      subtitle={m.prosSub}
      onClose={onClose}
      closeLabel={m.close}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Live Risk & Focus Briefing from Screen 2 */}
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#FDF2EC] dark:bg-[#1B1713] border border-[#EA580C]/35 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#C2410C] dark:text-[#F97316]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{plan.riskHeadline}</span>
            </div>
            <p className="text-xs leading-relaxed text-[#4B3629] dark:text-[#D9CFC6]">
              {plan.riskBody}
            </p>
          </div>

          <div className="rounded-xl bg-[#E6EDD9] dark:bg-[#192115] border border-[#4A5D3F]/35 dark:border-[#647D55]/45 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#35472B] dark:text-[#9AB887]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{plan.focusLabel}</span>
            </div>
            <p className="text-xs leading-relaxed text-[#2D3826] dark:text-[#D5DDD0]">
              {plan.focusBody}
            </p>
          </div>
        </div>

        {/* Recruiting Notice: Trainers & Instagram Profiles */}
        <div className="rounded-xl bg-white dark:bg-[#181B16] border border-black/10 dark:border-white/10 p-5 space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#EA580C]/12 dark:bg-[#232920] flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5 text-[#EA580C]" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold tracking-wide leading-tight">
                {m.prosWantedTitle}
              </h3>
              <p className="text-xs leading-relaxed text-[#4B5347] dark:text-[#C1C7BC]">
                {m.prosWantedBody}
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-[#F1F3EC] dark:bg-[#11140F] border border-black/10 dark:border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span className="font-mono text-sm font-semibold text-[#EA580C] truncate">
              {PARTNER_CONTACT.email}
            </span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="text-xs font-semibold text-[#4A5D3F] dark:text-[#8AA678] hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{m.emailCopied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{m.copyEmailBtn}</span>
                </>
              )}
            </button>
          </div>

          <a
            href={PARTNER_CONTACT.mailtoTrainers}
            className="w-full h-10 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white font-display text-base font-bold tracking-wider flex items-center justify-center gap-2 transition-colors"
          >
            <Mail className="w-4 h-4" />
            <span>{m.mailNowBtn}</span>
          </a>
        </div>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
 * 3. APPROVED GEAR MODAL (Recruiting Notice -> mark@westerweel.work)
 * ========================================================================== */
interface GearModalProps {
  lang: Language;
  onClose: () => void;
}

export function GearModal({ lang, onClose }: GearModalProps) {
  const m = UI_COPY[lang].modals;
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(PARTNER_CONTACT.email).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <ModalShell
      title={m.gearTitle}
      subtitle={m.gearSub}
      onClose={onClose}
      closeLabel={m.close}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        <div className="rounded-xl bg-white dark:bg-[#181B16] border border-black/10 dark:border-white/10 p-5 space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#EA580C]/12 dark:bg-[#232920] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5 text-[#EA580C]" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold tracking-wide leading-tight">
                {m.gearWantedTitle}
              </h3>
              <p className="text-xs leading-relaxed text-[#4B5347] dark:text-[#C1C7BC]">
                {m.gearWantedBody}
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-[#F1F3EC] dark:bg-[#11140F] border border-black/10 dark:border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span className="font-mono text-sm font-semibold text-[#EA580C] truncate">
              {PARTNER_CONTACT.email}
            </span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="text-xs font-semibold text-[#4A5D3F] dark:text-[#8AA678] hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{m.emailCopied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{m.copyEmailBtn}</span>
                </>
              )}
            </button>
          </div>

          <a
            href={PARTNER_CONTACT.mailtoGear}
            className="w-full h-10 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white font-display text-base font-bold tracking-wider flex items-center justify-center gap-2 transition-colors"
          >
            <Mail className="w-4 h-4" />
            <span>{m.mailNowBtn}</span>
          </a>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
            {m.plannedCategoriesLabel}
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            {m.plannedCategories.map((cat) => (
              <div
                key={cat}
                className="rounded-lg bg-white dark:bg-[#181B16] border border-black/10 dark:border-white/10 px-3 py-2 text-xs font-medium text-[#3B4237] dark:text-[#CFD5CA]"
              >
                {cat}
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
 * 4. €1 LIFETIME UNLOCK & 7-DAY TRIAL MODAL
 * ========================================================================== */
interface AccessModalProps {
  accessStatus: AccessStatus;
  lang: Language;
  onActivateTrial: () => void;
  onUnlockLifetime: () => void;
  onClose: () => void;
}

export function AccessModal({
  accessStatus,
  lang,
  onActivateTrial,
  onUnlockLifetime,
  onClose,
}: AccessModalProps) {
  const m = UI_COPY[lang].modals;

  return (
    <ModalShell
      title={m.accessTitle}
      subtitle={m.accessSub}
      onClose={onClose}
      closeLabel={m.close}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {['Google Play', 'App Store', 'Browser'].map((platform) => (
            <div
              key={platform}
              className="rounded-lg bg-white dark:bg-[#191D16] border border-black/10 dark:border-white/10 py-2 px-2 text-xs font-semibold"
            >
              {platform}
            </div>
          ))}
        </div>

        <ul className="space-y-2">
          {m.accessBullets.map((line) => (
            <li
              key={line}
              className="flex items-start gap-2 text-xs leading-relaxed"
            >
              <Check className="w-4 h-4 text-[#4A5D3F] dark:text-[#8AA678] shrink-0 mt-0.5" />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <div className="grid sm:grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onActivateTrial}
            disabled={accessStatus === 'trial' || accessStatus === 'lifetime'}
            className="h-11 rounded-lg bg-[#E4E7DF] dark:bg-[#1E231B] hover:bg-[#D5D9CF] dark:hover:bg-[#293025] disabled:opacity-60 border border-black/10 dark:border-white/10 text-xs font-bold cursor-pointer"
          >
            {accessStatus === 'trial'
              ? lang === 'nl'
                ? '7-Daagse Proef Actief'
                : '7-Day Trial Active'
              : m.startTrialBtn}
          </button>

          <button
            type="button"
            onClick={onUnlockLifetime}
            disabled={accessStatus === 'lifetime'}
            className="h-11 rounded-lg bg-[#EA580C] hover:bg-[#F97316] disabled:opacity-75 text-white font-display text-base font-bold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {accessStatus === 'lifetime'
                ? lang === 'nl'
                  ? 'Lifetime Ontgrendeld'
                  : 'Lifetime Unlocked'
                : m.unlockBtn}
            </span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
 * 5. APP OPTIONS & PROTOTYPE FEEDBACK MODAL (Light/Dark, NL/EN, Notifications)
 * ========================================================================== */
interface OptionsModalProps {
  theme: ThemeMode;
  lang: Language;
  notifications: NotificationPrefs;
  onChangeTheme: (next: ThemeMode) => void;
  onChangeLang: (next: Language) => void;
  onChangeNotifications: (next: NotificationPrefs) => void;
  onOpenFigureModal: () => void;
  onClose: () => void;
}

const REMINDER_TIMES = ['07:30', '12:30', '18:30'] as const;

export function OptionsModal({
  theme,
  lang,
  notifications,
  onChangeTheme,
  onChangeLang,
  onChangeNotifications,
  onOpenFigureModal,
  onClose,
}: OptionsModalProps) {
  const m = UI_COPY[lang].modals;
  const [rating, setRating] = useState(5);
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  const handleToggleNotifications = (enabled: boolean) => {
    onChangeNotifications({ ...notifications, enabled });
    if (
      enabled &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'default'
    ) {
      window.Notification.requestPermission().catch(() => {});
    }
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const existing = JSON.parse(
        window.localStorage.getItem('cc_prototype_feedback') || '[]'
      );
      existing.push({
        rating,
        contact: contact.trim(),
        note: note.trim(),
        at: new Date().toISOString(),
      });
      window.localStorage.setItem(
        'cc_prototype_feedback',
        JSON.stringify(existing)
      );
    } catch {
      // Ignore storage quota errors in private mode
    }
    setSaved(true);
  };

  return (
    <ModalShell
      title={m.optionsTitle}
      subtitle={m.optionsSub}
      onClose={onClose}
      closeLabel={m.close}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {/* Light / Dark Mode */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
            {m.themeLabel}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`h-10 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                theme === 'dark'
                  ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
                  : 'bg-white dark:bg-[#191D16] border-black/10 dark:border-white/10'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>{m.darkLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`h-10 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                theme === 'light'
                  ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
                  : 'bg-white dark:bg-[#191D16] border-black/10 dark:border-white/10'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>{m.lightLabel}</span>
            </button>
          </div>
        </div>

        {/* Language */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
            {m.languageLabel}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeLang('nl')}
              className={`h-10 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                lang === 'nl'
                  ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
                  : 'bg-white dark:bg-[#191D16] border-black/10 dark:border-white/10'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Nederlands (NL)</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`h-10 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                lang === 'en'
                  ? 'bg-[#4A5D3F] border-[#4A5D3F] text-white'
                  : 'bg-white dark:bg-[#191D16] border-black/10 dark:border-white/10'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>English (EN)</span>
            </button>
          </div>
        </div>

        {/* Notifications On / Off + Reminder Time */}
        <div className="space-y-2 pt-2 border-t border-black/10 dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
              {m.notificationsLabel}
            </span>
            <div className="inline-flex items-center p-0.5 rounded-lg bg-black/5 dark:bg-white/[0.06] border border-black/10 dark:border-white/10">
              <button
                type="button"
                onClick={() => handleToggleNotifications(true)}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  notifications.enabled
                    ? 'bg-[#4A5D3F] text-white'
                    : 'text-[#555C50] dark:text-[#9BA195]'
                }`}
              >
                {m.notificationsOn}
              </button>
              <button
                type="button"
                onClick={() => handleToggleNotifications(false)}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  !notifications.enabled
                    ? 'bg-[#4A5D3F] text-white'
                    : 'text-[#555C50] dark:text-[#9BA195]'
                }`}
              >
                {m.notificationsOff}
              </button>
            </div>
          </div>

          {notifications.enabled && (
            <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#191D16] border border-black/10 dark:border-white/10 rounded-lg px-3 py-2">
              <span className="text-xs text-[#4C5347] dark:text-[#B8BFB3]">
                {m.reminderTimeLabel}
              </span>
              <div className="flex items-center gap-1.5">
                {REMINDER_TIMES.map((time) => (
                  <button
                    key={time}
                    type="button"
                    onClick={() =>
                      onChangeNotifications({
                        ...notifications,
                        reminderTime: time,
                      })
                    }
                    className={`px-2.5 py-1 rounded font-mono text-[11px] font-semibold tabular-nums cursor-pointer transition-colors ${
                      notifications.reminderTime === time
                        ? 'bg-[#EA580C] text-white'
                        : 'bg-black/5 dark:bg-white/[0.07] text-[#4C5347] dark:text-[#B8BFB3]'
                    }`}
                  >
                    {time}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Secondary Shortcut for Figure Customization */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/10 dark:border-white/[0.08]">
          <span className="text-xs font-medium text-[#3C4338] dark:text-[#D5DBD0]">
            {m.figureOptionLabel}
          </span>
          <button
            type="button"
            onClick={onOpenFigureModal}
            className="h-8 px-3 rounded-lg bg-white dark:bg-[#191D16] hover:border-[#EA580C]/60 border border-black/15 dark:border-white/15 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {m.figureOptionBtn}
          </button>
        </div>

        {/* Prototype Feedback */}
        <div className="pt-2 border-t border-black/10 dark:border-white/[0.08] space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
            {m.feedbackLabel}
          </div>

          {saved ? (
            <div className="rounded-xl bg-[#E6EDD9] dark:bg-[#192115] border border-[#4A5D3F]/40 p-3.5 flex items-center gap-2.5 text-xs font-medium">
              <CheckCircle2 className="w-5 h-5 text-[#4A5D3F] dark:text-[#8AA678] shrink-0" />
              <span>{m.feedbackDone}</span>
            </div>
          ) : (
            <form onSubmit={handleFeedbackSubmit} className="space-y-2.5">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} / 5`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating
                          ? 'text-[#EA580C] fill-[#EA580C]'
                          : 'text-[#A0A79B] dark:text-[#4F564B]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={m.feedbackContactPh}
                className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#1A1E18] border border-black/15 dark:border-white/15 text-xs focus:outline-none focus:border-[#EA580C]"
              />
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={m.feedbackNotePh}
                className="w-full p-3 rounded-lg bg-white dark:bg-[#1A1E18] border border-black/15 dark:border-white/15 text-xs focus:outline-none focus:border-[#EA580C] resize-none"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white font-display text-base font-bold tracking-wider cursor-pointer"
              >
                {m.submitFeedback}
              </button>
            </form>
          )}
        </div>
      </div>
    </ModalShell>
  );
}
