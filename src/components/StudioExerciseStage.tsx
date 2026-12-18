import { useMemo, useState } from 'react';
import type {
  ExerciseAnimationId,
  FigureAppearance,
  Language,
} from '../types/calisthenics';
import { useRecoloredStudioFrames } from '../utils/recolorStudioImage';
import {
  computeStudioFrameState,
  resolveStudioSequence,
} from '../utils/studioAnimationEngine';

type MuscleZone = 'chest' | 'core' | 'back' | 'hips' | 'legs' | 'arms';

const MUSCLE_LABELS: Record<MuscleZone, { nl: string; en: string }> = {
  chest: { nl: 'Borst', en: 'Chest' },
  back: { nl: 'Rug', en: 'Back' },
  core: { nl: 'Core & Buik', en: 'Core & Abs' },
  hips: { nl: 'Heupen & Billen', en: 'Hips & Glutes' },
  legs: { nl: 'Benen (Quads)', en: 'Legs (Quads)' },
  arms: { nl: 'Schouders & Armen', en: 'Shoulders & Arms' },
};

interface StudioExerciseStageProps {
  animationId: ExerciseAnimationId;
  appearance: FigureAppearance;
  lang: Language;
  progress: number;
  showMuscles: boolean;
  fillContainer: boolean;
  stageAspect: number;
}

export function StudioExerciseStage({
  animationId,
  appearance,
  lang,
  progress,
  showMuscles,
  fillContainer,
  stageAspect,
}: StudioExerciseStageProps) {
  const activePhenotype = appearance.phenotype ?? 'europe';
  const spec = useMemo(
    () =>
      resolveStudioSequence(animationId, appearance.bodyType, activePhenotype),
    [animationId, appearance.bodyType, activePhenotype]
  );

  const { urls: recoloredUrls } = useRecoloredStudioFrames(
    spec.frames,
    appearance.skinTone,
    appearance.outfitColor,
    spec.outfitMaxRatio,
    spec.baseSkin
  );

  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  const frameState = useMemo(
    () => computeStudioFrameState(spec, progress),
    [spec, progress]
  );

  // Adaptive studio framing:
  // - Upright movements fill portrait & landscape stages edge-to-edge (object-cover).
  // - Horizontal floor movements use object-cover on landscape, and seamless studio-blended
  //   full-body framing on tall portrait screens so head & feet are never cropped off.
  const useSeamlessPortraitFloorFit =
    !spec.portraitCover && stageAspect < 1.15;

  const objectPosition = `${spec.focusX}% ${spec.focusY}%`;
  const motionTransform = `translate3d(${frameState.translateXPercent.toFixed(3)}%, ${frameState.translateYPercent.toFixed(3)}%, 0) scale(${frameState.scale.toFixed(4)})`;
  // Static filter only (never mutated per frame) so 60fps motion stays strictly on GPU transform & opacity
  const stageFilter = showMuscles
    ? 'saturate(1.08) contrast(1.03)'
    : 'saturate(0.84) contrast(1.01)';

  return (
    <div
      data-testid="studio-exercise-stage"
      data-visual-style="studio"
      data-frame-count={spec.frames.length}
      className="relative w-full h-full overflow-hidden bg-[#0B0E0A] select-none"
    >
      {/* Subtle studio overhead spotlight backdrop for tall portrait floor framing */}
      {useSeamlessPortraitFloorFit && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 85% 48% at 50% 42%, rgba(74,93,63,0.16) 0%, rgba(17,21,16,0.92) 56%, #090B08 100%)',
          }}
        />
      )}

      {/* Locked-Camera Multi-Frame Crossfade Stack */}
      <div
        className={`relative w-full h-full flex items-center justify-center overflow-hidden ${
          useSeamlessPortraitFloorFit ? 'px-0' : ''
        }`}
      >
        <div
          className={
            useSeamlessPortraitFloorFit
              ? 'relative w-full aspect-[16/9] overflow-hidden'
              : 'relative w-full h-full overflow-hidden'
          }
          style={{
            transform: motionTransform,
            filter: stageFilter,
            willChange: 'transform',
          }}
        >
          {(() => {
            let topOpaqueIdx = 0;
            for (let i = frameState.layerOpacities.length - 1; i >= 0; i--) {
              if ((frameState.layerOpacities[i] ?? 0) >= 0.999) {
                topOpaqueIdx = i;
                break;
              }
            }
            return recoloredUrls.map((src, idx) => {
              const rawSrc = spec.frames[idx] ?? src;
              if (failedSrcs[rawSrc]) return null;
              const opacity = frameState.layerOpacities[idx] ?? 0;
              const isLayerActive =
                idx === topOpaqueIdx || (idx > topOpaqueIdx && opacity > 0.001);
              return (
                <img
                  key={`${rawSrc}-${idx}`}
                  src={src}
                  alt={idx === 0 ? frameState.phase[lang] : ''}
                  aria-hidden={idx !== 0}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() =>
                    setFailedSrcs((prev) =>
                      prev[rawSrc] ? prev : { ...prev, [rawSrc]: true }
                    )
                  }
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  style={{
                    objectPosition,
                    opacity: isLayerActive ? opacity : 0,
                    visibility: isLayerActive ? 'visible' : 'hidden',
                    willChange: isLayerActive ? 'opacity' : 'auto',
                  }}
                />
              );
            });
          })()}

          {/* Soft vertical feathering when horizontal exercise sits inside tall portrait studio backdrop */}
          {useSeamlessPortraitFloorFit && (
            <>
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-8 pointer-events-none bg-gradient-to-b from-[#0D100C] to-transparent"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-8 pointer-events-none bg-gradient-to-t from-[#090B08] to-transparent"
              />
            </>
          )}
        </div>
      </div>

      {/* Subtle cinematic vignette to frame athlete & guarantee caption contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, transparent 56%, rgba(8,10,7,0.42) 100%)',
        }}
      />

      {/* Top Stage Bar: Clean Unboxed Target Muscle Legend (No Pill Clutter) */}
      <div className="absolute top-2.5 left-3 right-3 z-10 flex items-start justify-between gap-2 pointer-events-none">
        {showMuscles ? (
          <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 px-2.5 py-1 rounded-lg bg-[#0B0E0A]/72 backdrop-blur-sm border border-white/10 text-[10.5px] sm:text-[11px] font-semibold text-[#F4F5F0]">
            {spec.activeZones.map((zone, idx) => (
              <span key={zone} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-white/35">
                    ·
                  </span>
                )}
                <span
                  className={
                    idx === 0 ? 'text-[#FF8A50] font-bold' : 'text-[#E3E7DF]'
                  }
                >
                  {MUSCLE_LABELS[zone][lang]}
                </span>
              </span>
            ))}
          </div>
        ) : (
          <div />
        )}
      </div>

      {/* Bottom Live Phase Caption & Smooth Progress Scrim */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-3.5 py-2.5 bg-gradient-to-t from-black/85 via-black/48 to-transparent flex items-center justify-between gap-3 pointer-events-none">
        <span
          className={`font-medium text-[#F3F4F0] truncate ${
            fillContainer ? 'text-xs sm:text-sm' : 'text-[10.5px]'
          }`}
        >
          {frameState.phase[lang]}
        </span>
        <div className="w-16 sm:w-24 h-1 rounded-full bg-white/22 overflow-hidden shrink-0">
          <div
            className="h-full bg-[#EA580C]"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
