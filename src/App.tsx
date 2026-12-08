import { useEffect, useMemo, useState } from 'react';
import { Check, LayoutGrid, Smartphone } from 'lucide-react';
import {
  FullscreenDemoModal,
  FullscreenWorkoutModal,
  type FullscreenDemoItem,
} from './components/FullscreenExerciseModal';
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
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [profile, setProfile] = useState<UserProfile>(getInitialProfile);
  const [notifications, setNotifications] = useState<NotificationPrefs>(
    getInitialNotifications
  );
  const [accessStatus, setAccessStatus] = useState<AccessStatus>('preview');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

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
    <div className="safe-pad h-dvh w-screen overflow-hidden flex flex-col bg-[#E7EAE2] dark:bg-[#0B0C0A] text-[#141712] dark:text-[#F3F4F0] select-none">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="h-14 shrink-0 z-20 px-2 sm:px-6 border-b border-black/10 dark:border-white/[0.08] bg-[#F5F6F2]/92 dark:bg-[#0E100D]/92 backdrop-blur-md flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Brand Wordmark */}
        {/* On a phone the header is just the screen tabs: the brand is on each screen, the offer in Menu */}
        <span className="max-sm:hidden font-display text-xl sm:text-2xl font-bold tracking-[0.09em] whitespace-nowrap shrink-0">
          {t.brand}
        </span>

        {/* Zone 2: Single-Line View / Screen Navigation */}
        <nav
          aria-label="Screen navigation"
          className="flex items-center gap-4 min-w-0 max-sm:flex-1"
        >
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
            } max-sm:flex max-sm:w-full`}
          >
            {t.topBar.screenTabs.map((label, idx) => {
              const screenIdx = idx as 0 | 1 | 2;
              const active = activeScreen === screenIdx;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setActiveScreen(screenIdx)}
                  className={`h-8 px-2.5 sm:px-3 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors max-sm:flex-1 ${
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
        <button
          type="button"
          onClick={() => setActiveModal('access')}
          className="max-sm:hidden h-9 px-3.5 sm:px-4 rounded-lg bg-[#EA580C] hover:bg-[#F97316] text-white text-xs font-bold tracking-wide whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          {ctaLabel}
        </button>
      </header>

      {/* Zero-Scroll Rugged Tactical Workbench Stage */}
      <main className="relative flex-1 min-h-0 overflow-hidden flex items-center justify-center p-0 sm:p-5">
        <img
          src={ASSETS.workbenchBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#ECEFE7]/68 dark:bg-[#090B08]/58 backdrop-blur-[1px] pointer-events-none transition-colors duration-300"
        />

        {planUpdatedFlash && (
          <div
            role="status"
            className="absolute top-3 left-1/2 -translate-x-1/2 z-30 h-9 px-4 rounded-lg bg-[#4A5D3F] text-white text-xs font-semibold flex items-center gap-2 shadow-xl"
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

            <div className="relative z-10 flex xl:hidden w-full h-full items-center justify-center">
              {renderScreen(activeScreen)}
            </div>
          </>
        ) : (
          <div className="relative z-10 flex w-full h-full items-center justify-center">
            {renderScreen(activeScreen)}
          </div>
        )}
      </main>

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
    </div>
  );
}
