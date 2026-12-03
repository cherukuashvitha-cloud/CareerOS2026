import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Loader2,
  MessageCircle,
  RefreshCw,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import { POPULAR_TOPICS } from '../data/careerData';
import type { LearningRoute, RouteStep } from '../types';

interface RouteMapPageProps {
  selectedTopic: string;
  route: LearningRoute;
  completedStepIds: string[];
  isLoadingRoute: boolean;
  routeError: string | null;
  onToggleStepComplete: (stepId: string) => void;
  onChangeTopic: (newTopic: string) => void;
  onRetryRoute: () => void;
  onAskMentorAboutStep: (step: RouteStep) => void;
}

export function RouteMapPage({
  selectedTopic,
  route,
  completedStepIds,
  isLoadingRoute,
  routeError,
  onToggleStepComplete,
  onChangeTopic,
  onRetryRoute,
  onAskMentorAboutStep,
}: RouteMapPageProps) {
  const [selectedStepId, setSelectedStepId] = useState<string>(route.steps[0]?.id ?? '');
  const [topicDraft, setTopicDraft] = useState(selectedTopic);
  const [showTopicSwitcher, setShowTopicSwitcher] = useState(false);

  useEffect(() => {
    setTopicDraft(selectedTopic);
  }, [selectedTopic]);

  useEffect(() => {
    if (route.steps.length > 0 && !route.steps.some((s) => s.id === selectedStepId)) {
      setSelectedStepId(route.steps[0].id);
    }
  }, [route, selectedStepId]);

  const activeStep = route.steps.find((s) => s.id === selectedStepId) ?? route.steps[0];
  const totalSteps = route.steps.length || 7;
  const completedCount = route.steps.filter((s) => completedStepIds.includes(s.id)).length;
  const progressPercent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  const handleTopicSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = topicDraft.trim();
    if (!cleaned) return;
    onChangeTopic(cleaned);
    setShowTopicSwitcher(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header & Progress */}
      <div className="rounded-[24px] clay-lavender p-6 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5D567C]">
              <span>Personalised Learning Route</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalSteps} steps</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setShowTopicSwitcher((prev) => !prev)}
                className="font-semibold text-[#7C3AED] hover:underline"
              >
                {showTopicSwitcher ? 'Hide topic switcher' : 'Switch topic'}
              </button>
            </div>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#221F3B]">
              {selectedTopic}
            </h1>
            <p className="mt-2 text-sm text-[#5D567C] leading-relaxed">{route.overview}</p>
          </div>

          <div className="w-full lg:w-72 shrink-0 rounded-2xl clay-mint p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#11664C] mb-2">
              <span>Completed</span>
              <span className="tabular-nums">
                {completedCount} of {totalSteps} ({progressPercent}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/80">
              <div
                className="h-full rounded-full bg-[#169C73] transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${progressPercent / 100})` }}
              />
            </div>
          </div>
        </div>

        {showTopicSwitcher && (
          <form
            onSubmit={handleTopicSubmit}
            className="mt-6 border-t border-white/60 pt-5 space-y-3"
          >
            <label
              htmlFor="route-topic-input"
              className="block text-xs font-semibold text-[#221F3B]"
            >
              Change your learning topic (this updates your Route Map, Opportunities, and Mentor)
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="route-topic-input"
                type="text"
                value={topicDraft}
                onChange={(e) => setTopicDraft(e.target.value)}
                placeholder="Enter a topic like Social Work, Python Web Development, Data Analytics..."
                className="flex-1 rounded-xl clay-inset px-4 py-2.5 text-sm text-[#221F3B] focus:border-[#8344F6] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!topicDraft.trim() || isLoadingRoute}
                className="rounded-xl clay-btn-primary px-5 py-2.5 text-sm font-semibold disabled:opacity-50 transition-all whitespace-nowrap shrink-0"
              >
                Update route
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {POPULAR_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setTopicDraft(topic);
                    onChangeTopic(topic);
                    setShowTopicSwitcher(false);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedTopic === topic
                      ? 'bg-[#8344F6] text-white'
                      : 'bg-white/80 text-[#5D567C] hover:bg-white'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
          </form>
        )}
      </div>

      {isLoadingRoute && (
        <div className="rounded-[24px] clay-card p-8 flex items-center gap-4">
          <Loader2 className="h-6 w-6 animate-spin text-[#8344F6] shrink-0" aria-hidden="true" />
          <div>
            <p className="font-display text-base font-semibold text-[#221F3B]">
              Personalising your learning route for {selectedTopic}...
            </p>
            <p className="text-sm text-[#656082]">
              Organizing clear beginner steps and practical next actions.
            </p>
          </div>
        </div>
      )}

      {routeError && (
        <div
          role="alert"
          className="rounded-[24px] clay-pink p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <p className="text-sm font-medium text-[#9F1239]">{routeError}</p>
          <button
            type="button"
            onClick={onRetryRoute}
            className="inline-flex items-center gap-2 rounded-xl clay-btn-primary px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry route generation
          </button>
        </div>
      )}

      {/* Two-Column Route Stage & Step Detail */}
      {!isLoadingRoute && route.steps.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Step List */}
          <div className="lg:col-span-5 space-y-3">
            {route.steps.map((step) => {
              const isSelected = activeStep?.id === step.id;
              const isDone = completedStepIds.includes(step.id);

              return (
                <div
                  key={step.id}
                  className={`rounded-2xl transition-all ${
                    isSelected
                      ? 'clay-lavender ring-2 ring-[#8344F6]/60'
                      : isDone
                      ? 'clay-mint'
                      : 'clay-card hover:brightness-99'
                  }`}
                >
                  <div className="flex items-start gap-3 p-4">
                    <button
                      type="button"
                      onClick={() => onToggleStepComplete(step.id)}
                      aria-label={
                        isDone
                          ? `Mark step ${step.stepNumber} (${step.title}) incomplete`
                          : `Mark step ${step.stepNumber} (${step.title}) complete`
                      }
                      className="mt-0.5 shrink-0 rounded-full p-1 text-[#11664C] hover:bg-white/70 transition-colors"
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5 text-[#11664C]" aria-hidden="true" />
                      ) : (
                        <Circle className="h-5 w-5 text-[#8E87A3]" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedStepId(step.id)}
                      className="flex-1 text-left"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#656082]">
                        <span className="font-mono font-medium tabular-nums">
                          Step 0{step.stepNumber}
                        </span>
                        <span className="tabular-nums">
                          {isDone ? 'Completed' : step.estimatedTime}
                        </span>
                      </div>
                      <p
                        className={`mt-1 font-display text-base font-semibold ${
                          isDone ? 'text-[#11664C]' : 'text-[#221F3B]'
                        }`}
                      >
                        {step.title}
                      </p>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Step Detail Deck */}
          {activeStep && (
            <div className="lg:col-span-7 rounded-[24px] clay-card p-6 sm:p-8 lg:sticky lg:top-24">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#656082]">
                  <span className="font-mono tabular-nums">
                    Step 0{activeStep.stepNumber} of 0{totalSteps}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Estimated pace: {activeStep.estimatedTime}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleStepComplete(activeStep.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    completedStepIds.includes(activeStep.id)
                      ? 'clay-mint text-[#11664C]'
                      : 'clay-btn-primary'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {completedStepIds.includes(activeStep.id) ? 'Completed' : 'Mark step complete'}
                </button>
              </div>

              <h2 className="mt-4 font-display text-2xl font-bold text-[#221F3B]">
                {activeStep.title}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#656082] leading-relaxed">
                {activeStep.description}
              </p>

              {/* Suggested Next Actions */}
              <div className="mt-6 border-t border-[#E6E0FA] pt-6">
                <h3 className="font-display text-sm font-bold text-[#221F3B]">
                  Suggested next actions
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {activeStep.nextActions.map((action, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 rounded-2xl clay-inset p-3.5 text-sm text-[#221F3B]"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-[#EFEAFF] font-mono text-xs font-semibold text-[#7C3AED] tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{action}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Helpful Key Terms */}
              {activeStep.keyTerms.length > 0 && (
                <div className="mt-6 border-t border-[#E6E0FA] pt-6">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[#8344F6]" aria-hidden="true" />
                    <h3 className="font-display text-sm font-bold text-[#221F3B]">
                      Key terms in plain language
                    </h3>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {activeStep.keyTerms.map((item) => (
                      <div
                        key={item.term}
                        className="rounded-2xl clay-lavender p-3.5"
                      >
                        <p className="font-display text-sm font-semibold text-[#221F3B]">
                          {item.term}
                        </p>
                        <p className="mt-1 text-xs text-[#5D567C] leading-relaxed">
                          {item.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step Footer Actions */}
              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E0FA] pt-5">
                <button
                  type="button"
                  onClick={() => onAskMentorAboutStep(activeStep)}
                  className="inline-flex items-center gap-2 rounded-xl clay-lavender px-4 py-2.5 text-sm font-semibold text-[#221F3B] hover:brightness-98 transition-all whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
                  Ask Mentor about this step
                </button>

                {activeStep.stepNumber < totalSteps && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = route.steps.find(
                        (s) => s.stepNumber === activeStep.stepNumber + 1
                      );
                      if (next) setSelectedStepId(next.id);
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C3AED] hover:text-[#6D28D9] whitespace-nowrap shrink-0"
                  >
                    Next step
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
