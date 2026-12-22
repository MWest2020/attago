import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Palette,
  Pause,
  Play,
  SkipForward,
  X,
} from 'lucide-react';
import { UI_COPY } from '../data/translations';
import type {
  BodyType,
  ExerciseAnimationId,
  ExerciseItem,
  FigureAppearance,
  Language,
  VisualStyle,
} from '../types/calisthenics';
import { ExerciseAnimator } from './ExerciseAnimator';

export interface FullscreenDemoItem {
  id: string;
  animationId: ExerciseAnimationId;
  title: string;
  prescription: string;
  cue: string;
  muscles: string[];
}

interface FullscreenDemoModalProps {
  items: FullscreenDemoItem[];
  activeIndex: number;
  appearance: FigureAppearance;
  lang: Language;
  onSelectIndex: (index: number) => void;
  onBodyTypeChange: (next: BodyType) => void;
  onVisualStyleChange?: (next: VisualStyle) => void;
  onOpenColorPicker: () => void;
  onClose: () => void;
}

export function FullscreenDemoModal({
  items,
  activeIndex,
  appearance,
  lang,
  onSelectIndex,
  onBodyTypeChange,
  onVisualStyleChange,
  onOpenColorPicker,
  onClose,
}: FullscreenDemoModalProps) {
  const t = UI_COPY[lang].fullscreen;
  const item = items[activeIndex] ?? items[0];
  const hasMultiple = items.length > 1;

  const handlePrev = () => {
    if (!hasMultiple) return;
    onSelectIndex((activeIndex - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    if (!hasMultiple) return;
    onSelectIndex((activeIndex + 1) % items.length);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasMultiple) {
        onSelectIndex((activeIndex - 1 + items.length) % items.length);
      }
      if (e.key === 'ArrowRight' && hasMultiple) {
        onSelectIndex((activeIndex + 1) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, hasMultiple, items.length, onClose, onSelectIndex]);

  if (!item) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="safe-pad fixed inset-0 z-50 h-dvh w-screen overflow-hidden flex flex-col bg-[#F4F5F0] dark:bg-[#0B0D0A] text-[#141712] dark:text-[#F3F4F0]"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-8 py-3 border-b border-black/10 dark:border-white/[0.08] shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#4A5D3F] dark:text-[#8AA678]">
            <span>
              {activeIndex + 1} / {items.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#EA580C] font-semibold">{item.prescription}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide leading-tight truncate">
            {item.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="h-10 px-4 rounded-lg bg-[#E4E7DF] dark:bg-[#191D16] hover:bg-[#D5D9CF] dark:hover:bg-[#242A20] border border-black/10 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap transition-colors"
        >
          <X className="w-4 h-4" />
          <span>{t.exitFullscreen}</span>
        </button>
      </div>

      {/* Edge-to-Edge Full-Screen Animation Stage */}
      <div className="flex-1 min-h-0 flex flex-col px-0 sm:px-6 pt-3 pb-2">
        <ExerciseAnimator
          animationId={item.animationId}
          appearance={appearance}
          lang={lang}
          fillContainer
          showControls
          onBodyTypeChange={onBodyTypeChange}
          onVisualStyleChange={onVisualStyleChange}
          onOpenColorPicker={onOpenColorPicker}
        />
      </div>

      {/* Compact Bottom Form Cue & Navigation Bar */}
      <div className="border-t border-black/10 dark:border-white/[0.08] bg-white/85 dark:bg-[#10130E]/95 px-4 sm:px-8 py-3 shrink-0">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#4A5D3F] dark:text-[#8AA678]">
              <span>{t.cueLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#666E60] dark:text-[#A4ABA0] normal-case tracking-normal font-medium">
                {item.muscles.join(' · ')}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#2B3127] dark:text-[#DFE4DA] leading-snug">
              {item.cue}
            </p>
          </div>

          {hasMultiple && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrev}
                className="h-10 px-3.5 rounded-lg bg-[#E4E7DF] dark:bg-[#191D16] hover:bg-[#D5D9CF] dark:hover:bg-[#242A20] border border-black/10 dark:border-white/10 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{t.prevExercise}</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="h-10 px-3.5 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>{t.nextExercise}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * FULL-SCREEN GUIDED WORKOUT PLAYER (Opened by START WORKOUT on Screen 1)
 * ========================================================================== */
interface FullscreenWorkoutModalProps {
  exercises: ExerciseItem[];
  appearance: FigureAppearance;
  lang: Language;
  onBodyTypeChange: (next: BodyType) => void;
  onVisualStyleChange?: (next: VisualStyle) => void;
  onOpenColorPicker: () => void;
  onExerciseDone: (id: string) => void;
  onClose: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FullscreenWorkoutModal({
  exercises,
  appearance,
  lang,
  onBodyTypeChange,
  onVisualStyleChange,
  onOpenColorPicker,
  onExerciseDone,
  onClose,
}: FullscreenWorkoutModalProps) {
  const t = UI_COPY[lang].fullscreen;
  const [exIdx, setExIdx] = useState(0);
  const [setNum, setSetNum] = useState(1);
  const [phase, setPhase] = useState<'work' | 'rest' | 'done'>('work');
  const [secondsLeft, setSecondsLeft] = useState(
    exercises[0]?.durationSeconds ?? 30
  );
  const [paused, setPaused] = useState(false);

  const current = exercises[exIdx] ?? exercises[0];

  const advanceStep = () => {
    if (!current) {
      setPhase('done');
      return;
    }

    if (phase === 'work') {
      if (setNum < current.sets) {
        // the rest already belongs to the next set
        setSetNum((s) => s + 1);
        setPhase('rest');
        setSecondsLeft(current.restSeconds);
      } else {
        onExerciseDone(current.id);
        if (exIdx + 1 < exercises.length) {
          const nextEx = exercises[exIdx + 1];
          setExIdx(exIdx + 1);
          setSetNum(1);
          setPhase('rest');
          setSecondsLeft(Math.min(30, current.restSeconds));
          if (nextEx.sets === 1 && current.sets === 1) {
            setPhase('work');
            setSecondsLeft(nextEx.durationSeconds);
          }
        } else {
          setPhase('done');
        }
      }
      return;
    }

    if (phase === 'rest') {
      setPhase('work');
      setSecondsLeft(current.durationSeconds);
    }
  };

  useEffect(() => {
    if (paused || phase === 'done') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.setTimeout(advanceStep, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, phase, exIdx, setNum]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (phase === 'done') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 h-dvh w-screen overflow-hidden flex items-center justify-center p-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-[#F4F5F0] dark:bg-[#0B0D0A] text-[#141712] dark:text-[#F3F4F0]"
      >
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#141712] border border-black/10 dark:border-white/10 p-8 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-[#4A5D3F]/15 dark:bg-[#4A5D3F]/25 text-[#4A5D3F] dark:text-[#8AA678] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-3xl font-bold tracking-wide">
              {t.doneTitle}
            </h2>
            <p className="text-sm text-[#545C50] dark:text-[#A4ABA0] leading-relaxed">
              {t.doneBody}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white font-display text-lg font-bold tracking-wider cursor-pointer"
          >
            {t.backToPlan}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="safe-pad fixed inset-0 z-50 h-dvh w-screen overflow-hidden flex flex-col bg-[#F4F5F0] dark:bg-[#0B0D0A] text-[#141712] dark:text-[#F3F4F0]"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-8 py-3 border-b border-black/10 dark:border-white/[0.08] shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums whitespace-nowrap text-[#4A5D3F] dark:text-[#8AA678]">
            {/* no room for the title next to the buttons on a phone */}
            <span className="hidden sm:inline">{t.sessionTitle}</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span>
              {exIdx + 1} / {exercises.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#EA580C] font-semibold">
              {t.setLabel} {setNum} {t.ofLabel} {current.sets}
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide leading-tight truncate">
            {current.order}. {current.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenColorPicker}
            className="h-10 px-3 rounded-lg bg-[#E4E7DF] dark:bg-[#191D16] border border-black/10 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Palette className="w-4 h-4 text-[#EA580C]" />
            <span className="hidden sm:inline">{t.customizeColors}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg bg-[#E4E7DF] dark:bg-[#191D16] hover:bg-[#D5D9CF] dark:hover:bg-[#242A20] border border-black/10 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>{t.exitFullscreen}</span>
          </button>
        </div>
      </div>

      {/* Main Edge-to-Edge Live Animation */}
      <div className="flex-1 min-h-0 flex flex-col px-0 sm:px-6 pt-3 pb-2">
        <ExerciseAnimator
          animationId={current.animationId}
          appearance={appearance}
          lang={lang}
          fillContainer
          showControls={false}
          paused={paused || phase === 'rest'}
          onBodyTypeChange={onBodyTypeChange}
          onVisualStyleChange={onVisualStyleChange}
        />
      </div>

      {/* Bottom Live Timer & Workout Controls */}
      <div className="border-t border-black/10 dark:border-white/[0.08] bg-white/90 dark:bg-[#10130E]/95 px-4 sm:px-8 py-3.5 shrink-0">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="min-w-[96px]">
              <div
                className={`text-[10.5px] font-bold uppercase tracking-wider ${
                  phase === 'rest'
                    ? 'text-[#4A5D3F] dark:text-[#8AA678]'
                    : 'text-[#EA580C]'
                }`}
              >
                {phase === 'rest' ? t.restLabel : t.workLabel}
              </div>
              <div className="font-mono text-3xl sm:text-4xl font-bold tabular-nums leading-none">
                {formatClock(secondsLeft)}
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#394035] dark:text-[#C8CEC2] leading-snug max-w-md">
              {current.cue}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="h-11 px-4 rounded-lg bg-[#E4E7DF] dark:bg-[#1B2018] hover:bg-[#D5D9CF] dark:hover:bg-[#252C21] border border-black/10 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {paused ? (
                <>
                  <Play className="w-4 h-4 fill-current text-[#EA580C]" />
                  <span>{t.resume}</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 text-[#4A5D3F] dark:text-[#8AA678]" />
                  <span>{t.pause}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={advanceStep}
              className="h-11 px-5 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white font-display text-base font-bold tracking-wider flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>
                {exIdx === exercises.length - 1 &&
                setNum === current.sets &&
                phase === 'work'
                  ? t.finishWorkout
                  : t.nextSet}
              </span>
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
