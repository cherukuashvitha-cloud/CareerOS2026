import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { BotPage } from './components/BotPage';
import { CareerQuiz, type StudentDetailsPayload } from './components/CareerQuiz';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { OpportunitiesPage } from './components/OpportunitiesPage';
import { RouteMapPage } from './components/RouteMapPage';
import { ScorePage } from './components/ScorePage';
import {
  DEFAULT_DISPLAY_PREFS,
  DEFAULT_PROFILE,
  FONT_OPTIONS,
  OPPORTUNITIES_CATALOG,
  STARTER_ROUTES,
  getDaysUntil,
} from './data/careerData';
import type {
  AppSection,
  AuthUser,
  DisplayPreferences,
  LearningRoute,
  QuizAnswers,
  RouteStep,
  StudentProfile,
} from './types';

const STORAGE_KEYS = {
  profile: 'mindpath_profile_v1',
  routes: 'mindpath_routes_v1',
  progress: 'mindpath_progress_v1',
  display: 'mindpath_display_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

const SECTION_LABELS: Record<AppSection, string> = {
  home: 'Home dashboard',
  route: 'Learning Route Map',
  score: 'Learning Score & Graphs',
  opportunities: 'Opportunities Explorer',
  bot: 'MindPath Bot',
};

export default function App() {
  const [profile, setProfile] = useState<StudentProfile>(() =>
    readStorage<StudentProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  );
  const [routesByTopic, setRoutesByTopic] = useState<Record<string, LearningRoute>>(() => ({
    ...STARTER_ROUTES,
    ...readStorage<Record<string, LearningRoute>>(STORAGE_KEYS.routes, {}),
  }));
  const [progressByTopic, setProgressByTopic] = useState<Record<string, string[]>>(() =>
    readStorage<Record<string, string[]>>(STORAGE_KEYS.progress, {})
  );
  const [displayPrefs, setDisplayPrefs] = useState<DisplayPreferences>(() =>
    readStorage<DisplayPreferences>(STORAGE_KEYS.display, DEFAULT_DISPLAY_PREFS)
  );

  // Session auth token kept strictly in memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [authInitialMode, setAuthInitialMode] = useState<'register' | 'login'>('register');

  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [showQuiz, setShowQuiz] = useState<boolean>(
    () => !profile.hasCompletedDetails || !profile.hasCompletedQuiz
  );
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [prefilledBotQuestion, setPrefilledBotQuestion] = useState<string | null>(null);
  const [navAnnouncement, setNavAnnouncement] = useState('');
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function checkAuthStatus() {
      try {
        const res = await fetch('/api/auth/status');
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setAuthInitialMode(data.hasRegisteredAccounts ? 'login' : 'register');
          }
        }
      } catch {
        // Default to register mode if status check is unavailable
      } finally {
        if (!cancelled) {
          setIsCheckingAuth(false);
        }
      }
    }
    void checkAuthStatus();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.profile, profile);
  }, [profile]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.routes, routesByTopic);
  }, [routesByTopic]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.progress, progressByTopic);
  }, [progressByTopic]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.display, displayPrefs);
    const root = document.documentElement;
    root.classList.toggle('dark', displayPrefs.theme === 'dark');
    const selectedFont =
      FONT_OPTIONS.find((f) => f.id === displayPrefs.font) ?? FONT_OPTIONS[0];
    root.style.setProperty('--app-font-body', selectedFont.bodyFamily);
    root.style.setProperty('--app-font-display', selectedFont.displayFamily);
  }, [displayPrefs]);

  const fetchCustomRoute = useCallback(
    async (
      topic: string,
      studentCtx: Pick<StudentProfile, 'course' | 'college' | 'educationLevel' | 'gradeOrYear'>,
      quizAnswers: QuizAnswers
    ) => {
      if (!authToken) return;
      setIsLoadingRoute(true);
      setRouteError(null);
      try {
        const response = await fetch('/api/route/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            topic,
            course: studentCtx.course,
            college: studentCtx.college,
            educationLevel: studentCtx.educationLevel,
            gradeOrYear: studentCtx.gradeOrYear,
            quizAnswers,
          }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || `Could not build a route for ${topic}.`);
        }
        setRoutesByTopic((prev) => ({
          ...prev,
          [topic]: data as LearningRoute,
        }));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to generate custom route.';
        setRouteError(msg);
      } finally {
        setIsLoadingRoute(false);
      }
    },
    [authToken]
  );

  const findStarterRoute = useCallback((topic: string): LearningRoute | undefined => {
    if (STARTER_ROUTES[topic]) return STARTER_ROUTES[topic];
    const lower = topic.trim().toLowerCase();
    const matchedKey = Object.keys(STARTER_ROUTES).find((k) => k.toLowerCase() === lower);
    return matchedKey ? STARTER_ROUTES[matchedKey] : undefined;
  }, []);

  // Automatically fetch a personalized route whenever selectedTopic lacks one (once authenticated)
  useEffect(() => {
    if (!authToken) return;
    const topic = profile.selectedTopic.trim();
    if (!topic) return;
    if (!routesByTopic[topic] && !findStarterRoute(topic)) {
      void fetchCustomRoute(
        topic,
        {
          course: profile.course,
          college: profile.college,
          educationLevel: profile.educationLevel,
          gradeOrYear: profile.gradeOrYear,
        },
        profile.quizAnswers
      );
    } else {
      setRouteError(null);
    }
  }, [
    authToken,
    profile.selectedTopic,
    profile.course,
    profile.college,
    profile.educationLevel,
    profile.gradeOrYear,
    profile.quizAnswers,
    routesByTopic,
    fetchCustomRoute,
    findStarterRoute,
  ]);

  const currentRoute: LearningRoute = useMemo(() => {
    const topic = profile.selectedTopic.trim();
    if (!topic) {
      return {
        topic: '',
        overview: '',
        steps: [],
        generatedAt: '',
      };
    }
    return (
      routesByTopic[topic] ??
      findStarterRoute(topic) ?? {
        topic,
        overview: `Preparing your personalised 7-step learning route for ${topic}.`,
        steps: [],
        generatedAt: new Date().toISOString(),
      }
    );
  }, [profile.selectedTopic, routesByTopic, findStarterRoute]);

  const completedStepIds = progressByTopic[profile.selectedTopic] ?? [];

  const upcomingCount = useMemo(
    () => OPPORTUNITIES_CATALOG.filter((opp) => getDaysUntil(opp.deadlineISO) >= 0).length,
    []
  );

  const handleAuthenticated = (token: string, user: AuthUser) => {
    setAuthToken(token);
    setAuthUser(user);
    setNavAnnouncement(`Signed in to MindPath as ${user.identifier}`);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    setAuthInitialMode('login');
    setActiveSection('home');
    setNavAnnouncement('Signed out of MindPath');
  };

  const handleSelectSection = (section: AppSection) => {
    setShowQuiz(false);
    setActiveSection(section);
    setNavAnnouncement(`Navigated to ${SECTION_LABELS[section]}`);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  const handleSaveDetails = (details: StudentDetailsPayload) => {
    setProfile((prev) => ({
      ...prev,
      name: details.name || prev.name,
      college: details.college,
      educationLevel: details.educationLevel,
      gradeOrYear: details.gradeOrYear,
      course: details.course,
      hasCompletedDetails: true,
    }));
  };

  const handleQuizComplete = (
    topic: string,
    answers: QuizAnswers,
    subjectScores: StudentProfile['subjectScores']
  ) => {
    const cleanTopic = topic.trim();
    setProfile((prev) => ({
      ...prev,
      selectedTopic: cleanTopic,
      hasCompletedDetails: true,
      hasCompletedQuiz: true,
      quizAnswers: answers,
      subjectScores,
    }));
    setShowQuiz(false);
    setActiveSection('route');
    setNavAnnouncement(`Built Route Map for ${cleanTopic}`);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  const handleSkipQuiz = () => {
    setProfile((prev) => ({
      ...prev,
      hasCompletedDetails: true,
      hasCompletedQuiz: true,
    }));
    setShowQuiz(false);
    setActiveSection('home');
    setNavAnnouncement('Skipped onboarding to Home dashboard');
  };

  const handleUpdateProfile = (updates: Partial<StudentProfile>) => {
    setProfile((prev) => ({
      ...prev,
      ...updates,
      selectedTopic:
        typeof updates.selectedTopic === 'string'
          ? updates.selectedTopic.trim() || prev.selectedTopic
          : prev.selectedTopic,
    }));
  };

  const handleUpdateDisplayPrefs = (updates: Partial<DisplayPreferences>) => {
    setDisplayPrefs((prev) => ({ ...prev, ...updates }));
  };

  const handleToggleStepComplete = (stepId: string) => {
    const topic = profile.selectedTopic;
    if (!topic.trim()) return;
    setProgressByTopic((prev) => {
      const current = prev[topic] ?? [];
      const exists = current.includes(stepId);
      const updated = exists ? current.filter((id) => id !== stepId) : [...current, stepId];
      return { ...prev, [topic]: updated };
    });
  };

  const handleAskBotAboutStep = (step: RouteStep) => {
    setPrefilledBotQuestion(
      `I'm on Step ${step.stepNumber} ("${step.title}") for ${profile.selectedTopic}. Can you explain this simply and suggest a good way to practice it?`
    );
    setActiveSection('bot');
    setNavAnnouncement('Opened MindPath Bot with a question about your current step');
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#ECEBFA] dark:bg-[#131124] text-[#221F3B] dark:text-[#F4F2FF] flex items-center justify-center p-6">
        <div role="status" className="rounded-2xl clay-card px-6 py-5 flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-[#6F31E2] dark:text-[#C4B5FD]" aria-hidden="true" />
          <span className="text-sm font-medium">Loading MindPath...</span>
        </div>
      </div>
    );
  }

  if (!authToken) {
    return (
      <div className="min-h-screen bg-[#ECEBFA] dark:bg-[#131124] text-[#221F3B] dark:text-[#F4F2FF]">
        <AuthScreen initialMode={authInitialMode} onAuthenticated={handleAuthenticated} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#ECEBFA] dark:bg-[#131124] text-[#221F3B] dark:text-[#F4F2FF] flex flex-col">
      <a
        href="#main-content"
        onClick={() => mainRef.current?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[#221F3B] focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {navAnnouncement}
      </div>

      <Navbar
        activeSection={activeSection}
        selectedTopic={profile.selectedTopic}
        onSelectSection={handleSelectSection}
        onQuickTopicClick={() => handleSelectSection('route')}
      />

      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="flex-1 pb-24 md:pb-10 focus:outline-none"
      >
        {showQuiz ? (
          <CareerQuiz
            initialProfile={profile}
            authToken={authToken}
            onSaveDetails={handleSaveDetails}
            onComplete={handleQuizComplete}
            onSkip={handleSkipQuiz}
          />
        ) : (
          <>
            {activeSection === 'home' && (
              <HomePage
                profile={profile}
                route={currentRoute}
                completedStepIds={completedStepIds}
                upcomingCount={upcomingCount}
                authUser={authUser}
                displayPrefs={displayPrefs}
                onUpdateDisplayPrefs={handleUpdateDisplayPrefs}
                onUpdateProfile={handleUpdateProfile}
                onNavigate={handleSelectSection}
                onRetakeQuiz={() => {
                  setShowQuiz(true);
                  window.scrollTo?.({ top: 0, behavior: 'smooth' });
                }}
                onLogout={handleLogout}
              />
            )}

            {activeSection === 'route' && (
              <RouteMapPage
                selectedTopic={profile.selectedTopic}
                route={currentRoute}
                completedStepIds={completedStepIds}
                isLoadingRoute={isLoadingRoute}
                routeError={routeError}
                onToggleStepComplete={handleToggleStepComplete}
                onChangeTopic={(newTopic) => handleUpdateProfile({ selectedTopic: newTopic })}
                onRetryRoute={() =>
                  void fetchCustomRoute(
                    profile.selectedTopic,
                    {
                      course: profile.course,
                      college: profile.college,
                      educationLevel: profile.educationLevel,
                      gradeOrYear: profile.gradeOrYear,
                    },
                    profile.quizAnswers
                  )
                }
                onAskMentorAboutStep={handleAskBotAboutStep}
              />
            )}

            {activeSection === 'score' && (
              <ScorePage
                selectedTopic={profile.selectedTopic}
                route={currentRoute}
                completedStepIds={completedStepIds}
                progressByTopic={progressByTopic}
                routesByTopic={routesByTopic}
                subjectScores={profile.subjectScores ?? []}
                onToggleStepComplete={handleToggleStepComplete}
                onGoToRoute={() => handleSelectSection('route')}
                onSelectTopic={(topic) => {
                  handleUpdateProfile({ selectedTopic: topic });
                  handleSelectSection('route');
                }}
              />
            )}

            {activeSection === 'opportunities' && (
              <OpportunitiesPage selectedTopic={profile.selectedTopic} />
            )}

            {activeSection === 'bot' && (
              <BotPage
                profile={profile}
                route={currentRoute}
                completedStepIds={completedStepIds}
                authToken={authToken}
                prefilledQuestion={prefilledBotQuestion}
                onClearPrefilledQuestion={() => setPrefilledBotQuestion(null)}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
