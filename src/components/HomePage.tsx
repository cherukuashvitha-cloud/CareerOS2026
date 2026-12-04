import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  Compass,
  Edit3,
  LogOut,
  Map,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  Type as TypeIcon,
  X,
} from 'lucide-react';
import {
  ASSETS,
  EDUCATION_STAGE_OPTIONS,
  FONT_OPTIONS,
  POPULAR_TOPICS,
  formatEducationSummary,
} from '../data/careerData';
import { VisualScoreboard } from './VisualScoreboard';
import type {
  AppSection,
  AuthUser,
  DisplayPreferences,
  FontPreference,
  LearningRoute,
  StudentProfile,
} from '../types';

interface HomePageProps {
  profile: StudentProfile;
  route: LearningRoute;
  completedStepIds: string[];
  upcomingCount: number;
  authUser: AuthUser | null;
  displayPrefs: DisplayPreferences;
  onUpdateDisplayPrefs: (updates: Partial<DisplayPreferences>) => void;
  onUpdateProfile: (updates: Partial<StudentProfile>) => void;
  onNavigate: (section: AppSection) => void;
  onRetakeQuiz: () => void;
  onLogout: () => void;
}

export function HomePage({
  profile,
  route,
  completedStepIds,
  upcomingCount,
  authUser,
  displayPrefs,
  onUpdateDisplayPrefs,
  onUpdateProfile,
  onNavigate,
  onRetakeQuiz,
  onLogout,
}: HomePageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftCollege, setDraftCollege] = useState(profile.college);
  const [draftLevel, setDraftLevel] = useState(profile.educationLevel);
  const [draftGradeOrYear, setDraftGradeOrYear] = useState(profile.gradeOrYear);
  const [draftCourse, setDraftCourse] = useState(profile.course);
  const [draftTopic, setDraftTopic] = useState(profile.selectedTopic);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [robotImgFailed, setRobotImgFailed] = useState(false);

  const displayName = profile.name.trim() || 'Babu';
  const educationSummary = formatEducationSummary(profile);
  const totalSteps = route.steps.length || 7;
  const completedCount = route.steps.filter((s) => completedStepIds.includes(s.id)).length;
  const progressPercent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;
  const nextStep =
    route.steps.find((s) => !completedStepIds.includes(s.id)) ?? route.steps[route.steps.length - 1];

  const handleOpenEdit = () => {
    setDraftName(profile.name);
    setDraftCollege(profile.college);
    setDraftLevel(profile.educationLevel);
    setDraftGradeOrYear(profile.gradeOrYear);
    setDraftCourse(profile.course);
    setDraftTopic(profile.selectedTopic);
    setIsEditing(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: draftName.trim() || 'Babu',
      college: draftCollege.trim(),
      educationLevel: draftLevel.trim(),
      gradeOrYear: draftGradeOrYear.trim(),
      course: draftCourse.trim(),
      selectedTopic: draftTopic.trim(),
      hasCompletedDetails: true,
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
              <span className="text-xs font-medium text-[#595375] dark:text-[#C2BCE0]">
                MindPath · {authUser ? `Signed in as ${authUser.identifier}` : 'Your calm study workspace'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onRetakeQuiz}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white/85 dark:bg-[#19162E] px-3 py-1.5 text-xs font-medium text-[#221F3B] dark:text-[#F4F2FF] hover:bg-white transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retake quiz
                </button>
                <button
                  type="button"
                  onClick={() => (isEditing ? setIsEditing(false) : handleOpenEdit())}
                  aria-expanded={isEditing}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-[#19162E] px-3 py-1.5 text-xs font-medium text-[#221F3B] dark:text-[#F4F2FF] hover:bg-white transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  {isEditing ? 'Close editor' : 'Edit profile'}
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-[#19162E] px-3 py-1.5 text-xs font-medium text-[#9F1239] dark:text-[#FECDD3] hover:bg-white transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Log out
                </button>
              </div>
            </div>

            <h1 className="mt-4 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#221F3B] dark:text-[#F4F2FF] text-balance">
              Good morning, {displayName}
            </h1>

            <div className="mt-5 space-y-2.5 text-sm sm:text-base">
              <p className="text-[#595375] dark:text-[#C2BCE0]">
                <span className="font-semibold text-[#221F3B] dark:text-[#F4F2FF]">School / College:</span>{' '}
                {profile.college.trim() ? (
                  <span>{profile.college}</span>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenEdit}
                    className="font-semibold text-[#6F31E2] dark:text-[#C4B5FD] underline"
                  >
                    Add your school or college
                  </button>
                )}
              </p>
              <p className="text-[#595375] dark:text-[#C2BCE0]">
                <span className="font-semibold text-[#221F3B] dark:text-[#F4F2FF]">Currently pursuing:</span>{' '}
                <span>{educationSummary}</span>
              </p>
              <p className="text-[#595375] dark:text-[#C2BCE0]">
                <span className="font-semibold text-[#221F3B] dark:text-[#F4F2FF]">My selected topic:</span>{' '}
                {profile.selectedTopic.trim() ? (
                  <span className="font-semibold text-[#6F31E2] dark:text-[#C4B5FD]">{profile.selectedTopic}</span>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenEdit}
                    className="font-semibold text-[#6F31E2] dark:text-[#C4B5FD] underline"
                  >
                    Choose your interested topic
                  </button>
                )}
              </p>
              {profile.subjectScores && profile.subjectScores.length > 0 && (
                <p className="text-[#595375] dark:text-[#C2BCE0]">
                  <span className="font-semibold text-[#221F3B] dark:text-[#F4F2FF]">Top quiz subject match:</span>{' '}
                  <span className="font-medium text-[#11664C] dark:text-[#6EE7B7] tabular-nums">
                    {profile.subjectScores[0].domain} ({profile.subjectScores[0].score}%)
                  </span>
                </p>
              )}
            </div>

            {isEditing && (
              <form
                onSubmit={handleSaveProfile}
                aria-label="Edit student profile"
                className="mt-6 space-y-4 border-t border-white/60 dark:border-white/15 pt-5"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="block text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1"
                    >
                      Your name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      placeholder="Babu"
                      className="min-h-[44px] w-full rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-college"
                      className="block text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1"
                    >
                      School or college name
                    </label>
                    <input
                      id="profile-college"
                      type="text"
                      value={draftCollege}
                      onChange={(e) => setDraftCollege(e.target.value)}
                      placeholder="e.g. St. Xavier’s College"
                      className="min-h-[44px] w-full rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-level"
                      className="block text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1"
                    >
                      Education stage
                    </label>
                    <select
                      id="profile-level"
                      value={draftLevel}
                      onChange={(e) => setDraftLevel(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] focus:outline-none"
                    >
                      <option value="">Select education stage...</option>
                      {EDUCATION_STAGE_OPTIONS.map((opt) => (
                        <option key={opt.level} value={opt.level}>
                          {opt.level}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="profile-grade"
                      className="block text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1"
                    >
                      Grade or year
                    </label>
                    <input
                      id="profile-grade"
                      type="text"
                      value={draftGradeOrYear}
                      onChange={(e) => setDraftGradeOrYear(e.target.value)}
                      placeholder="e.g. Grade 11, 2nd Year, 1st Year Master’s"
                      className="min-h-[44px] w-full rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-course"
                    className="block text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1"
                  >
                    Stream, branch, or degree
                  </label>
                  <input
                    id="profile-course"
                    type="text"
                    value={draftCourse}
                    onChange={(e) => setDraftCourse(e.target.value)}
                    placeholder="e.g. B.Sc. Computer Science, BA Social Work, MPC"
                    className="min-h-[44px] w-full rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-topic"
                    className="block text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1"
                  >
                    My selected topic
                  </label>
                  <input
                    id="profile-topic"
                    type="text"
                    value={draftTopic}
                    onChange={(e) => setDraftTopic(e.target.value)}
                    placeholder="Enter any topic to explore..."
                    className="min-h-[44px] w-full rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {POPULAR_TOPICS.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => setDraftTopic(topic)}
                        className={`min-h-[36px] rounded-xl px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          draftTopic === topic
                            ? 'bg-[#6F31E2] text-white'
                            : 'bg-white/85 dark:bg-[#19162E] text-[#595375] dark:text-[#C2BCE0] hover:bg-white'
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
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl clay-btn-primary px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Save changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-white/85 dark:bg-[#19162E] px-4 py-2 text-sm font-medium text-[#595375] dark:text-[#C2BCE0] hover:bg-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3 pt-4 border-t border-white/60 dark:border-white/15">
            <button
              type="button"
              onClick={() => onNavigate('route')}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl clay-btn-primary px-5 py-3 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
            >
              Continue Route Map
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('score')}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white/95 dark:bg-[#19162E] px-5 py-3 text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] shadow-sm hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              <BarChart3 className="h-4 w-4 text-[#6F31E2] dark:text-[#C4B5FD]" aria-hidden="true" />
              View Score ({progressPercent}%)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('bot')}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white/95 dark:bg-[#19162E] px-5 py-3 text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] shadow-sm hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              Ask MindPath Bot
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
                <Compass className="h-12 w-12 text-[#6F31E2]" aria-hidden="true" />
                <p className="mt-3 font-display text-base font-semibold text-[#221F3B]">
                  Step-by-step learning clarity
                </p>
              </div>
            )}
          </div>
          <div className="border-t border-[#EAE6FA] dark:border-[#342D5C] bg-white/95 dark:bg-[#19162E] px-5 py-3.5">
            <p className="text-xs text-[#11664C] dark:text-[#6EE7B7] font-medium">
              Explore at your own pace — every step you complete builds confidence.
            </p>
          </div>
        </div>
      </section>

      {/* Home Display Preferences: Screen Mode (Bright / Dark) & Font Style Picker */}
      <section
        aria-labelledby="display-prefs-heading"
        className="rounded-[24px] clay-card p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="display-prefs-heading"
              className="font-display text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]"
            >
              Reading Comfort · Screen Mode &amp; Fonts
            </h2>
            <p className="text-xs sm:text-sm text-[#595375] dark:text-[#C2BCE0]">
              Choose Bright or Dark screen mode and pick the font style that feels easiest to read.
            </p>
          </div>

          <div
            role="group"
            aria-label="Screen brightness mode"
            className="flex items-center gap-2 rounded-2xl clay-inset p-1.5"
          >
            <button
              type="button"
              aria-pressed={displayPrefs.theme === 'light'}
              onClick={() => onUpdateDisplayPrefs({ theme: 'light' })}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                displayPrefs.theme === 'light'
                  ? 'clay-btn-primary'
                  : 'text-[#595375] dark:text-[#C2BCE0] hover:text-[#221F3B] dark:hover:text-white'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              Bright Screen
            </button>
            <button
              type="button"
              aria-pressed={displayPrefs.theme === 'dark'}
              onClick={() => onUpdateDisplayPrefs({ theme: 'dark' })}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                displayPrefs.theme === 'dark'
                  ? 'clay-btn-primary'
                  : 'text-[#595375] dark:text-[#C2BCE0] hover:text-[#221F3B] dark:hover:text-white'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              Dark Screen
            </button>
          </div>
        </div>

        <div className="border-t border-[#E6E0FA] dark:border-[#342D5C] pt-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-3">
            <TypeIcon className="h-4 w-4 text-[#6F31E2] dark:text-[#C4B5FD]" aria-hidden="true" />
            <span>Choose Font Family</span>
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Font family options">
            {FONT_OPTIONS.map((fontOpt) => {
              const active = displayPrefs.font === fontOpt.id;
              return (
                <button
                  key={fontOpt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateDisplayPrefs({ font: fontOpt.id as FontPreference })}
                  style={{ fontFamily: fontOpt.bodyFamily }}
                  className={`min-h-[44px] rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                    active
                      ? 'clay-btn-primary font-semibold'
                      : 'clay-inset text-[#221F3B] dark:text-[#F4F2FF] hover:bg-[#EFEAFF] dark:hover:bg-[#27214A]'
                  }`}
                >
                  {fontOpt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Topic Summary + Progress */}
      <section className="rounded-[24px] clay-card p-6 sm:p-7">
        {profile.selectedTopic.trim() ? (
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#595375] dark:text-[#C2BCE0]">
                Active learning focus · {completedCount} of {totalSteps} steps complete
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#221F3B] dark:text-[#F4F2FF]">
                {route.topic}
              </h2>
              <p className="mt-2 text-sm text-[#595375] dark:text-[#C2BCE0] leading-relaxed">{route.overview}</p>
              {nextStep && (
                <p className="mt-3 text-sm text-[#221F3B] dark:text-[#F4F2FF]">
                  <span className="font-semibold">Up next:</span>{' '}
                  <span>
                    Step {nextStep.stepNumber}. {nextStep.title}
                  </span>
                </p>
              )}
            </div>

            <div className="w-full md:w-64 shrink-0">
              <div className="flex items-center justify-between text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-2">
                <span>Route progress</span>
                <span className="tabular-nums text-[#6F31E2] dark:text-[#C4B5FD]">{progressPercent}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Learning route completion"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
                className="h-3 w-full overflow-hidden rounded-full clay-inset"
              >
                <div
                  className="h-full rounded-full bg-[#8344F6] transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${progressPercent / 100})` }}
                />
              </div>
              <p className="mt-2 text-xs text-[#595375] dark:text-[#C2BCE0] tabular-nums">
                {completedCount}/{totalSteps} milestones checked off
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#595375] dark:text-[#C2BCE0]">No learning topic selected yet</p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#221F3B] dark:text-[#F4F2FF]">
                Choose a topic you are interested in
              </h2>
              <p className="mt-1 text-sm text-[#595375] dark:text-[#C2BCE0]">
                Take the discovery quiz or enter your own topic to generate a personalised Route Map.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onRetakeQuiz}
                className="min-h-[44px] rounded-xl clay-btn-primary px-4 py-2.5 text-sm font-semibold transition-all whitespace-nowrap"
              >
                Take Discovery Quiz
              </button>
              <button
                type="button"
                onClick={handleOpenEdit}
                className="min-h-[44px] rounded-xl bg-[#EFEAFF] dark:bg-[#27214A] px-4 py-2.5 text-sm font-semibold text-[#6F31E2] dark:text-[#DDD6FE] hover:brightness-95 transition-colors whitespace-nowrap"
              >
                Enter my topic
              </button>
            </div>
          </div>
        )}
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

      {/* Quick Shortcuts */}
      <section aria-label="Quick shortcuts" className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('route')}
          className="group flex flex-col justify-between rounded-[24px] clay-pink p-6 text-left hover:-translate-y-0.5 transition-transform"
        >
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/85 dark:bg-[#19162E] shadow-xs text-[#9F1239] dark:text-[#FECDD3]">
              <Map className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]">
              Route Map
            </h3>
            <p className="mt-1.5 text-sm text-[#595375] dark:text-[#C2BCE0] leading-relaxed">
              Follow your 7-step plan for {profile.selectedTopic.trim() || 'your chosen interest'}.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#9F1239] dark:text-[#FECDD3]">
            Open Route Map
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('score')}
          className="group flex flex-col justify-between rounded-[24px] clay-lavender p-6 text-left hover:-translate-y-0.5 transition-transform"
        >
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/85 dark:bg-[#19162E] shadow-xs text-[#6F31E2] dark:text-[#DDD6FE]">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]">
              Score &amp; Graphs
            </h3>
            <p className="mt-1.5 text-sm text-[#595375] dark:text-[#C2BCE0] leading-relaxed">
              View your {progressPercent}% learned score in Bar, Donut, and Trend graph modes.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6F31E2] dark:text-[#DDD6FE]">
            Open Score
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('opportunities')}
          className="group flex flex-col justify-between rounded-[24px] clay-mint p-6 text-left hover:-translate-y-0.5 transition-transform"
        >
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/85 dark:bg-[#19162E] shadow-xs text-[#11664C] dark:text-[#A7F3D0]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]">
              Opportunities
            </h3>
            <p className="mt-1.5 text-sm text-[#595375] dark:text-[#C2BCE0] leading-relaxed">
              Browse {upcomingCount} active hackathons, ideathons, and internships.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#11664C] dark:text-[#A7F3D0]">
            Browse Opportunities
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('bot')}
          className="group flex flex-col justify-between rounded-[24px] clay-card p-6 text-left hover:-translate-y-0.5 transition-transform"
        >
          <div>
            <div className="flex items-center gap-3">
              {!robotImgFailed ? (
                <img
                  src={ASSETS.mentorRobot}
                  alt="MindPath Bot character"
                  referrerPolicy="no-referrer"
                  onError={() => setRobotImgFailed(true)}
                  className="h-12 w-12 rounded-2xl object-cover shadow-xs border border-white"
                />
              ) : (
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFEAFF] text-[#6F31E2]">
                  <Bot className="h-5 w-5" aria-hidden="true" />
                </span>
              )}
              <span className="text-xs font-medium text-[#595375] dark:text-[#C2BCE0]">Text &amp; Voice AI</span>
            </div>
            <h3 className="mt-3.5 font-display text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]">
              MindPath Bot
            </h3>
            <p className="mt-1.5 text-sm text-[#595375] dark:text-[#C2BCE0] leading-relaxed">
              Ask questions by text or voice message anytime without pressure.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6F31E2] dark:text-[#DDD6FE]">
            Open MindPath Bot
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </button>
      </section>
    </div>
  );
}
