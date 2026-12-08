import { useEffect, useMemo, useState } from 'react';
import { Check, Globe, LayoutGrid, Smartphone } from 'lucide-react';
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
  UI_COPY,
  generateWorkoutPlan,
} from './data/translations';
import type {
  AccessStatus,
  BodyType,
  ExerciseAnimationId,
  FigureAppearance,
  Language,
  NotificationPrefs,
  ThemeMode,
  UserProfile,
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
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  // Sync browser back/forward between Website (/) and Live App (#app)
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

  // First 3 logins figure customization notification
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

  const plan = useMemo(() => generateWorkoutPlan(profile, lang), [profile, lang]);
  const multiDaySchedule = useMemo(
    () => buildMultiDaySchedule(profile, lang),
    [profile, lang]
  );
  const activeDay = multiDaySchedule[selectedDayIndex] ?? multiDaySchedule[0];
  const t = UI_COPY[lang];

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

  const previewAnimationId: ExerciseAnimationId =
    demoState && activeDemoItems[demoState.index]
      ? activeDemoItems[demoState.index].animationId
      : activeDay.exercises[0]?.animationId ?? 'hip_back_mobility';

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

  const handleToggleChecked = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleMarkDone = (id: string) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleSelectPlanExercise = (animationId: ExerciseAnimationId) => {
    const idx = activeDay.exercises.findIndex(
      (ex) => ex.animationId === animationId
    );
    setDemoState({ source: 'plan', index: idx >= 0 ? idx : 0 });
  };

  const handleUpdatePlanFromLife = () => {
    setCheckedIds([]);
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
            days={multiDaySchedule}
            selectedDayIndex={selectedDayIndex}
            onSelectDay={setSelectedDayIndex}
            profile={profile}
            lang={lang}
            checkedIds={checkedIds}
            figureNotifVisit={figureNotifVisit}
            onToggleChecked={handleToggleChecked}
            onSelectExerciseFullscreen={handleSelectPlanExercise}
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
          accessStatus={accessStatus}
          notifications={notifications}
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

            {/* Zone 3: Single Primary CTA */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={openSiteSurface}
                aria-label="Website"
                className="sm:hidden h-8 w-8 rounded-lg border border-black/10 dark:border-white/10 text-[#4C5347] dark:text-[#A5ACA0] flex items-center justify-center cursor-pointer"
              >
                <Globe className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('access')}
                className="h-8 sm:h-9 px-3 sm:px-4 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white text-[11px] sm:text-xs font-bold tracking-wide whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {ctaLabel}
              </button>
            </div>
          </header>

          {/* Main Stage: Full-bleed App on Mobile/APK, Tactical Workbench on Tablet/Desktop */}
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

            {viewMode === 'flatlay' ? (
              <>
                <div className="relative z-10 hidden xl:grid xl:grid-cols-3 gap-6 w-full max-w-[1120px] h-full items-center justify-items-center">
                  {renderScreen(0)}
                  {renderScreen(1)}
                  {renderScreen(2)}
                </div>

                <div className="relative z-10 flex xl:hidden w-full h-full min-h-0 items-center justify-center">
                  {renderScreen(activeScreen)}
                </div>
              </>
            ) : (
              <div className="relative z-10 flex w-full h-full min-h-0 items-center justify-center">
                {renderScreen(activeScreen)}
              </div>
            )}
          </main>

          {/* Native Mobile Bottom Navigation Bar (Visible on Mobile & APK) */}
          <nav
            aria-label="Mobile navigation"
            className="sm:hidden shrink-0 z-20 border-t border-black/10 dark:border-white/[0.08] bg-[#F5F6F2] dark:bg-[#0E100D] px-3 py-1.5"
          >
            <div className="grid grid-cols-3 gap-1.5">
              {t.topBar.screenTabs.map((label, idx) => {
                const screenIdx = idx as 0 | 1 | 2;
                const active = activeScreen === screenIdx;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setActiveScreen(screenIdx)}
                    className={`h-10 rounded-lg text-xs font-bold tracking-wide transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#4A5D3F] text-white'
                        : 'bg-black/[0.04] dark:bg-white/[0.05] text-[#4C5347] dark:text-[#A5ACA0]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </nav>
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
          onOpenColorPicker={() => setFigureModalOpen(true)}
          onExerciseDone={handleMarkDone}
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
