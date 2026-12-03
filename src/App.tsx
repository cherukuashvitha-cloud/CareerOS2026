import { useCallback, useEffect, useMemo, useState } from 'react';
import { CareerQuiz } from './components/CareerQuiz';
import { HomePage } from './components/HomePage';
import { MentorPage } from './components/MentorPage';
import { Navbar } from './components/Navbar';
import { OpportunitiesPage } from './components/OpportunitiesPage';
import { RouteMapPage } from './components/RouteMapPage';
import {
  DEFAULT_PROFILE,
  OPPORTUNITIES_CATALOG,
  STARTER_ROUTES,
  getDaysUntil,
} from './data/careerData';
import type {
  AppSection,
  LearningRoute,
  QuizAnswers,
  RouteStep,
  StudentProfile,
} from './types';

const STORAGE_KEYS = {
  profile: 'careeros_profile_v2',
  routes: 'careeros_routes_v2',
  progress: 'careeros_progress_v2',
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

  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [showQuiz, setShowQuiz] = useState<boolean>(() => !profile.hasCompletedQuiz);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [prefilledMentorQuestion, setPrefilledMentorQuestion] = useState<string | null>(null);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.profile, profile);
  }, [profile]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.routes, routesByTopic);
  }, [routesByTopic]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.progress, progressByTopic);
  }, [progressByTopic]);

  const fetchCustomRoute = useCallback(
    async (topic: string, course: string, quizAnswers: QuizAnswers) => {
      setIsLoadingRoute(true);
      setRouteError(null);
      try {
        const response = await fetch('/api/route/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic, course, quizAnswers }),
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
    []
  );

  // Automatically fetch a personalized route whenever selectedTopic lacks one
  useEffect(() => {
    const topic = profile.selectedTopic.trim();
    if (!topic) return;
    if (!routesByTopic[topic] && !STARTER_ROUTES[topic]) {
      void fetchCustomRoute(topic, profile.course, profile.quizAnswers);
    } else {
      setRouteError(null);
    }
  }, [profile.selectedTopic, profile.course, profile.quizAnswers, routesByTopic, fetchCustomRoute]);

  const currentRoute: LearningRoute = useMemo(() => {
    const topic = profile.selectedTopic.trim() || 'Python Web Development';
    return (
      routesByTopic[topic] ??
      STARTER_ROUTES[topic] ?? {
        topic,
        overview: `Preparing your personalised 7-step learning route for ${topic}.`,
        steps: [],
        generatedAt: new Date().toISOString(),
      }
    );
  }, [profile.selectedTopic, routesByTopic]);

  const completedStepIds = progressByTopic[profile.selectedTopic] ?? [];

  const upcomingCount = useMemo(
    () => OPPORTUNITIES_CATALOG.filter((opp) => getDaysUntil(opp.deadlineISO) >= 0).length,
    []
  );

  const handleSelectSection = (section: AppSection) => {
    setShowQuiz(false);
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuizComplete = (
    topic: string,
    answers: QuizAnswers,
    subjectScores: StudentProfile['subjectScores']
  ) => {
    setProfile((prev) => ({
      ...prev,
      selectedTopic: topic,
      hasCompletedQuiz: true,
      quizAnswers: answers,
      subjectScores,
    }));
    setShowQuiz(false);
    setActiveSection('route');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSkipQuiz = () => {
    setProfile((prev) => ({
      ...prev,
      hasCompletedQuiz: true,
    }));
    setShowQuiz(false);
    setActiveSection('home');
  };

  const handleUpdateProfile = (updates: Partial<StudentProfile>) => {
    setProfile((prev) => ({
      ...prev,
      ...updates,
    }));
  };

  const handleToggleStepComplete = (stepId: string) => {
    const topic = profile.selectedTopic;
    setProgressByTopic((prev) => {
      const current = prev[topic] ?? [];
      const exists = current.includes(stepId);
      const updated = exists ? current.filter((id) => id !== stepId) : [...current, stepId];
      return { ...prev, [topic]: updated };
    });
  };

  const handleAskMentorAboutStep = (step: RouteStep) => {
    setPrefilledMentorQuestion(
      `I'm on Step ${step.stepNumber} ("${step.title}") for ${profile.selectedTopic}. Can you explain this simply and suggest a good way to practice it?`
    );
    setActiveSection('mentor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#ECEBFA] text-[#221F3B] flex flex-col">
      <Navbar
        activeSection={activeSection}
        selectedTopic={profile.selectedTopic}
        onSelectSection={handleSelectSection}
        onQuickTopicClick={() => handleSelectSection('route')}
      />

      <main className="flex-1 pb-20 md:pb-10">
        {showQuiz ? (
          <CareerQuiz
            initialAnswers={profile.quizAnswers}
            currentCourse={profile.course}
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
                onUpdateProfile={handleUpdateProfile}
                onNavigate={handleSelectSection}
                onRetakeQuiz={() => {
                  setShowQuiz(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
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
                    profile.course,
                    profile.quizAnswers
                  )
                }
                onAskMentorAboutStep={handleAskMentorAboutStep}
              />
            )}

            {activeSection === 'opportunities' && (
              <OpportunitiesPage selectedTopic={profile.selectedTopic} />
            )}

            {activeSection === 'mentor' && (
              <MentorPage
                profile={profile}
                route={currentRoute}
                completedStepIds={completedStepIds}
                prefilledQuestion={prefilledMentorQuestion}
                onClearPrefilledQuestion={() => setPrefilledMentorQuestion(null)}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
