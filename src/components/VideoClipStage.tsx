import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Film, Upload } from 'lucide-react';
import type {
  ExerciseAnimationId,
  FigureAppearance,
  Language,
  VisualStyle,
} from '../types/calisthenics';
import {
  computeStudioFrameState,
  resolveStudioSequence,
} from '../utils/studioAnimationEngine';
import { CLIP_ACTION_RANGE, computeClipFrame } from '../utils/clipFraming';
import {
  getClipFallbackPoster,
  getExpectedClipFilename,
  resolveBundledClip,
} from '../utils/videoClipRegistry';

type MuscleZone = 'chest' | 'core' | 'back' | 'hips' | 'legs' | 'arms';

const MUSCLE_LABELS: Record<MuscleZone, { nl: string; en: string }> = {
  chest: { nl: 'Borst', en: 'Chest' },
  back: { nl: 'Rug', en: 'Back' },
  core: { nl: 'Core & Buik', en: 'Core & Abs' },
  hips: { nl: 'Heupen & Billen', en: 'Hips & Glutes' },
  legs: { nl: 'Benen (Quads)', en: 'Legs (Quads)' },
  arms: { nl: 'Schouders & Armen', en: 'Shoulders & Arms' },
};

// In-session local preview clips loaded by the user (100% offline via Blob URL)
const sessionClipUrls = new Map<string, { url: string; name: string }>();

interface VideoClipStageProps {
  animationId: ExerciseAnimationId;
  appearance: FigureAppearance;
  lang: Language;
  showMuscles: boolean;
  isPaused: boolean;
  speed: number;
  restartToken: number;
  fillContainer: boolean;
  showControls: boolean;
  onSwitchStyle?: (next: VisualStyle) => void;
}

export function VideoClipStage({
  animationId,
  appearance,
  lang,
  showMuscles,
  isPaused,
  speed,
  restartToken,
  fillContainer,
  showControls,
  onSwitchStyle,
}: VideoClipStageProps) {
  const phenotype = appearance.phenotype ?? 'europe';
  const clipKey = `${animationId}:${appearance.bodyType}:${phenotype}`;
  const bundled = useMemo(
    () => resolveBundledClip(animationId, appearance.bodyType, phenotype),
    [animationId, appearance.bodyType, phenotype]
  );
  const studioSpec = useMemo(
    () => resolveStudioSequence(animationId, appearance.bodyType, phenotype),
    [animationId, appearance.bodyType, phenotype]
  );
  const fallbackPoster = useMemo(
    () => getClipFallbackPoster(animationId, appearance.bodyType, phenotype),
    [animationId, appearance.bodyType, phenotype]
  );
  const expectedPath = useMemo(
    () => getExpectedClipFilename(animationId, appearance.bodyType, phenotype),
    [animationId, appearance.bodyType, phenotype]
  );

  const [customVersion, setCustomVersion] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const [clipProgress, setClipProgress] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () =>
      setStageSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const customClip = useMemo(() => {
    void customVersion;
    return sessionClipUrls.get(clipKey) ?? null;
  }, [clipKey, customVersion]);

  const hasVideo = Boolean(customClip || (bundled && !videoError));

  // Keep the whole person in view on a portrait stage. A clip the user loads can be
  // framed in any way, so that one is always shown in full.
  const clipFrame = useMemo(
    () =>
      computeClipFrame(
        stageSize.width,
        stageSize.height,
        customClip ? [0, 1] : CLIP_ACTION_RANGE[animationId]
      ),
    [stageSize, customClip, animationId]
  );
  const hasBackdropAbove = clipFrame.top > 1;
  const posterSrc = bundled?.poster ?? fallbackPoster;

  useEffect(() => {
    setVideoError(false);
    setClipProgress(0);
  }, [clipKey, customVersion]);

  // Sync Play / Pause & Playback Speed directly to native <video>
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !hasVideo) return;
    vid.playbackRate = speed;
    if (isPaused) {
      vid.pause();
    } else {
      vid.play().catch(() => {
        // Autoplay policy guard: muted inline video plays cleanly on user interaction
      });
    }
  }, [isPaused, speed, hasVideo, clipKey, customVersion]);

  // Sync Restart button to video.currentTime = 0
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !hasVideo || restartToken === 0) return;
    vid.currentTime = 0;
    setClipProgress(0);
    if (!isPaused) {
      vid.play().catch(() => {});
    }
  }, [restartToken, hasVideo, isPaused]);

  const handleLoadLocalClip = (file: File | undefined) => {
    if (!file) return;
    const prev = sessionClipUrls.get(clipKey);
    if (prev) URL.revokeObjectURL(prev.url);
    const url = URL.createObjectURL(file);
    sessionClipUrls.set(clipKey, { url, name: file.name });
    setVideoError(false);
    setCustomVersion((v) => v + 1);
  };

  const frameState = useMemo(
    () => computeStudioFrameState(studioSpec, clipProgress),
    [studioSpec, clipProgress]
  );

  return (
    <div
      ref={stageRef}
      data-testid="video-clip-stage"
      data-visual-style="clip"
      data-has-video={hasVideo ? 'true' : 'false'}
      data-clip-source={customClip ? 'custom' : bundled ? 'bundled' : 'none'}
      className="relative w-full h-full overflow-hidden bg-[#0B0E0A] select-none"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm"
        className="hidden"
        onChange={(e) => {
          handleLoadLocalClip(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {hasVideo && (
        <img
          src={posterSrc}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-60"
        />
      )}

      {hasVideo ? (
        <video
          key={`${clipKey}-${customClip ? customClip.url : 'bundled'}`}
          ref={videoRef}
          autoPlay={!isPaused}
          loop
          muted
          playsInline
          preload="auto"
          poster={posterSrc}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration > 0 && Number.isFinite(v.duration)) {
              setClipProgress(v.currentTime / v.duration);
            }
          }}
          onError={() => setVideoError(true)}
          style={{
            ...clipFrame,
            maskImage: hasBackdropAbove
              ? 'linear-gradient(to bottom, transparent, black 7%, black 93%, transparent)'
              : undefined,
          }}
          className="absolute max-w-none object-contain"
        >
          {customClip ? (
            <source src={customClip.url} />
          ) : (
            bundled && (
              <>
                <source src={bundled.webm} type="video/webm" />
                <source src={bundled.mp4} type="video/mp4" />
              </>
            )
          )}
        </video>
      ) : (
        <div className="relative w-full h-full">
          <img
            src={fallbackPoster}
            alt={frameState.phase[lang]}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-[#0B0E0A]/65 flex flex-col items-center justify-center p-4 text-center">
            <div className="max-w-sm space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF8A50]">
                <Film className="w-3.5 h-3.5" />
                <span>
                  {lang === 'nl' ? 'Video Clip Klaar' : 'Video Clip Slot Ready'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#E3E7DF] leading-relaxed">
                {lang === 'nl'
                  ? 'Test nu een lokale .mp4 clip (bijv. uit Flow/Veo) of zet hem in:'
                  : 'Test a local .mp4 clip right now (e.g. from Flow/Veo) or bundle it at:'}
              </p>
              <div className="px-2.5 py-1.5 rounded-md bg-black/70 border border-white/15 font-mono text-[10.5px] sm:text-xs text-[#F3F4F0] break-all">
                {expectedPath}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="h-9 px-3 rounded-lg bg-[#EA580C] hover:bg-[#D44E09] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'nl' ? 'Kies .mp4 clip' : 'Load .mp4 clip'}
                  </span>
                </button>
                {onSwitchStyle && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSwitchStyle('three3d');
                    }}
                    className="h-9 px-3 rounded-lg bg-[#1F251C] hover:bg-[#2A3226] border border-white/15 text-[#F3F4F0] text-xs font-semibold cursor-pointer"
                  >
                    {lang === 'nl' ? 'Bekijk 3D Athlete' : 'View 3D Athlete'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top Stage Bar: Target Muscle Legend + Instant Local .mp4 Loader */}
      <div className="absolute top-2.5 left-3 right-3 z-10 flex items-start justify-between gap-2 pointer-events-none">
        {showMuscles ? (
          <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 px-2.5 py-1 rounded-lg bg-[#0B0E0A]/80 border border-white/10 text-[10.5px] sm:text-[11px] font-semibold text-[#F4F5F0]">
            {studioSpec.activeZones.map((zone, idx) => (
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

        {hasVideo && showControls && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="pointer-events-auto h-7 px-2.5 rounded-md bg-[#0B0E0A]/82 hover:bg-[#1C2119] border border-white/15 text-[11px] font-semibold text-[#F3F4F0] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3 h-3 text-[#FF8A50]" />
            <span>
              {customClip
                ? customClip.name.slice(0, 18)
                : lang === 'nl'
                  ? 'Laad .mp4'
                  : 'Load .mp4'}
            </span>
          </button>
        )}
      </div>

      {/* Bottom Live Phase Caption & Smooth Progress Scrim */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-3.5 py-2.5 bg-gradient-to-t from-black/85 via-black/48 to-transparent flex items-center justify-between gap-3 pointer-events-none">
        <span
          className={`font-medium text-[#F3F4F0] truncate ${
            fillContainer ? 'text-xs sm:text-sm' : 'text-[10.5px]'
          }`}
        >
          {hasVideo
            ? frameState.phase[lang]
            : lang === 'nl'
              ? 'Geen clip gebundeld voor deze oefening'
              : 'No bundled clip for this exercise yet'}
        </span>
        <div className="w-16 sm:w-24 h-1 rounded-full bg-white/22 overflow-hidden shrink-0">
          <div
            className="h-full bg-[#EA580C]"
            style={{ width: `${Math.round(clipProgress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
