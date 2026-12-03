import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, RefreshCw } from 'lucide-react';
import {
  QUIZ_QUESTIONS,
  POPULAR_TOPICS,
  computeSubjectScores,
} from '../data/careerData';
import { VisualScoreboard } from './VisualScoreboard';
import type { CareerSuggestion, QuizAnswers, SubjectScore } from '../types';

interface CareerQuizProps {
  initialAnswers: QuizAnswers;
  currentCourse: string;
  onComplete: (topic: string, answers: QuizAnswers, scores: SubjectScore[]) => void;
  onSkip: () => void;
}

export function CareerQuiz({
  initialAnswers,
  currentCourse,
  onComplete,
  onSkip,
}: CareerQuizProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>(initialAnswers);
  const [customDrafts, setCustomDrafts] = useState<Record<keyof QuizAnswers, string>>({
    q1: '',
    q2: '',
    q3: '',
    q4: '',
    q5: '',
    q6: '',
  });
  const [phase, setPhase] = useState<'questions' | 'results'>('questions');
  const [computedScores, setComputedScores] = useState<SubjectScore[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<CareerSuggestion[]>([]);
  const [customTopic, setCustomTopic] = useState('');

  const currentQuestion = QUIZ_QUESTIONS[stepIndex];
  const currentAnswer = answers[currentQuestion.id];

  const handleSelectChoice = (choiceLabel: string) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: choiceLabel }));
    setCustomDrafts((prev) => ({ ...prev, [currentQuestion.id]: '' }));
    setErrorMessage(null);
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

    try {
      const response = await fetch('/api/quiz/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: finalAnswers,
          subjectScores: scores,
          course: currentCourse,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not load career suggestions.');
      }
      setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong loading suggestions.';
      setErrorMessage(msg);
      setSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleNext = () => {
    if (!currentAnswer.trim()) {
      setErrorMessage('Choose an option, type your own answer, or pick "help me explore".');
      return;
    }
    if (stepIndex < QUIZ_QUESTIONS.length - 1) {
      setStepIndex((prev) => prev + 1);
      setErrorMessage(null);
    } else {
      const scores = computeSubjectScores(answers);
      setComputedScores(scores);
      void fetchSuggestions(answers, scores);
    }
  };

  const handleBack = () => {
    if (phase === 'results') {
      setPhase('questions');
      setStepIndex(QUIZ_QUESTIONS.length - 1);
      return;
    }
    if (stepIndex > 0) {
      setStepIndex((prev) => prev - 1);
      setErrorMessage(null);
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Gentle Intro Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src="/assets/aistudio/image_e47dad61.png"
            alt="CareerOS logo"
            className="h-11 w-11 rounded-2xl object-cover shadow-md border border-white/80 bg-black shrink-0"
          />
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#221F3B]">
              Student All-Subjects Career Quiz
            </h1>
            <p className="text-sm text-[#656082]">
              Discover your strongest subjects—from Social Work to Science, Design, Business, and Tech
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="text-sm font-medium text-[#656082] hover:text-[#7C3AED] transition-colors whitespace-nowrap shrink-0 py-2 px-3 rounded-xl"
        >
          Skip to Home
        </button>
      </div>

      {phase === 'questions' ? (
        <div className="rounded-[24px] clay-card p-6 sm:p-8">
          {/* Progress bar */}
          <div className="mb-6">
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#656082]">
              <span className="tabular-nums">
                Question {currentQuestion.number} of {QUIZ_QUESTIONS.length} · {currentQuestion.category}
              </span>
              <span className="tabular-nums font-semibold text-[#7C3AED]">
                {Math.round(((stepIndex + 1) / QUIZ_QUESTIONS.length) * 100)}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full clay-inset">
              <div
                className="h-full rounded-full bg-[#8344F6] transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${(stepIndex + 1) / QUIZ_QUESTIONS.length})` }}
              />
            </div>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#221F3B] text-balance">
            {currentQuestion.question}
          </h2>
          <p className="mt-1.5 text-sm text-[#656082]">{currentQuestion.helper}</p>

          <div className="mt-6 space-y-2.5">
            {currentQuestion.choices.map((choice) => {
              const isSelected =
                currentAnswer === choice.label && customDrafts[currentQuestion.id] === '';
              return (
                <button
                  key={choice.label}
                  type="button"
                  onClick={() => handleSelectChoice(choice.label)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left text-sm sm:text-base transition-all duration-150 ${
                    isSelected
                      ? 'clay-lavender text-[#221F3B] font-medium ring-2 ring-[#8344F6]/60'
                      : 'clay-inset text-[#221F3B] hover:bg-[#EFEAFF]/70'
                  }`}
                >
                  <span>{choice.label}</span>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      isSelected
                        ? 'border-[#8344F6] bg-[#8344F6] text-white'
                        : 'border-[#C8C1DC] bg-white'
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
              className="block text-xs font-medium text-[#656082] mb-1.5"
            >
              Or write your own answer (mention any subject or interest you like)
            </label>
            <input
              id={`custom-${currentQuestion.id}`}
              type="text"
              value={customDrafts[currentQuestion.id]}
              onChange={(e) => handleCustomInputChange(e.target.value)}
              placeholder="Type what fits you best..."
              className="w-full rounded-2xl clay-inset px-4 py-3 text-sm text-[#221F3B] placeholder:text-[#8E87A3] focus:border-[#8344F6] focus:outline-none"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="mt-4 text-sm font-medium text-[#B42318]">
              {errorMessage}
            </p>
          )}

          {/* Footer actions */}
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-[#E6E0FA] pt-5">
            <button
              type="button"
              onClick={handleBack}
              disabled={stepIndex === 0}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-[#656082] hover:bg-[#EFEAFF] hover:text-[#221F3B] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 rounded-xl clay-btn-primary px-6 py-2.5 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
            >
              {stepIndex === QUIZ_QUESTIONS.length - 1 ? 'See my scores & route ideas' : 'Next'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Subject Score Highlight Banner */}
          {hasStrongSocialScore && socialScore ? (
            <div className="rounded-[24px] clay-mint p-6">
              <p className="text-xs font-semibold text-[#11664C]">
                Nice score in Social &amp; Community · {socialScore.score}% match
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#221F3B]">
                You scored strongly on social-related questions — explore Social Work!
              </h2>
              <p className="mt-2 text-sm text-[#174B3A] leading-relaxed">
                Your thoughtful answers on community support and working with people show real strength in empathy and field impact. We recommend going through the{' '}
                <span className="font-semibold">Social Work &amp; Community Development</span> learning route—and remember, these are ideas to explore, never final decisions.
              </p>
              <button
                type="button"
                onClick={() =>
                  onComplete('Social Work & Community Development', answers, computedScores)
                }
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#11664C] px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[#0D523D] transition-colors whitespace-nowrap"
              >
                Develop Social Work Route Map
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : topScore ? (
            <div className="rounded-[24px] clay-mint p-6">
              <p className="text-xs font-semibold text-[#11664C]">
                Top subject match · {topScore.domain} ({topScore.score}%)
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#221F3B]">
                Your strongest subject area is {topScore.domain}
              </h2>
              <p className="mt-2 text-sm text-[#174B3A] leading-relaxed">
                These suggestions are friendly starting ideas to explore—not final career decisions. Choose any path below to immediately develop your personalised 7-step Route Map.
              </p>
              <button
                type="button"
                onClick={() => onComplete(topScore.recommendedTopic, answers, computedScores)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl clay-btn-primary px-5 py-2.5 text-sm font-semibold transition-all whitespace-nowrap"
              >
                Develop Route Map for {topScore.recommendedTopic}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {/* All-Subjects Visual Scoreboard */}
          <VisualScoreboard
            subjectScores={computedScores}
            selectedTopic={topScore?.recommendedTopic ?? 'Social Work & Community Development'}
            compact
            onSelectTopic={(topic) => onComplete(topic, answers, computedScores)}
          />

          {/* Gemini Personalised Suggestions */}
          {loadingSuggestions ? (
            <div className="rounded-[24px] clay-card p-10 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#8344F6]" aria-hidden="true" />
              <p className="mt-3 font-medium text-[#221F3B]">
                Creating personalised topic ideas from your scores...
              </p>
              <p className="mt-1 text-sm text-[#656082]">
                Matching your interests across all subjects to clear learning routes.
              </p>
            </div>
          ) : errorMessage ? (
            <div className="rounded-[24px] clay-pink p-6 space-y-4">
              <p className="text-sm font-medium text-[#9F1239]">{errorMessage}</p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void fetchSuggestions(answers, computedScores)}
                  className="inline-flex items-center gap-2 rounded-xl clay-btn-primary px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry AI suggestions
                </button>
                <button
                  type="button"
                  onClick={handleBack}
                  className="rounded-xl clay-card px-4 py-2 text-sm font-medium text-[#221F3B] hover:brightness-98 transition-all whitespace-nowrap shrink-0"
                >
                  Edit answers
                </button>
              </div>

              <div className="pt-4 border-t border-[#F4C4D5]">
                <p className="text-xs font-medium text-[#656082] mb-3">
                  Or select a subject topic directly to build your Route Map:
                </p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => onComplete(topic, answers, computedScores)}
                      className="rounded-xl clay-card px-3.5 py-2 text-sm font-medium text-[#221F3B] hover:ring-2 hover:ring-[#8344F6]/50 transition-all whitespace-nowrap"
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
                    <p className="text-xs font-medium text-[#5D567C]">
                      {item.domain} · {item.scoreNote}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#221F3B]">
                      {item.topic}
                    </h3>
                    <p className="mt-2 text-sm text-[#656082] leading-relaxed">
                      {item.whyItFits}
                    </p>
                    <p className="mt-3 text-xs font-medium text-[#11664C] clay-mint rounded-xl px-3 py-2">
                      First step: {item.starterFocus}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onComplete(item.topic, answers, computedScores)}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl clay-btn-primary px-4 py-2.5 text-sm font-semibold transition-all whitespace-nowrap"
                  >
                    Develop Route Map
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Custom topic input */}
          <form
            onSubmit={handleStartCustomTopic}
            className="rounded-[24px] clay-card p-5 sm:p-6"
          >
            <label
              htmlFor="custom-topic-input"
              className="block font-display text-base font-semibold text-[#221F3B]"
            >
              Interested in a different subject or career topic?
            </label>
            <p className="mt-1 text-sm text-[#656082]">
              Enter any subject—such as Social Work, Environmental Science, Law, Python Web Development, or Graphic Design—and CareerOS will develop a custom Route Map for you.
            </p>
            <div className="mt-4 flex flex-col sm:flex-row gap-3">
              <input
                id="custom-topic-input"
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="e.g. Social Work, Journalism, Robotics, Nursing..."
                className="flex-1 rounded-xl clay-inset px-4 py-2.5 text-sm text-[#221F3B] placeholder:text-[#8E87A3] focus:border-[#8344F6] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!customTopic.trim()}
                className="rounded-xl bg-[#221F3B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#353059] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
              >
                Develop Route Map
              </button>
            </div>
          </form>

          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-[#656082] hover:bg-white/70 hover:text-[#221F3B] transition-colors"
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
