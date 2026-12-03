import { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Edit3,
  Map,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Check,
  X,
} from 'lucide-react';
import { ASSETS, POPULAR_TOPICS } from '../data/careerData';
import { VisualScoreboard } from './VisualScoreboard';
import type { AppSection, LearningRoute, StudentProfile } from '../types';

interface HomePageProps {
  profile: StudentProfile;
  route: LearningRoute;
  completedStepIds: string[];
  upcomingCount: number;
  onUpdateProfile: (updates: Partial<StudentProfile>) => void;
  onNavigate: (section: AppSection) => void;
  onRetakeQuiz: () => void;
}

export function HomePage({
  profile,
  route,
  completedStepIds,
  upcomingCount,
  onUpdateProfile,
  onNavigate,
  onRetakeQuiz,
}: HomePageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftCourse, setDraftCourse] = useState(profile.course);
  const [draftTopic, setDraftTopic] = useState(profile.selectedTopic);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [robotImgFailed, setRobotImgFailed] = useState(false);

  const displayName = profile.name.trim() || 'Babu';
  const totalSteps = route.steps.length || 7;
  const completedCount = route.steps.filter((s) => completedStepIds.includes(s.id)).length;
  const progressPercent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;
  const nextStep =
    route.steps.find((s) => !completedStepIds.includes(s.id)) ?? route.steps[route.steps.length - 1];

  const handleOpenEdit = () => {
    setDraftName(profile.name);
    setDraftCourse(profile.course);
    setDraftTopic(profile.selectedTopic);
    setIsEditing(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim() || 'Babu';
    const cleanCourse = draftCourse.trim() || 'Undergraduate Student';
    const cleanTopic = draftTopic.trim() || 'Python Web Development';
    onUpdateProfile({
      name: cleanName,
      course: cleanCourse,
      selectedTopic: cleanTopic,
    });
    setIsEditing(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Hero Split */}
      <section className="grid gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-[24px] clay-lavender p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#5D567C]">
                Your calm study &amp; career workspace
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRetakeQuiz}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/70 px-3 py-1.5 text-xs font-medium text-[#221F3B] hover:bg-white transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retake quiz
                </button>
                <button
                  type="button"
                  onClick={() => (isEditing ? setIsEditing(false) : handleOpenEdit())}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/85 px-3 py-1.5 text-xs font-medium text-[#221F3B] hover:bg-white transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  {isEditing ? 'Close editor' : 'Edit profile'}
                </button>
              </div>
            </div>

            <h1 className="mt-4 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#221F3B] text-balance">
              Good morning, {displayName}
            </h1>

            <div className="mt-5 space-y-2.5 text-sm sm:text-base">
              <p className="text-[#5D567C]">
                <span className="font-semibold text-[#221F3B]">Currently pursuing:</span>{' '}
                <span>{profile.course}</span>
              </p>
              <p className="text-[#5D567C]">
                <span className="font-semibold text-[#221F3B]">My selected topic:</span>{' '}
                <span className="font-semibold text-[#6F31E2]">{profile.selectedTopic}</span>
              </p>
              {profile.subjectScores && profile.subjectScores.length > 0 && (
                <p className="text-[#5D567C]">
                  <span className="font-semibold text-[#221F3B]">Top quiz subject match:</span>{' '}
                  <span className="font-medium text-[#11664C] tabular-nums">
                    {profile.subjectScores[0].domain} ({profile.subjectScores[0].score}%)
                  </span>
                </p>
              )}
            </div>

            {isEditing && (
              <form
                onSubmit={handleSaveProfile}
                className="mt-6 space-y-4 border-t border-white/60 pt-5"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="block text-xs font-medium text-[#5D567C] mb-1"
                    >
                      Your name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      placeholder="Babu"
                      className="w-full rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] focus:border-[#8344F6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-course"
                      className="block text-xs font-medium text-[#5D567C] mb-1"
                    >
                      Currently pursuing (course, degree, or year)
                    </label>
                    <input
                      id="profile-course"
                      type="text"
                      value={draftCourse}
                      onChange={(e) => setDraftCourse(e.target.value)}
                      placeholder="e.g. B.Tech Computer Science · 2nd Year"
                      className="w-full rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] focus:border-[#8344F6] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-topic"
                    className="block text-xs font-medium text-[#5D567C] mb-1"
                  >
                    My selected topic
                  </label>
                  <input
                    id="profile-topic"
                    type="text"
                    value={draftTopic}
                    onChange={(e) => setDraftTopic(e.target.value)}
                    placeholder="Enter any topic to explore..."
                    className="w-full rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] focus:border-[#8344F6] focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {POPULAR_TOPICS.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => setDraftTopic(topic)}
                        className={`rounded-xl px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          draftTopic === topic
                            ? 'bg-[#8344F6] text-white'
                            : 'bg-white/80 text-[#5D567C] hover:bg-white'
                        }`}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl clay-btn-primary px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Save changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-4 py-2 text-sm font-medium text-[#5D567C] hover:bg-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3 pt-4 border-t border-white/60">
            <button
              type="button"
              onClick={() => onNavigate('route')}
              className="inline-flex items-center gap-2 rounded-xl clay-btn-primary px-5 py-3 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
            >
              Continue Route Map
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="inline-flex items-center gap-2 rounded-xl bg-white/90 px-5 py-3 text-sm font-semibold text-[#221F3B] shadow-sm hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              Ask your Mentor
            </button>
          </div>
        </div>

        {/* Right Hero Artwork */}
        <div className="lg:col-span-5 overflow-hidden rounded-[24px] clay-card flex flex-col">
          <div className="relative flex-1 min-h-[240px]">
            {!heroImgFailed ? (
              <img
                src={ASSETS.heroDesk}
                alt="Illustration of a calm student study desk with an open notebook, compass, and stepping stones"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#DFF7EC] via-[#EAE3FE] to-[#FCE6EE]">
                <Compass className="h-12 w-12 text-[#8344F6]" aria-hidden="true" />
                <p className="mt-3 font-display text-base font-semibold text-[#221F3B]">
                  Step-by-step career clarity
                </p>
              </div>
            )}
          </div>
          <div className="border-t border-[#EAE6FA] bg-white/90 px-5 py-3.5">
            <p className="text-xs text-[#11664C] font-medium">
              Explore at your own pace — every step you complete builds confidence.
            </p>
          </div>
        </div>
      </section>

      {/* Topic Summary + Progress */}
      <section className="rounded-[24px] clay-card p-6 sm:p-7">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#656082]">
              Active learning focus · {completedCount} of {totalSteps} steps complete
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#221F3B]">
              {route.topic}
            </h2>
            <p className="mt-2 text-sm text-[#656082] leading-relaxed">{route.overview}</p>
            {nextStep && (
              <p className="mt-3 text-sm text-[#221F3B]">
                <span className="font-semibold">Up next:</span>{' '}
                <span>
                  Step {nextStep.stepNumber}. {nextStep.title}
                </span>
              </p>
            )}
          </div>

          <div className="w-full md:w-64 shrink-0">
            <div className="flex items-center justify-between text-xs font-semibold text-[#221F3B] mb-2">
              <span>Route progress</span>
              <span className="tabular-nums text-[#7C3AED]">{progressPercent}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full clay-inset">
              <div
                className="h-full rounded-full bg-[#8344F6] transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${progressPercent / 100})` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#656082] tabular-nums">
              {completedCount}/{totalSteps} milestones checked off
            </p>
          </div>
        </div>
      </section>

      {/* Visual Scoreboard */}
      <VisualScoreboard
        subjectScores={profile.subjectScores ?? []}
        selectedTopic={profile.selectedTopic}
        completedCount={completedCount}
        totalSteps={totalSteps}
        onSelectTopic={(topic) => {
          onUpdateProfile({ selectedTopic: topic });
          onNavigate('route');
        }}
        onTakeQuiz={onRetakeQuiz}
      />

      {/* 3 Clear Shortcuts */}
      <section aria-label="Quick shortcuts" className="grid gap-5 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('route')}
          className="group flex flex-col justify-between rounded-[24px] clay-pink p-6 text-left hover:-translate-y-0.5 transition-transform"
        >
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/85 shadow-xs text-[#BE3B6D]">
              <Map className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold text-[#221F3B]">
              Continue Route Map
            </h3>
            <p className="mt-1.5 text-sm text-[#656082] leading-relaxed">
              Follow your 7-step plan for {profile.selectedTopic}, check off milestones, and see next actions.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#9F1239]">
            Open Route Map
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('opportunities')}
          className="group flex flex-col justify-between rounded-[24px] clay-mint p-6 text-left hover:-translate-y-0.5 transition-transform"
        >
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/85 shadow-xs text-[#11664C]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold text-[#221F3B]">
              Explore Opportunities
            </h3>
            <p className="mt-1.5 text-sm text-[#656082] leading-relaxed">
              Browse {upcomingCount} active hackathons, ideathons, internships, and programs matched to your interests.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#11664C]">
            Browse Opportunities
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('mentor')}
          className="group flex flex-col justify-between rounded-[24px] clay-card p-6 text-left hover:-translate-y-0.5 transition-transform"
        >
          <div>
            <div className="flex items-center gap-3">
              {!robotImgFailed ? (
                <img
                  src={ASSETS.mentorRobot}
                  alt="CareerOS AI Mentor robot"
                  referrerPolicy="no-referrer"
                  onError={() => setRobotImgFailed(true)}
                  className="h-12 w-12 rounded-2xl object-cover shadow-xs border border-white"
                />
              ) : (
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFEAFF] text-[#8344F6]">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </span>
              )}
              <span className="text-xs font-medium text-[#656082]">Friendly AI guide</span>
            </div>
            <h3 className="mt-3.5 font-display text-lg font-bold text-[#221F3B]">
              Ask your Mentor
            </h3>
            <p className="mt-1.5 text-sm text-[#656082] leading-relaxed">
              Clear up confusing terms, get unstuck on a step, or talk through career ideas without pressure.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C3AED]">
            Chat with Mentor
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </button>
      </section>
    </div>
  );
}
