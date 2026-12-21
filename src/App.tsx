import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { Check, Globe, LayoutGrid, Maximize2, Menu, Play, Search, Smartphone, X } from 'lucide-react';
import {
  FullscreenDemoModal,
  FullscreenWorkoutModal,
  type FullscreenDemoItem,
} from './components/FullscreenExerciseModal';
import { LandingSite } from './components/LandingSite';
import {
  AccessModal,
  FigureModal,
  GearModal,
  OptionsModal,
  ProsModal,
} from './components/Modals';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { PhoneFrame } from './components/PhoneFrame';
import {
  DailyPlanScreen,
  LifeCheckScreen,
  MenuBlocksScreen,
} from './components/PhoneScreens';
import {
  EXERCISE_CATALOG,
  MUSCLE_GROUP_LABELS,
  buildMultiDaySchedule,
} from './config/workoutProgram';
import {
  ASSETS,
  DEFAULT_PROFILE,
  PHENOTYPES,
  UI_COPY,
  generateWorkoutPlan,
  getAvatarPortrait,
} from './data/translations';
import { searchExercises } from './utils/exerciseSearch';
import { useRecoloredStudioImage } from './utils/recolorStudioImage';
import type {
  AccessStatus,
  BodyType,
  ExerciseAnimationId,
  FigureAppearance,
  Language,
  NotificationPrefs,
  ThemeMode,
  UserProfile,
  VisualStyle,
} from './types/calisthenics';

type MenuModalKind = 'pros' | 'gear' | 'access' | 'options' | null;
type SurfaceMode = 'site' | 'app';

function getSurfaceFromLocation(): SurfaceMode {
  if (typeof window === 'undefined') return 'app';
  const cap = (
    window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }
  ).Capacitor;
  const isCapacitorNative =
    Boolean(cap?.isNativePlatform?.()) ||
    window.location.protocol === 'capacitor:';
  if (isCapacitorNative) return 'app';
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (hash === '#site' || params.get('mode') === 'site') {
    return 'site';
  }
  return 'app';
}

const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  enabled: true,
  reminderTime: '07:30',
};

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'nl';
  const saved = window.localStorage.getItem('cc_lang');
  if (saved === 'nl' || saved === 'en') return saved;
  const nav = (window.navigator.language || 'nl').toLowerCase();
  return nav.startsWith('en') ? 'en' : 'nl';
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem('cc_theme');
  return saved === 'light' ? 'light' : 'dark';
}

function getInitialProfile(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem('cc_profile_v2');
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      equipment: parsed.equipment === 'kettlebell' ? 'kettlebell' : 'bodyweight',
      appearance: {
        ...DEFAULT_PROFILE.appearance,
        ...(parsed.appearance ?? {}),
        visualStyle:
          parsed.appearance?.visualStyle === 'three3d' ||
          parsed.appearance?.visualStyle === 'clip' ||
          parsed.appearance?.visualStyle === 'studio' ||
          parsed.appearance?.visualStyle === 'schema'
            ? parsed.appearance.visualStyle
            : 'clip',
      },
      targets:
        Array.isArray(parsed.targets) && parsed.targets.length > 0
          ? parsed.targets
          : DEFAULT_PROFILE.targets,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function getInitialNotifications(): NotificationPrefs {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATIONS;
  try {
    const raw = window.localStorage.getItem('cc_notifications');
    if (!raw) return DEFAULT_NOTIFICATIONS;
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      enabled:
        typeof parsed.enabled === 'boolean'
          ? parsed.enabled
          : DEFAULT_NOTIFICATIONS.enabled,
      reminderTime:
        parsed.reminderTime === '07:30' ||
        parsed.reminderTime === '12:30' ||
        parsed.reminderTime === '18:30'
          ? parsed.reminderTime
          : DEFAULT_NOTIFICATIONS.reminderTime,
    };
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

function registerSessionVisit(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const alreadyCounted = window.sessionStorage.getItem('cc_session_counted');
    const prev = Number(window.localStorage.getItem('cc_visit_count') || '0');
    if (alreadyCounted) return Math.max(1, prev);
    const next = prev + 1;
    window.localStorage.setItem('cc_visit_count', String(next));
    window.sessionStorage.setItem('cc_session_counted', '1');
    return next;
  } catch {
    return 1;
  }
}

export default function App() {
  const [surface, setSurface] = useState<SurfaceMode>(getSurfaceFromLocation);
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [profile, setProfile] = useState<UserProfile>(getInitialProfile);
  const [notifications, setNotifications] = useState<NotificationPrefs>(
    getInitialNotifications
  );
  const [accessStatus, setAccessStatus] = useState<AccessStatus>('preview');

  // Sync browser back/forward between Website (#site) and Live App (/)
  useEffect(() => {
    const onHashChange = () => setSurface(getSurfaceFromLocation());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAppSurface = (screenIndex?: 0 | 1 | 2) => {
    if (typeof screenIndex === 'number') setActiveScreen(screenIndex);
    setSurface('app');
    if (window.location.hash === '#site') {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
  };

  const openSiteSurface = () => {
    setSurface('site');
    if (window.location.hash !== '#site') {
      window.history.pushState(null, '', '#site');
    }
  };

  // First 3 loads: dismissible avatar customization hint
  const [visitCount] = useState<number>(registerSessionVisit);
  const [figureCustomized, setFigureCustomized] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('cc_figure_customized') === '1';
    } catch {
      return false;
    }
  });
  const [figureNotifDismissed, setFigureNotifDismissed] = useState(false);

  // View mode: 3 side-by-side phones on desktop, or 1 focused phone
  const [viewMode, setViewMode] = useState<'flatlay' | 'focus'>('flatlay');
  const [activeScreen, setActiveScreen] = useState<0 | 1 | 2>(0);
  const [planUpdatedFlash, setPlanUpdatedFlash] = useState(false);

  // Full-screen exercise demo state (active day or all 30 catalog exercises)
  const [demoState, setDemoState] = useState<{
    source: 'plan' | 'library';
    index: number;
  } | null>(null);
  const [workoutActive, setWorkoutActive] = useState(false);

  // Menu modals (FigureModal has its own flag so it can open over Fullscreen demo)
  const [figureModalOpen, setFigureModalOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<MenuModalKind>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exercisesDrawerOpen, setExercisesDrawerOpen] = useState(false);
  const [exerciseQuery, setExerciseQuery] = useState('');
  const isSearchingExercises = exerciseQuery.trim() !== '';
  const exerciseResults = useMemo(
    () => searchExercises(exerciseQuery),
    [exerciseQuery]
  );

  // Mobile horizontal touch-swipe between Workout (0) and My Life (1)
  const mobileScreen: 0 | 1 = activeScreen === 1 ? 1 : 0;
  const [swipeOffsetPx, setSwipeOffsetPx] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const swipeRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    axis: 'x' | 'y' | null;
    blocked: boolean;
    lastOffset: number;
  } | null>(null);
  const drawerSwipeStartX = useRef<number | null>(null);
  const leftDrawerSwipeStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen && !exercisesDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setExercisesDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, exercisesDrawerOpen]);

  const handleStageTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    const blocked = Boolean(
      target?.closest('input, textarea, select, [data-no-swipe]')
    );
    const touch = e.touches[0];
    swipeRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
      axis: null,
      blocked,
      lastOffset: 0,
    };
  };

  const handleStageTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    const state = swipeRef.current;
    if (!state || state.blocked || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;

    if (state.axis === null) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      state.axis = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'x' : 'y';
      if (state.axis === 'x') setIsSwiping(true);
    }

    if (state.axis !== 'x') return;
    const atLeftEdge = mobileScreen === 0 && dx > 0;
    const atRightEdge = mobileScreen === 1 && dx < 0;
    const damped = atLeftEdge || atRightEdge ? dx * 0.2 : dx;
    state.lastOffset = damped;
    setSwipeOffsetPx(damped);
  };

  const handleStageTouchEnd = () => {
    const state = swipeRef.current;
    swipeRef.current = null;
    if (!state || state.axis !== 'x') {
      setIsSwiping(false);
      setSwipeOffsetPx(0);
      return;
    }

    const elapsed = Date.now() - state.startTime;
    const threshold = elapsed < 240 ? 32 : 60;
    if (state.lastOffset < -threshold && mobileScreen === 0) {
      setActiveScreen(1);
    } else if (state.lastOffset > threshold && mobileScreen === 1) {
      setActiveScreen(0);
    }
    setIsSwiping(false);
    setSwipeOffsetPx(0);
  };

  const plan = useMemo(() => generateWorkoutPlan(profile, lang), [profile, lang]);
  const multiDaySchedule = useMemo(
    () => buildMultiDaySchedule(profile, lang),
    [profile, lang]
  );
  const activeDay = multiDaySchedule[0];
  const t = UI_COPY[lang];
  const activePhenotype = profile.appearance.phenotype ?? 'europe';
  const headerAvatar = getAvatarPortrait(profile.appearance);
  const liveHeaderAvatarSrc = useRecoloredStudioImage(
    headerAvatar.src,
    profile.appearance.skinTone,
    profile.appearance.outfitColor,
    1.15,
    true,
    PHENOTYPES[activePhenotype].defaultSkin
  );

  const figureNotifVisit =
    visitCount <= 3 && !figureCustomized && !figureNotifDismissed
      ? visitCount
      : null;

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    // in the APK: status and navigation bar icons that stay readable in both themes
    if (Capacitor.isNativePlatform()) {
      SystemBars.setStyle({
        style: theme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
      }).catch(() => {});
    }
    try {
      window.localStorage.setItem('cc_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem('cc_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem('cc_profile_v2', JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'cc_notifications',
        JSON.stringify(notifications)
      );
    } catch {
      // ignore
    }
  }, [notifications]);

  const planDemoItems: FullscreenDemoItem[] = useMemo(
    () =>
      activeDay.exercises.map((ex) => ({
        id: ex.id,
        animationId: ex.animationId,
        title: `${ex.order}. ${ex.title}`,
        prescription: ex.prescription,
        cue: ex.cue,
        muscles: ex.muscles,
      })),
    [activeDay.exercises]
  );

  const libraryDemoItems: FullscreenDemoItem[] = useMemo(
    () =>
      EXERCISE_CATALOG.map((item) => {
        const groupLabel = MUSCLE_GROUP_LABELS[item.muscleGroup][lang];
        const unitLabel =
          item.mode === 'minutes'
            ? `${item.baseValue} min`
            : item.mode === 'seconds'
              ? `${item.baseSets} sets x ${item.baseValue} sec`
              : `${item.baseSets} sets x ${item.baseValue}`;
        return {
          id: item.id,
          animationId: item.animationId,
          title: item.title[lang],
          prescription: `${groupLabel} · ${unitLabel}`,
          cue: item.cue[lang],
          muscles: item.muscles[lang],
        };
      }),
    [lang]
  );

  const activeDemoItems =
    demoState?.source === 'library' ? libraryDemoItems : planDemoItems;

  const startScreenExercise =
    profile.equipment === 'kettlebell' && activeDay.exercises[1]
      ? activeDay.exercises[1]
      : activeDay.exercises[0];

  const previewAnimationId: ExerciseAnimationId =
    demoState && activeDemoItems[demoState.index]
      ? activeDemoItems[demoState.index].animationId
      : startScreenExercise?.animationId ?? 'hip_back_mobility';

  const markFigureCustomized = () => {
    setFigureCustomized(true);
    try {
      window.localStorage.setItem('cc_figure_customized', '1');
    } catch {
      // ignore
    }
  };

  const handleAppearanceChange = (next: FigureAppearance) => {
    setProfile((prev) => ({ ...prev, appearance: next }));
    markFigureCustomized();
  };

  const handleBodyTypeChange = (next: BodyType) => {
    setProfile((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, bodyType: next },
    }));
    markFigureCustomized();
  };

  const handleVisualStyleChange = (next: VisualStyle) => {
    setProfile((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, visualStyle: next },
    }));
  };

  const handleSelectPlanExercise = (animationId: ExerciseAnimationId) => {
    const idx = activeDay.exercises.findIndex(
      (ex) => ex.animationId === animationId
    );
    setDemoState({ source: 'plan', index: idx >= 0 ? idx : 0 });
  };

  const handleUpdatePlanFromLife = () => {
    setPlanUpdatedFlash(true);
    setActiveScreen(0);
    window.setTimeout(() => setPlanUpdatedFlash(false), 1800);
  };

  const ctaLabel =
    accessStatus === 'lifetime'
      ? t.topBar.ctaLifetimeActive
      : accessStatus === 'trial'
        ? t.topBar.ctaTrialActive
        : t.topBar.ctaTrial;

  const renderScreen = (index: 0 | 1 | 2) => {
    if (index === 0) {
      return (
        <PhoneFrame highlighted={planUpdatedFlash}>
          <DailyPlanScreen
            exercises={activeDay.exercises}
            profile={profile}
            lang={lang}
            figureNotifVisit={figureNotifVisit}
            paused={Boolean(demoState || workoutActive || figureModalOpen)}
            onSelectExerciseFullscreen={handleSelectPlanExercise}
            onOpenExercisesDrawer={() => {
              setExerciseQuery('');
              setExercisesDrawerOpen(true);
            }}
            onStartWorkoutFullscreen={() => setWorkoutActive(true)}
            onOpenFigureModal={() => setFigureModalOpen(true)}
            onDismissFigureNotif={() => setFigureNotifDismissed(true)}
          />
        </PhoneFrame>
      );
    }

    if (index === 1) {
      return (
        <PhoneFrame>
          <LifeCheckScreen
            profile={profile}
            plan={plan}
            lang={lang}
            onChange={setProfile}
            onUpdatePlan={handleUpdatePlanFromLife}
          />
        </PhoneFrame>
      );
    }

    return (
      <PhoneFrame>
        <MenuBlocksScreen
          lang={lang}
          theme={theme}
          appearance={profile.appearance}
          accessStatus={accessStatus}
          notifications={notifications}
          onOpenFigureModal={() => setFigureModalOpen(true)}
          onOpenPros={() => setActiveModal('pros')}
          onOpenGear={() => setActiveModal('gear')}
          onOpenAllDemos={() => setDemoState({ source: 'library', index: 0 })}
          onOpenAccess={() => setActiveModal('access')}
          onOpenOptions={() => setActiveModal('options')}
        />
      </PhoneFrame>
    );
  };

  return (
    <>
      {surface === 'site' ? (
        <LandingSite
          lang={lang}
          theme={theme}
          appearance={profile.appearance}
          accessStatus={accessStatus}
          onLaunchApp={openAppSurface}
          onOpenLibrary={() => setDemoState({ source: 'library', index: 0 })}
          onOpenAccess={() => setActiveModal('access')}
          onOpenFigureModal={() => setFigureModalOpen(true)}
          onOpenOptions={() => setActiveModal('options')}
          onBodyTypeChange={handleBodyTypeChange}
          onVisualStyleChange={handleVisualStyleChange}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
          onToggleLang={() => setLang((prev) => (prev === 'nl' ? 'en' : 'nl'))}
        />
      ) : (
        <div className="safe-pad h-dvh w-screen overflow-hidden flex flex-col bg-[#F5F6F2] dark:bg-[#10120F] sm:bg-[#E7EAE2] sm:dark:bg-[#0B0C0A] text-[#141712] dark:text-[#F3F4F0] select-none">
          {/* Top Navigation Bar (Compact on Mobile/APK, 3-Zone on Tablet/Desktop) */}
          <header className="h-12 sm:h-14 shrink-0 z-20 px-3 sm:px-6 border-b border-black/10 dark:border-white/[0.08] bg-[#F5F6F2]/95 dark:bg-[#0E100D]/95 backdrop-blur-md flex items-center justify-between gap-2 sm:gap-6">
            {/* Zone 1: Brand Wordmark (Returns to Website) */}
            <button
              type="button"
              onClick={openSiteSurface}
              className="font-display text-lg sm:text-2xl font-bold tracking-[0.06em] sm:tracking-[0.08em] whitespace-nowrap min-w-0 sm:shrink-0 cursor-pointer hover:text-[#EA580C] transition-colors truncate"
            >
              {t.brand}
            </button>

            {/* Zone 2: Desktop/Tablet Screen Navigation (Hidden on Mobile where bottom tabs live) */}
            <nav
              aria-label="Screen navigation"
              className="hidden sm:flex items-center gap-3 min-w-0"
            >
              <button
                type="button"
                onClick={openSiteSurface}
                className="inline-flex h-8 px-2.5 rounded-md border border-black/10 dark:border-white/10 hover:border-[#EA580C]/60 text-xs font-semibold text-[#4C5347] dark:text-[#A5ACA0] items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Website</span>
              </button>

              <div className="hidden xl:inline-flex items-center p-0.5 rounded-lg bg-black/5 dark:bg-white/[0.06] border border-black/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setViewMode('flatlay')}
                  className={`h-8 px-3 rounded-md text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    viewMode === 'flatlay'
                      ? 'bg-[#4A5D3F] text-white'
                      : 'text-[#4C5347] dark:text-[#A5ACA0]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{t.topBar.modeFlatlay}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('focus')}
                  className={`h-8 px-3 rounded-md text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    viewMode === 'focus'
                      ? 'bg-[#4A5D3F] text-white'
                      : 'text-[#4C5347] dark:text-[#A5ACA0]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{t.topBar.modeFocus}</span>
                </button>
              </div>

              <div
                className={`items-center p-0.5 rounded-lg bg-black/5 dark:bg-white/[0.06] border border-black/10 dark:border-white/10 ${
                  viewMode === 'focus' ? 'inline-flex' : 'inline-flex xl:hidden'
                }`}
              >
                {t.topBar.screenTabs.map((label, idx) => {
                  const screenIdx = idx as 0 | 1 | 2;
                  const active = activeScreen === screenIdx;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setActiveScreen(screenIdx)}
                      className={`h-8 px-2.5 sm:px-3 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#4A5D3F] text-white'
                          : 'text-[#4C5347] dark:text-[#A5ACA0]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* Zone 3: Live Avatar Badge + Desktop CTA + Mobile Hamburger Menu */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setFigureModalOpen(true)}
                aria-label={
                  lang === 'nl' ? 'Avatar aanpassen' : 'Customize Avatar'
                }
                className="h-8 w-8 rounded-full overflow-hidden ring-2 ring-[#EA580C]/75 hover:ring-[#EA580C] shrink-0 cursor-pointer transition-all bg-[#0D100C]"
              >
                <img
                  src={liveHeaderAvatarSrc}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${headerAvatar.posClass}`}
                />
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('access')}
                className="hidden sm:inline-flex items-center h-9 px-4 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold tracking-wide whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {ctaLabel}
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Menu"
                aria-expanded={mobileMenuOpen}
                className="sm:hidden h-8 w-8 rounded-lg border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/[0.06] text-[#141712] dark:text-[#F3F4F0] flex items-center justify-center cursor-pointer"
              >
                <Menu className="w-4.5 h-4.5" />
              </button>
            </div>
          </header>

          {/* Main Stage: Swipeable 2-Screen App on Mobile/APK, Tactical Workbench on Tablet/Desktop */}
          <main className="relative flex-1 min-h-0 overflow-hidden flex items-center justify-center p-0 sm:p-5">
            <img
              src={ASSETS.workbenchBg}
              alt=""
              aria-hidden="true"
              className="hidden sm:block absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-0 bg-[#ECEFE7]/68 dark:bg-[#090B08]/58 backdrop-blur-[1px] pointer-events-none transition-colors duration-300"
            />

            {planUpdatedFlash && (
              <div
                role="status"
                className="absolute top-3 left-1/2 -translate-x-1/2 z-30 h-9 px-4 rounded-lg bg-[#4A5D3F] text-white text-xs font-semibold flex items-center gap-2 shadow-xl whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                <span>{t.screen2.updatedFlash}</span>
              </div>
            )}

            {/* Mobile (< sm): Smooth Horizontal Touch-Swipe between Daily Plan & My Life */}
            <div
              className="sm:hidden relative z-10 w-full h-full min-h-0 overflow-hidden touch-pan-y"
              onTouchStart={handleStageTouchStart}
              onTouchMove={handleStageTouchMove}
              onTouchEnd={handleStageTouchEnd}
              onTouchCancel={handleStageTouchEnd}
            >
              <div
                className={`flex w-full h-full min-h-0 ${
                  isSwiping ? '' : 'transition-transform duration-250 ease-out'
                }`}
                style={{
                  transform: `translate3d(calc(-${mobileScreen * 100}% + ${swipeOffsetPx}px), 0, 0)`,
                }}
              >
                <div className="w-full h-full shrink-0 min-h-0 flex">
                  {renderScreen(0)}
                </div>
                <div className="w-full h-full shrink-0 min-h-0 flex">
                  {renderScreen(1)}
                </div>
              </div>
            </div>

            {/* Tablet & Desktop (>= sm): Flatlay 3-Phone Showcase or Focus Mode */}
            {viewMode === 'flatlay' ? (
              <>
                <div className="relative z-10 hidden xl:grid xl:grid-cols-3 gap-6 w-full max-w-[1120px] h-full items-center justify-items-center">
                  {renderScreen(0)}
                  {renderScreen(1)}
                  {renderScreen(2)}
                </div>

                <div className="relative z-10 hidden sm:flex xl:hidden w-full h-full min-h-0 items-center justify-center">
                  {renderScreen(activeScreen)}
                </div>
              </>
            ) : (
              <div className="relative z-10 hidden sm:flex w-full h-full min-h-0 items-center justify-center">
                {renderScreen(activeScreen)}
              </div>
            )}
          </main>

          {/* Native Mobile Bottom Navigation Bar (2 Swipeable Screens: Daily Plan <-> My Life) */}
          <nav
            aria-label="Mobile navigation"
            className="sm:hidden shrink-0 z-20 border-t border-black/10 dark:border-white/[0.08] bg-[#F5F6F2] dark:bg-[#0E100D] px-3 py-1.5"
          >
            <div className="grid grid-cols-2 gap-2">
              {t.topBar.screenTabs.slice(0, 2).map((label, idx) => {
                const screenIdx = idx as 0 | 1;
                const active = mobileScreen === screenIdx;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setActiveScreen(screenIdx)}
                    className={`h-10 rounded-lg text-xs font-bold tracking-wide transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      active
                        ? 'bg-[#4A5D3F] text-white'
                        : 'bg-black/[0.04] dark:bg-white/[0.05] text-[#4C5347] dark:text-[#A5ACA0]'
                    }`}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Mobile Hamburger Menu Slide-Over Drawer */}
          {mobileMenuOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t.screen3.title}
              className="sm:hidden fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-[2px]"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setMobileMenuOpen(false);
              }}
              onTouchStart={(e) => {
                if (e.touches.length === 1) {
                  drawerSwipeStartX.current = e.touches[0].clientX;
                }
              }}
              onTouchEnd={(e) => {
                if (drawerSwipeStartX.current !== null && e.changedTouches.length === 1) {
                  const dx = e.changedTouches[0].clientX - drawerSwipeStartX.current;
                  if (dx > 60) setMobileMenuOpen(false);
                }
                drawerSwipeStartX.current = null;
              }}
            >
              <div className="safe-pad w-[min(90vw,360px)] h-full bg-[#F5F6F2] dark:bg-[#10120F] border-l border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-black/10 dark:border-white/[0.08] shrink-0">
                  <span className="font-display text-lg font-bold tracking-wider">
                    {t.screen3.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label={t.modals.close}
                    className="h-8 w-8 rounded-lg bg-black/5 dark:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto pt-1">
                  <MenuBlocksScreen
                    lang={lang}
                    theme={theme}
                    appearance={profile.appearance}
                    accessStatus={accessStatus}
                    notifications={notifications}
                    hideHeader
                    onOpenFigureModal={() => {
                      setMobileMenuOpen(false);
                      setFigureModalOpen(true);
                    }}
                    onOpenPros={() => {
                      setMobileMenuOpen(false);
                      setActiveModal('pros');
                    }}
                    onOpenGear={() => {
                      setMobileMenuOpen(false);
                      setActiveModal('gear');
                    }}
                    onOpenAllDemos={() => {
                      setMobileMenuOpen(false);
                      setDemoState({ source: 'library', index: 0 });
                    }}
                    onOpenAccess={() => {
                      setMobileMenuOpen(false);
                      setActiveModal('access');
                    }}
                    onOpenOptions={() => {
                      setMobileMenuOpen(false);
                      setActiveModal('options');
                    }}
                  />
                </div>

                <div className="px-3.5 py-2 border-t border-black/10 dark:border-white/[0.08] shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openSiteSurface();
                    }}
                    className="w-full h-9 rounded-lg border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04] text-xs font-semibold text-[#4C5347] dark:text-[#A5ACA0] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Website</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Left Slide-In Exercises Drawer */}
          {exercisesDrawerOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t.screen1.exercisesBtn}
              className="fixed inset-0 z-40 flex justify-start bg-black/60 backdrop-blur-[2px]"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setExercisesDrawerOpen(false);
              }}
              onTouchStart={(e) => {
                if (e.touches.length === 1) {
                  leftDrawerSwipeStartX.current = e.touches[0].clientX;
                }
              }}
              onTouchEnd={(e) => {
                if (
                  leftDrawerSwipeStartX.current !== null &&
                  e.changedTouches.length === 1
                ) {
                  const dx =
                    e.changedTouches[0].clientX - leftDrawerSwipeStartX.current;
                  if (dx < -60) setExercisesDrawerOpen(false);
                }
                leftDrawerSwipeStartX.current = null;
              }}
            >
              <div className="safe-pad w-[min(86vw,340px)] h-full bg-[#F5F6F2] dark:bg-[#10120F] border-r border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-black/10 dark:border-white/[0.08] shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xl font-bold tracking-wider">
                      {t.screen1.exercisesBtn}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#3E5034] dark:text-[#9AB887]">
                      {profile.duration}m
                    </span>
                    {profile.equipment === 'kettlebell' && (
                      <span className="font-mono text-[11px] font-bold text-[#EA580C]">
                        KB
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setExercisesDrawerOpen(false)}
                    aria-label={t.modals.close}
                    className="h-8 w-8 rounded-lg bg-black/5 dark:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="px-3.5 pt-3 shrink-0">
                  <div className="relative">
                    <Search
                      aria-hidden="true"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5C6458] dark:text-[#9EA699] pointer-events-none"
                    />
                    <input
                      type="text"
                      inputMode="search"
                      enterKeyHint="search"
                      autoComplete="off"
                      value={exerciseQuery}
                      onChange={(e) => setExerciseQuery(e.target.value)}
                      placeholder={t.screen1.searchPlaceholder}
                      aria-label={t.screen1.searchPlaceholder}
                      className="w-full h-11 pl-9 pr-11 rounded-xl bg-white dark:bg-[#161914] border border-black/10 dark:border-white/[0.08] text-base outline-none focus:border-[#EA580C]"
                    />
                    {exerciseQuery !== '' && (
                      <button
                        type="button"
                        onClick={() => setExerciseQuery('')}
                        aria-label={t.screen1.searchClear}
                        className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2">
                  {isSearchingExercises && (
                    <p role="status" className="text-xs text-[#5C6458] dark:text-[#9EA699]">
                      {t.screen1.searchCount(exerciseResults.length)}
                    </p>
                  )}
                  {isSearchingExercises &&
                    exerciseResults.map(({ index, item }) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setExercisesDrawerOpen(false);
                          setDemoState({ source: 'library', index });
                        }}
                        className="w-full text-left rounded-xl border bg-white dark:bg-[#161914] border-black/10 dark:border-white/[0.08] hover:border-[#EA580C]/60 transition-colors px-3 py-2.5 cursor-pointer"
                      >
                        <span className="block text-xs font-semibold leading-snug">
                          {item.title[lang]}
                        </span>
                        <span className="block text-[11px] text-[#5C6458] dark:text-[#9EA699] mt-0.5">
                          {item.muscles[lang].join(' · ')}
                        </span>
                      </button>
                    ))}
                  {!isSearchingExercises && activeDay.exercises.map((ex) => (
                    <div
                      key={ex.id}
                      className="rounded-xl border bg-white dark:bg-[#161914] border-black/10 dark:border-white/[0.08] hover:border-[#EA580C]/60 transition-colors flex items-center gap-2.5 px-3 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setExercisesDrawerOpen(false);
                          handleSelectPlanExercise(ex.animationId);
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="text-xs font-semibold leading-snug truncate">
                          {ex.order}. {ex.title}
                        </div>
                        <div className="font-mono text-[11px] tabular-nums text-[#EA580C] mt-0.5">
                          {ex.prescription}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setExercisesDrawerOpen(false);
                          handleSelectPlanExercise(ex.animationId);
                        }}
                        aria-label={t.screen1.tapHint}
                        className="w-7 h-7 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] text-[#5C6458] dark:text-[#9EA699] hover:text-[#EA580C] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="px-3.5 py-3 border-t border-black/10 dark:border-white/[0.08] shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setExercisesDrawerOpen(false);
                      setWorkoutActive(true);
                    }}
                    className="w-full h-11 rounded-xl bg-[#EA580C] hover:bg-[#F97316] active:scale-[0.98] text-white font-display text-xl font-bold tracking-[0.12em] flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{t.screen1.startBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Full-Screen Exercise Demo (Opens Automatically on Exercise Selection) */}
      {demoState && (
        <FullscreenDemoModal
          items={activeDemoItems}
          activeIndex={demoState.index}
          appearance={profile.appearance}
          lang={lang}
          onSelectIndex={(idx) =>
            setDemoState((prev) => (prev ? { ...prev, index: idx } : null))
          }
          onBodyTypeChange={handleBodyTypeChange}
          onVisualStyleChange={handleVisualStyleChange}
          onOpenColorPicker={() => setFigureModalOpen(true)}
          onClose={() => setDemoState(null)}
        />
      )}

      {/* Full-Screen Guided Workout Timer */}
      {workoutActive && (
        <FullscreenWorkoutModal
          exercises={activeDay.exercises}
          appearance={profile.appearance}
          lang={lang}
          onBodyTypeChange={handleBodyTypeChange}
          onVisualStyleChange={handleVisualStyleChange}
          onOpenColorPicker={() => setFigureModalOpen(true)}
          onExerciseDone={() => {}}
          onClose={() => setWorkoutActive(false)}
        />
      )}

      {/* Menu Modals */}
      {figureModalOpen && (
        <FigureModal
          appearance={profile.appearance}
          previewAnimationId={previewAnimationId}
          lang={lang}
          onChange={handleAppearanceChange}
          onClose={() => setFigureModalOpen(false)}
        />
      )}

      {activeModal === 'pros' && (
        <ProsModal
          plan={plan}
          lang={lang}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'gear' && (
        <GearModal lang={lang} onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'access' && (
        <AccessModal
          accessStatus={accessStatus}
          lang={lang}
          onActivateTrial={() => setAccessStatus('trial')}
          onUnlockLifetime={() => setAccessStatus('lifetime')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'options' && (
        <OptionsModal
          theme={theme}
          lang={lang}
          notifications={notifications}
          onChangeTheme={setTheme}
          onChangeLang={setLang}
          onChangeNotifications={setNotifications}
          onOpenFigureModal={() => setFigureModalOpen(true)}
          onClose={() => setActiveModal(null)}
        />
      )}
    </>
  );
}
