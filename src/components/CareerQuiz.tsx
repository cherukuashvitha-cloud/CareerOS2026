import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  GraduationCap,
  Loader2,
  RefreshCw,
  User,
} from 'lucide-react';
import {
  ASSETS,
  EDUCATION_STAGE_OPTIONS,
  OTHER_EXPLORATION_TOPICS,
  POPULAR_TOPICS,
  QUIZ_QUESTIONS,
  computeSubjectScores,
  formatEducationSummary,
} from '../data/careerData';
import { VisualScoreboard } from './VisualScoreboard';
import type {
  CareerSuggestion,
  EducationLevel,
  QuizAnswers,
  StudentProfile,
  SubjectScore,
} from '../types';

export interface StudentDetailsPayload {
  name: string;
  college: string;
  educationLevel: string;
  gradeOrYear: string;
  course: string;
}

interface CareerQuizProps {
  initialProfile: StudentProfile;
  authToken: string;
  onSaveDetails: (details: StudentDetailsPayload) => void;
  onComplete: (topic: string, answers: QuizAnswers, scores: SubjectScore[]) => void;
  onSkip: () => void;
}

type OnboardingPhase = 'details' | 'questions' | 'results';

export function CareerQuiz({
  initialProfile,
  authToken,
  onSaveDetails,
  onComplete,
  onSkip,
}: CareerQuizProps) {
  const [phase, setPhase] = useState<OnboardingPhase>(() =>
    initialProfile.hasCompletedDetails ? 'questions' : 'details'
  );

  // Slide 1: Student Details State
  const [studentName, setStudentName] = useState(() =>
    initialProfile.hasCompletedDetails ? initialProfile.name : ''
  );
  const [college, setCollege] = useState(initialProfile.college);
  const [educationLevel, setEducationLevel] = useState<string>(initialProfile.educationLevel);
  const [gradeOrYear, setGradeOrYear] = useState(initialProfile.gradeOrYear);
  const [course, setCourse] = useState(initialProfile.course);
  const [detailsErrors, setDetailsErrors] = useState<{
    name?: string;
    college?: string;
    educationLevel?: string;
    gradeOrYear?: string;
  }>({});

  // Slide 2: Quiz State
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>(initialProfile.quizAnswers);
  const [customDrafts, setCustomDrafts] = useState<Record<keyof QuizAnswers, string>>({
    q1: '',
    q2: '',
    q3: '',
    q4: '',
    q5: '',
    q6: '',
  });
  const [computedScores, setComputedScores] = useState<SubjectScore[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<CareerSuggestion[]>([]);
  const [customTopic, setCustomTopic] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  // Accessibility focus refs
  const detailsHeadingRef = useRef<HTMLHeadingElement>(null);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const collegeInputRef = useRef<HTMLInputElement>(null);
  const gradeInputRef = useRef<HTMLInputElement>(null);
  const stageGroupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase === 'questions') {
      questionHeadingRef.current?.focus();
    } else if (phase === 'results') {
      resultsHeadingRef.current?.focus();
    }
  }, [phase, stepIndex]);

  const currentQuestion = QUIZ_QUESTIONS[stepIndex];
  const currentAnswer = answers[currentQuestion.id];
  const selectedStageMeta = EDUCATION_STAGE_OPTIONS.find(
    (opt) => opt.level === educationLevel
  );

  const handleSelectStage = (level: EducationLevel) => {
    setEducationLevel(level);
    const meta = EDUCATION_STAGE_OPTIONS.find((opt) => opt.level === level);
    if (meta && !meta.gradeOrYearPresets.includes(gradeOrYear)) {
      setGradeOrYear(meta.gradeOrYearPresets[0] ?? '');
    }
    setDetailsErrors((prev) => ({
      ...prev,
      educationLevel: undefined,
      gradeOrYear: undefined,
    }));
  };

  const handleStageKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = EDUCATION_STAGE_OPTIONS[(idx + 1) % EDUCATION_STAGE_OPTIONS.length];
      handleSelectStage(next.level);
      const nextBtn = stageGroupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[
        (idx + 1) % EDUCATION_STAGE_OPTIONS.length
      ];
      nextBtn?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIdx = (idx - 1 + EDUCATION_STAGE_OPTIONS.length) % EDUCATION_STAGE_OPTIONS.length;
      const prev = EDUCATION_STAGE_OPTIONS[prevIdx];
      handleSelectStage(prev.level);
      const prevBtn = stageGroupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[prevIdx];
      prevBtn?.focus();
    }
  };

  const handleSubmitDetails = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof detailsErrors = {};
    if (!studentName.trim()) {
      nextErrors.name = 'Please enter your name.';
    }
    if (!college.trim()) {
      nextErrors.college = 'Please enter your school, college, or university name.';
    }
    if (!educationLevel.trim()) {
      nextErrors.educationLevel = 'Please choose your current education stage.';
    }
    if (!gradeOrYear.trim()) {
      nextErrors.gradeOrYear = 'Please select or enter your current grade or year.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setDetailsErrors(nextErrors);
      setLiveAnnouncement('Please complete the required student details before continuing.');
      if (nextErrors.name) nameInputRef.current?.focus();
      else if (nextErrors.college) collegeInputRef.current?.focus();
      else if (nextErrors.gradeOrYear) gradeInputRef.current?.focus();
      return;
    }

    setDetailsErrors({});
    onSaveDetails({
      name: studentName.trim(),
      college: college.trim(),
      educationLevel: educationLevel.trim(),
      gradeOrYear: gradeOrYear.trim(),
      course: course.trim(),
    });
    setPhase('questions');
    setStepIndex(0);
    setLiveAnnouncement('Student details saved. Moved to Step 2: Career Discovery Quiz, Question 1 of 6.');
  };

  const handleSelectChoice = (choiceLabel: string) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: choiceLabel }));
    setCustomDrafts((prev) => ({ ...prev, [currentQuestion.id]: '' }));
    setErrorMessage(null);
  };

  const handleChoiceKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, idx: number) => {
    const radios = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIdx = (idx + 1) % currentQuestion.choices.length;
      handleSelectChoice(currentQuestion.choices[nextIdx].label);
      radios[nextIdx]?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIdx = (idx - 1 + currentQuestion.choices.length) % currentQuestion.choices.length;
      handleSelectChoice(currentQuestion.choices[prevIdx].label);
      radios[prevIdx]?.focus();
    }
  };

  const handleCustomInputChange = (value: string) => {
    setCustomDrafts((prev) => ({ ...prev, [currentQuestion.id]: value }));
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }));
    setErrorMessage(null);
  };

  const fetchSuggestions = async (finalAnswers: QuizAnswers, scores: SubjectScore[]) => {
    setPhase('results');
    setLoadingSuggestions(true);
    setErrorMessage(null);
    setLiveAnnouncement('Calculating your subject scores and personalised topic ideas.');

    try {
      const response = await fetch('/api/quiz/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          answers: finalAnswers,
          subjectScores: scores,
          course: course.trim() || initialProfile.course,
          college: college.trim() || initialProfile.college,
          educationLevel: educationLevel.trim() || initialProfile.educationLevel,
          gradeOrYear: gradeOrYear.trim() || initialProfile.gradeOrYear,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not load career suggestions.');
      }
      setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
      setLiveAnnouncement('Your quiz results and visual scoreboard are ready.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong loading suggestions.';
      setErrorMessage(msg);
      setSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleNextQuestion = () => {
    if (!currentAnswer.trim()) {
      setErrorMessage('Choose an option, type your own answer, or pick "help me explore".');
      return;
    }
    if (stepIndex < QUIZ_QUESTIONS.length - 1) {
      const nextStep = stepIndex + 1;
      setStepIndex(nextStep);
      setErrorMessage(null);
      setLiveAnnouncement(`Question ${nextStep + 1} of ${QUIZ_QUESTIONS.length}`);
    } else {
      const scores = computeSubjectScores(answers);
      setComputedScores(scores);
      void fetchSuggestions(answers, scores);
    }
  };

  const handleBackQuestion = () => {
    if (phase === 'results') {
      setPhase('questions');
      setStepIndex(QUIZ_QUESTIONS.length - 1);
      return;
    }
    if (stepIndex > 0) {
      setStepIndex((prev) => prev - 1);
      setErrorMessage(null);
    } else {
      setPhase('details');
      setErrorMessage(null);
      setLiveAnnouncement('Returned to Step 1: Student Details.');
      setTimeout(() => detailsHeadingRef.current?.focus(), 20);
    }
  };

  const handleStartCustomTopic = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customTopic.trim();
    if (!cleaned) return;
    onComplete(cleaned, answers, computedScores);
  };

  const topScore = computedScores[0];
  const socialScore = computedScores.find((s) => s.domain === 'Social Work & Community');
  const hasStrongSocialScore =
    socialScore && (socialScore.score >= 45 || topScore?.domain === 'Social Work & Community');

  const displayName = studentName.trim() || initialProfile.name || 'Student';
  const educationSummary = formatEducationSummary({
    educationLevel,
    gradeOrYear,
    course,
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Screen-reader live announcement for slide/question changes */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Onboarding Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={ASSETS.logo}
            alt="MindPath logo"
            referrerPolicy="no-referrer"
            className="h-11 w-11 rounded-2xl object-cover shadow-md border border-white/80 shrink-0"
          />
          <div>
            <p className="font-display text-lg sm:text-xl font-bold text-[#221F3B] dark:text-[#F4F2FF]">
              MindPath Student Onboarding
            </p>
            <p className="text-sm text-[#595375] dark:text-[#C2BCE0]">
              Step 1: Your Details · Step 2: All-Subjects Career Quiz
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="min-h-[44px] text-sm font-medium text-[#595375] dark:text-[#C2BCE0] hover:text-[#6F31E2] dark:hover:text-[#C4B5FD] transition-colors whitespace-nowrap shrink-0 py-2 px-3.5 rounded-xl"
        >
          Skip to Home
        </button>
      </div>

      {/* Accessible 2-Slide Stepper */}
      <nav aria-label="Onboarding steps" className="mb-6">
        <ol className="grid grid-cols-3 gap-2.5 text-xs sm:text-sm">
          <li
            aria-current={phase === 'details' ? 'step' : undefined}
            className={`rounded-2xl px-3.5 py-2.5 font-medium transition-colors ${
              phase === 'details'
                ? 'clay-lavender text-[#221F3B] dark:text-[#F4F2FF] font-semibold ring-2 ring-[#8344F6]/60'
                : 'clay-mint text-[#11664C] dark:text-[#A7F3D0]'
            }`}
          >
            <span className="tabular-nums">1. Student Details</span>
          </li>
          <li
            aria-current={phase === 'questions' ? 'step' : undefined}
            className={`rounded-2xl px-3.5 py-2.5 font-medium transition-colors ${
              phase === 'questions'
                ? 'clay-lavender text-[#221F3B] dark:text-[#F4F2FF] font-semibold ring-2 ring-[#8344F6]/60'
                : phase === 'results'
                ? 'clay-mint text-[#11664C] dark:text-[#A7F3D0]'
                : 'clay-card text-[#595375] dark:text-[#C2BCE0]'
            }`}
          >
            <span className="tabular-nums">2. Career Quiz</span>
          </li>
          <li
            aria-current={phase === 'results' ? 'step' : undefined}
            className={`rounded-2xl px-3.5 py-2.5 font-medium transition-colors ${
              phase === 'results'
                ? 'clay-lavender text-[#221F3B] dark:text-[#F4F2FF] font-semibold ring-2 ring-[#8344F6]/60'
                : 'clay-card text-[#595375] dark:text-[#C2BCE0]'
            }`}
          >
            <span className="tabular-nums">3. Route Map</span>
          </li>
        </ol>
      </nav>

      {/* SLIDE 1: STUDENT DETAILS */}
      {phase === 'details' && (
        <form
          onSubmit={handleSubmitDetails}
          noValidate
          aria-labelledby="details-heading"
          className="rounded-[24px] clay-card p-6 sm:p-8 space-y-6"
        >
          <div>
            <p className="text-xs font-semibold text-[#6F31E2] dark:text-[#C4B5FD]">
              Slide 1 of 2 · Tell us who you are
            </p>
            <h1
              id="details-heading"
              ref={detailsHeadingRef}
              tabIndex={-1}
              className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#221F3B] dark:text-[#F4F2FF] focus:outline-none text-balance"
            >
              Let’s start with your student details
            </h1>
            <p className="mt-1.5 text-sm text-[#595375] dark:text-[#C2BCE0]">
              Share your name, school or college, and whether you are in school, undergraduate, graduate, or postgraduate study so your quiz and Route Map fit your stage.
            </p>
          </div>

          {/* Name & College */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="student-name"
                className="flex items-center gap-1.5 text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1.5"
              >
                <User className="h-4 w-4 text-[#6F31E2] dark:text-[#C4B5FD]" aria-hidden="true" />
                <span>
                  Your name <span aria-hidden="true" className="text-[#B42318] dark:text-[#FDA4AF]">*</span>
                </span>
              </label>
              <input
                ref={nameInputRef}
                id="student-name"
                type="text"
                required
                aria-required="true"
                aria-invalid={Boolean(detailsErrors.name)}
                aria-describedby={detailsErrors.name ? 'student-name-error' : undefined}
                value={studentName}
                onChange={(e) => {
                  setStudentName(e.target.value);
                  setDetailsErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="e.g. Babu or Ananya"
                autoComplete="name"
                className="min-h-[44px] w-full rounded-xl clay-inset px-4 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] dark:placeholder:text-[#A59EC6] focus:border-[#6F31E2] focus:outline-none"
              />
              {detailsErrors.name && (
                <p id="student-name-error" role="alert" className="mt-1.5 text-xs font-semibold text-[#B42318] dark:text-[#FDA4AF]">
                  {detailsErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-college"
                className="flex items-center gap-1.5 text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1.5"
              >
                <Building2 className="h-4 w-4 text-[#6F31E2] dark:text-[#C4B5FD]" aria-hidden="true" />
                <span>
                  College or school name <span aria-hidden="true" className="text-[#B42318] dark:text-[#FDA4AF]">*</span>
                </span>
              </label>
              <input
                ref={collegeInputRef}
                id="student-college"
                type="text"
                required
                aria-required="true"
                aria-invalid={Boolean(detailsErrors.college)}
                aria-describedby={detailsErrors.college ? 'student-college-error' : undefined}
                value={college}
                onChange={(e) => {
                  setCollege(e.target.value);
                  setDetailsErrors((prev) => ({ ...prev, college: undefined }));
                }}
                placeholder="e.g. St. Xavier’s College or Central High School"
                autoComplete="organization"
                className="min-h-[44px] w-full rounded-xl clay-inset px-4 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] dark:placeholder:text-[#A59EC6] focus:border-[#6F31E2] focus:outline-none"
              />
              {detailsErrors.college && (
                <p id="student-college-error" role="alert" className="mt-1.5 text-xs font-semibold text-[#B42318] dark:text-[#FDA4AF]">
                  {detailsErrors.college}
                </p>
              )}
            </div>
          </div>

          {/* Education Stage (Grade / Undergraduate / Graduate / Postgraduate) */}
          <fieldset className="space-y-3">
            <legend className="flex items-center gap-1.5 text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF]">
              <GraduationCap className="h-4 w-4 text-[#6F31E2] dark:text-[#C4B5FD]" aria-hidden="true" />
              <span>
                Education stage (Grade, Graduate, or Postgraduate){' '}
                <span aria-hidden="true" className="text-[#B42318] dark:text-[#FDA4AF]">*</span>
              </span>
            </legend>
            <div
              ref={stageGroupRef}
              role="radiogroup"
              aria-required="true"
              aria-invalid={Boolean(detailsErrors.educationLevel)}
              aria-describedby={detailsErrors.educationLevel ? 'stage-error' : undefined}
              className="grid gap-2.5 sm:grid-cols-2"
            >
              {EDUCATION_STAGE_OPTIONS.map((opt, idx) => {
                const selected = educationLevel === opt.level;
                return (
                  <button
                    key={opt.level}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectStage(opt.level)}
                    onKeyDown={(e) => handleStageKeyDown(e, idx)}
                    className={`min-h-[56px] flex items-start justify-between gap-3 rounded-2xl p-3.5 text-left transition-all ${
                      selected
                        ? 'clay-lavender ring-2 ring-[#6F31E2] text-[#221F3B] dark:text-[#F4F2FF]'
                        : 'clay-inset text-[#221F3B] dark:text-[#F4F2FF] hover:bg-[#EFEAFF]/70 dark:hover:bg-[#27214A]/70'
                    }`}
                  >
                    <div>
                      <p className="font-display text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF]">
                        {opt.level}
                      </p>
                      <p className="mt-0.5 text-xs text-[#595375] dark:text-[#C2BCE0]">{opt.shortDesc}</p>
                    </div>
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? 'border-[#6F31E2] bg-[#6F31E2] text-white'
                          : 'border-[#9B93B8] bg-white dark:bg-[#1E1A36]'
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
            {detailsErrors.educationLevel && (
              <p id="stage-error" role="alert" className="text-xs font-semibold text-[#B42318] dark:text-[#FDA4AF]">
                {detailsErrors.educationLevel}
              </p>
            )}
          </fieldset>

          {/* Grade or Year + Course / Stream */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="student-grade"
                className="block text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1.5"
              >
                Which grade or year are you in?{' '}
                <span aria-hidden="true" className="text-[#B42318] dark:text-[#FDA4AF]">*</span>
              </label>

              {selectedStageMeta && (
                <div className="mb-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Quick grade or year options">
                  {selectedStageMeta.gradeOrYearPresets.map((preset) => {
                    const active = gradeOrYear === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setGradeOrYear(preset);
                          setDetailsErrors((prev) => ({ ...prev, gradeOrYear: undefined }));
                        }}
                        className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#6F31E2] text-white'
                            : 'clay-lavender text-[#221F3B] dark:text-[#F4F2FF] hover:brightness-98'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              )}

              <input
                ref={gradeInputRef}
                id="student-grade"
                type="text"
                required
                aria-required="true"
                aria-invalid={Boolean(detailsErrors.gradeOrYear)}
                aria-describedby={detailsErrors.gradeOrYear ? 'student-grade-error' : undefined}
                value={gradeOrYear}
                onChange={(e) => {
                  setGradeOrYear(e.target.value);
                  setDetailsErrors((prev) => ({ ...prev, gradeOrYear: undefined }));
                }}
                placeholder="e.g. Grade 11, 2nd Year, or 1st Year Master’s"
                className="min-h-[44px] w-full rounded-xl clay-inset px-4 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] dark:placeholder:text-[#A59EC6] focus:border-[#6F31E2] focus:outline-none"
              />
              {detailsErrors.gradeOrYear && (
                <p id="student-grade-error" role="alert" className="mt-1.5 text-xs font-semibold text-[#B42318] dark:text-[#FDA4AF]">
                  {detailsErrors.gradeOrYear}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-course"
                className="block text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1.5"
              >
                Stream, branch, or degree (optional)
              </label>
              <input
                id="student-course"
                type="text"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                placeholder="e.g. B.Sc. Biology, BA Social Work, MPC, MBA"
                className="min-h-[44px] w-full rounded-xl clay-inset px-4 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] dark:placeholder:text-[#A59EC6] focus:border-[#6F31E2] focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-[#595375] dark:text-[#C2BCE0]">
                Helps tailor examples for school, undergraduate, graduate, or postgraduate study.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end border-t border-[#E6E0FA] dark:border-[#342D5C] pt-5">
            <button
              type="submit"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl clay-btn-primary px-6 py-3 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
            >
              Next: Career Quiz
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      )}

      {/* SLIDE 2: QUIZ QUESTIONS */}
      {phase === 'questions' && (
        <div className="space-y-5">
          {/* Student Context Ribbon + Direct Topic Shortcut */}
          <div className="rounded-[20px] clay-mint px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#11664C] dark:text-[#A7F3D0]">
            <div>
              <span className="font-semibold text-[#221F3B] dark:text-[#F4F2FF]">{displayName}</span>
              {college.trim() && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{college.trim()}</span>
                </>
              )}
              <span aria-hidden="true"> · </span>
              <span>{educationSummary}</span>
            </div>
            <button
              type="button"
              onClick={() => setPhase('details')}
              className="min-h-[36px] px-2 font-semibold text-[#11664C] dark:text-[#A7F3D0] underline hover:text-[#0B4634] dark:hover:text-white whitespace-nowrap"
            >
              Edit details
            </button>
          </div>

          <form
            onSubmit={handleStartCustomTopic}
            className="rounded-[20px] clay-lavender p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <div className="flex-1 min-w-0">
              <label
                htmlFor="direct-known-topic"
                className="block text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF]"
              >
                Already know your interest?
              </label>
              <p className="text-xs text-[#595375] dark:text-[#C2BCE0] mt-0.5">
                Enter your topic to build a Route Map exclusively for it right away.
              </p>
            </div>
            <div className="flex items-center gap-2 sm:w-80 shrink-0">
              <input
                id="direct-known-topic"
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="e.g. Robotics, Social Work, Graphic Design..."
                className="min-h-[44px] w-full rounded-xl clay-inset px-3.5 py-2 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] dark:placeholder:text-[#A59EC6] focus:border-[#6F31E2] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!customTopic.trim()}
                className="min-h-[44px] rounded-xl clay-btn-primary px-4 py-2 text-xs font-semibold disabled:opacity-45 transition-all whitespace-nowrap shrink-0"
              >
                Show Route Map
              </button>
            </div>
          </form>

          <section
            aria-labelledby="quiz-question-heading"
            className="rounded-[24px] clay-card p-6 sm:p-8"
          >
            {/* Progress bar */}
            <div className="mb-6">
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#595375] dark:text-[#C2BCE0]">
                <span className="tabular-nums">
                  Question {currentQuestion.number} of {QUIZ_QUESTIONS.length} · {currentQuestion.category}
                </span>
                <span className="tabular-nums font-semibold text-[#6F31E2] dark:text-[#C4B5FD]">
                  {Math.round(((stepIndex + 1) / QUIZ_QUESTIONS.length) * 100)}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Career quiz progress"
                aria-valuemin={1}
                aria-valuemax={QUIZ_QUESTIONS.length}
                aria-valuenow={stepIndex + 1}
                className="h-2.5 w-full overflow-hidden rounded-full clay-inset"
              >
                <div
                  className="h-full rounded-full bg-[#8344F6] transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${(stepIndex + 1) / QUIZ_QUESTIONS.length})` }}
                />
              </div>
            </div>

            <h1
              id="quiz-question-heading"
              ref={questionHeadingRef}
              tabIndex={-1}
              className="font-display text-xl sm:text-2xl font-semibold text-[#221F3B] dark:text-[#F4F2FF] text-balance focus:outline-none"
            >
              {currentQuestion.question}
            </h1>
            <p id="quiz-question-helper" className="mt-1.5 text-sm text-[#595375] dark:text-[#C2BCE0]">
              {currentQuestion.helper}
            </p>

            <div
              role="radiogroup"
              aria-labelledby="quiz-question-heading"
              aria-describedby="quiz-question-helper"
              onKeyDown={(e) => {
                const target = (e.target as HTMLElement).closest('[role="radio"]');
                if (!target) return;
                const radios = Array.from(e.currentTarget.querySelectorAll('[role="radio"]'));
                const idx = radios.indexOf(target);
                if (idx >= 0) handleChoiceKeyDown(e, idx);
              }}
              className="mt-6 space-y-2.5"
            >
              {currentQuestion.choices.map((choice) => {
                const isSelected =
                  currentAnswer === choice.label && customDrafts[currentQuestion.id] === '';
                return (
                  <button
                    key={choice.label}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectChoice(choice.label)}
                    className={`min-h-[48px] flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left text-sm sm:text-base transition-all duration-150 ${
                      isSelected
                        ? 'clay-lavender text-[#221F3B] dark:text-[#F4F2FF] font-medium ring-2 ring-[#6F31E2]'
                        : 'clay-inset text-[#221F3B] dark:text-[#F4F2FF] hover:bg-[#EFEAFF]/70 dark:hover:bg-[#27214A]/70'
                    }`}
                  >
                    <span>{choice.label}</span>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? 'border-[#6F31E2] bg-[#6F31E2] text-white'
                          : 'border-[#9B93B8] bg-white dark:bg-[#1E1A36]'
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom text answer */}
            <div className="mt-5">
              <label
                htmlFor={`custom-${currentQuestion.id}`}
                className="block text-xs font-medium text-[#595375] dark:text-[#C2BCE0] mb-1.5"
              >
                Or write your own answer (mention any subject or interest you like)
              </label>
              <input
                id={`custom-${currentQuestion.id}`}
                type="text"
                value={customDrafts[currentQuestion.id]}
                onChange={(e) => handleCustomInputChange(e.target.value)}
                placeholder="Type what fits you best..."
                className="min-h-[44px] w-full rounded-2xl clay-inset px-4 py-3 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] dark:placeholder:text-[#A59EC6] focus:border-[#6F31E2] focus:outline-none"
              />
            </div>

            {errorMessage && (
              <p role="alert" className="mt-4 text-sm font-semibold text-[#B42318] dark:text-[#FDA4AF]">
                {errorMessage}
              </p>
            )}

            {/* Footer actions */}
            <div className="mt-8 flex items-center justify-between gap-4 border-t border-[#E6E0FA] dark:border-[#342D5C] pt-5">
              <button
                type="button"
                onClick={handleBackQuestion}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-[#595375] dark:text-[#C2BCE0] hover:bg-[#EFEAFF] dark:hover:bg-[#27214A] hover:text-[#221F3B] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {stepIndex === 0 ? 'Back to details' : 'Back'}
              </button>

              <button
                type="button"
                onClick={handleNextQuestion}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl clay-btn-primary px-6 py-2.5 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
              >
                {stepIndex === QUIZ_QUESTIONS.length - 1 ? 'See my scores & route ideas' : 'Next'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
      )}

      {/* SLIDE 3: RESULTS & VISUAL SCOREBOARD */}
      {phase === 'results' && (
        <div className="space-y-6">
          <h1
            ref={resultsHeadingRef}
            tabIndex={-1}
            className="sr-only focus:outline-none"
          >
            Career Discovery Results and Visual Scoreboard for {displayName}
          </h1>

          {/* Subject Score Highlight Banner */}
          {hasStrongSocialScore && socialScore ? (
            <div className="rounded-[24px] clay-mint p-6">
              <p className="text-xs font-semibold text-[#11664C] dark:text-[#A7F3D0]">
                Nice score in Social &amp; Community · {socialScore.score}% match
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#221F3B] dark:text-[#F4F2FF]">
                You scored strongly on social-related questions — explore Social Work!
              </h2>
              <p className="mt-2 text-sm text-[#174B3A] dark:text-[#D1FAE5] leading-relaxed">
                Your thoughtful answers on community support and working with people show real strength in empathy and field impact. We recommend going through the{' '}
                <span className="font-semibold">Social Work &amp; Community Development</span> learning route—and remember, these are ideas to explore, never final decisions.
              </p>
              <button
                type="button"
                onClick={() =>
                  onComplete('Social Work & Community Development', answers, computedScores)
                }
                className="min-h-[44px] mt-4 inline-flex items-center gap-2 rounded-xl bg-[#11664C] px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[#0D523D] transition-colors whitespace-nowrap"
              >
                Develop Social Work Route Map
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : topScore ? (
            <div className="rounded-[24px] clay-mint p-6">
              <p className="text-xs font-semibold text-[#11664C] dark:text-[#A7F3D0]">
                Top subject match · {topScore.domain} ({topScore.score}%)
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#221F3B] dark:text-[#F4F2FF]">
                Your strongest subject area is {topScore.domain}
              </h2>
              <p className="mt-2 text-sm text-[#174B3A] dark:text-[#D1FAE5] leading-relaxed">
                These suggestions are friendly starting ideas to explore—not final career decisions. Choose any path below—or pick your own topic—to immediately develop your personalised 7-step Route Map.
              </p>
              <button
                type="button"
                onClick={() => onComplete(topScore.recommendedTopic, answers, computedScores)}
                className="min-h-[44px] mt-4 inline-flex items-center gap-2 rounded-xl clay-btn-primary px-5 py-2.5 text-sm font-semibold transition-all whitespace-nowrap"
              >
                Develop Route Map for {topScore.recommendedTopic}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {/* All-Subjects Visual Scoreboard */}
          <VisualScoreboard
            subjectScores={computedScores}
            selectedTopic={topScore?.recommendedTopic ?? ''}
            compact
            onSelectTopic={(topic) => onComplete(topic, answers, computedScores)}
          />

          {/* Gemini Personalised Suggestions */}
          {loadingSuggestions ? (
            <div className="rounded-[24px] clay-card p-10 text-center" role="status" aria-live="polite">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#6F31E2] dark:text-[#C4B5FD]" aria-hidden="true" />
              <p className="mt-3 font-medium text-[#221F3B] dark:text-[#F4F2FF]">
                Creating personalised topic ideas from your scores...
              </p>
              <p className="mt-1 text-sm text-[#595375] dark:text-[#C2BCE0]">
                Matching your interests across all subjects to clear learning routes.
              </p>
            </div>
          ) : errorMessage ? (
            <div role="alert" className="rounded-[24px] clay-pink p-6 space-y-4">
              <p className="text-sm font-semibold text-[#9F1239] dark:text-[#FECDD3]">{errorMessage}</p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void fetchSuggestions(answers, computedScores)}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl clay-btn-primary px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry AI suggestions
                </button>
                <button
                  type="button"
                  onClick={handleBackQuestion}
                  className="min-h-[44px] rounded-xl clay-card px-4 py-2 text-sm font-medium text-[#221F3B] dark:text-[#F4F2FF] hover:brightness-98 transition-all whitespace-nowrap shrink-0"
                >
                  Edit answers
                </button>
              </div>

              <div className="pt-4 border-t border-[#F4C4D5] dark:border-white/15">
                <p className="text-xs font-medium text-[#595375] dark:text-[#C2BCE0] mb-3">
                  Or select a subject topic directly to build your Route Map:
                </p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => onComplete(topic, answers, computedScores)}
                      className="min-h-[40px] rounded-xl clay-card px-3.5 py-2 text-sm font-medium text-[#221F3B] dark:text-[#F4F2FF] hover:ring-2 hover:ring-[#8344F6]/50 transition-all whitespace-nowrap"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {suggestions.map((item, idx) => (
                <div
                  key={item.topic}
                  className={`flex flex-col justify-between rounded-[24px] p-5 transition-all ${
                    idx % 2 === 0 ? 'clay-lavender' : 'clay-card'
                  }`}
                >
                  <div>
                    <p className="text-xs font-medium text-[#595375] dark:text-[#C2BCE0]">
                      {item.domain} · {item.scoreNote}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]">
                      {item.topic}
                    </h3>
                    <p className="mt-2 text-sm text-[#595375] dark:text-[#C2BCE0] leading-relaxed">
                      {item.whyItFits}
                    </p>
                    <p className="mt-3 text-xs font-medium text-[#11664C] dark:text-[#A7F3D0] clay-mint rounded-xl px-3 py-2">
                      First step: {item.starterFocus}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onComplete(item.topic, answers, computedScores)}
                    className="min-h-[44px] mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl clay-btn-primary px-4 py-2.5 text-sm font-semibold transition-all whitespace-nowrap"
                  >
                    Develop Route Map
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Alternative topic chooser if the student wants something different */}
          <form
            onSubmit={handleStartCustomTopic}
            aria-labelledby="other-topic-heading"
            className="rounded-[24px] clay-lavender p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2
                id="other-topic-heading"
                className="font-display text-base sm:text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]"
              >
                Didn’t like these suggestions? Choose any other topic you’re interested in
              </h2>
              <p className="mt-1 text-sm text-[#595375] dark:text-[#C2BCE0]">
                Pick one of the other subjects below or type your own topic—MindPath will set that as your selected topic and build your Route Map for it.
              </p>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Other subject topics to explore">
              {OTHER_EXPLORATION_TOPICS.filter(
                (t) => !suggestions.some((s) => s.topic.toLowerCase() === t.toLowerCase())
              ).map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => onComplete(topic, answers, computedScores)}
                  className="min-h-[40px] rounded-xl clay-card px-3.5 py-2 text-xs sm:text-sm font-medium text-[#221F3B] dark:text-[#F4F2FF] hover:ring-2 hover:ring-[#6F31E2] transition-all whitespace-nowrap"
                >
                  {topic}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <label htmlFor="custom-topic-input" className="sr-only">
                Enter your own interested topic
              </label>
              <input
                id="custom-topic-input"
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="Type any topic you want (e.g. Journalism, Robotics, Nursing, Law)..."
                className="min-h-[44px] flex-1 rounded-xl clay-inset px-4 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] dark:placeholder:text-[#A59EC6] focus:border-[#6F31E2] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!customTopic.trim()}
                className="min-h-[44px] rounded-xl clay-btn-primary px-5 py-2.5 text-sm font-semibold disabled:opacity-40 transition-all whitespace-nowrap shrink-0"
              >
                Use This Topic &amp; Build Route Map
              </button>
            </div>
          </form>

          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={handleBackQuestion}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-[#595375] dark:text-[#C2BCE0] hover:bg-white/70 dark:hover:bg-[#27214A] hover:text-[#221F3B] dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to quiz questions
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
