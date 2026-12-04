import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  PieChart,
  TrendingUp,
} from 'lucide-react';
import type { LearningRoute, SubjectScore } from '../types';

interface ScorePageProps {
  selectedTopic: string;
  route: LearningRoute;
  completedStepIds: string[];
  progressByTopic: Record<string, string[]>;
  routesByTopic: Record<string, LearningRoute>;
  subjectScores: SubjectScore[];
  onToggleStepComplete: (stepId: string) => void;
  onGoToRoute: () => void;
  onSelectTopic: (topic: string) => void;
}

type GraphMode = 'bar' | 'donut' | 'trend';

export function ScorePage({
  selectedTopic,
  route,
  completedStepIds,
  progressByTopic,
  routesByTopic,
  subjectScores,
  onToggleStepComplete,
  onGoToRoute,
  onSelectTopic,
}: ScorePageProps) {
  const [graphMode, setGraphMode] = useState<GraphMode>('bar');

  const steps = route.steps;
  const totalSteps = steps.length;
  const completedSteps = steps.filter((s) => completedStepIds.includes(s.id));
  const completedCount = completedSteps.length;
  const remainingCount = Math.max(0, totalSteps - completedCount);
  const learnedPercent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  // Estimate key concepts learned across completed steps
  const totalTerms = steps.reduce((acc, s) => acc + s.keyTerms.length, 0);
  const learnedTerms = completedSteps.reduce((acc, s) => acc + s.keyTerms.length, 0);
  const totalActions = steps.reduce((acc, s) => acc + s.nextActions.length, 0);
  const completedActions = completedSteps.reduce((acc, s) => acc + s.nextActions.length, 0);

  // Topics the student has actually engaged with (either active or has progress)
  const trackedTopics = Object.keys(progressByTopic)
    .filter((t) => t.trim().length > 0)
    .map((topic) => {
      const r = routesByTopic[topic];
      const count = r?.steps.length ?? 7;
      const done = r
        ? r.steps.filter((s) => (progressByTopic[topic] ?? []).includes(s.id)).length
        : (progressByTopic[topic] ?? []).length;
      const pct = count > 0 ? Math.min(100, Math.round((done / count) * 100)) : 0;
      return { topic, done, count, pct };
    });

  if (selectedTopic.trim() && !trackedTopics.some((t) => t.topic === selectedTopic.trim())) {
    trackedTopics.unshift({
      topic: selectedTopic.trim(),
      done: completedCount,
      count: totalSteps || 7,
      pct: learnedPercent,
    });
  }

  // Donut geometry
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (learnedPercent / 100) * circumference;

  // Cumulative trend line points
  const trendPoints =
    totalSteps > 0
      ? steps.map((step, idx) => {
          const doneSoFar = steps
            .slice(0, idx + 1)
            .filter((s) => completedStepIds.includes(s.id)).length;
          const pct = Math.round((doneSoFar / totalSteps) * 100);
          const x = totalSteps === 1 ? 150 : 32 + (idx / (totalSteps - 1)) * 436;
          const y = 165 - (pct / 100) * 130;
          return { step, pct, x, y };
        })
      : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="rounded-[24px] clay-lavender p-6 sm:p-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#595375] dark:text-[#C2BCE0]">
            Learning Progress &amp; Completion Score
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#221F3B] dark:text-[#F4F2FF]">
            {selectedTopic.trim() ? `${selectedTopic} Score` : 'Your Learning Score'}
          </h1>
          <p className="mt-1.5 text-sm text-[#595375] dark:text-[#C2BCE0]">
            See how much you have learned and completed in clear percentages and interactive graph modes.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToRoute}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl clay-btn-primary px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
        >
          {selectedTopic.trim() ? 'Open Route Map' : 'Choose a Topic'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Top Percentage KPI Row */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[20px] clay-lavender p-5">
          <p className="text-xs font-medium text-[#595375] dark:text-[#C2BCE0]">
            Learned &amp; Completed
          </p>
          <p className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#6F31E2] dark:text-[#C4B5FD] tabular-nums">
            {learnedPercent}%
          </p>
          <p className="mt-1 text-xs text-[#595375] dark:text-[#C2BCE0] tabular-nums">
            {completedCount} of {totalSteps || 0} steps done
          </p>
        </div>

        <div className="rounded-[20px] clay-mint p-5">
          <p className="text-xs font-medium text-[#11664C] dark:text-[#A7F3D0]">
            Steps Remaining
          </p>
          <p className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#221F3B] dark:text-white tabular-nums">
            {100 - learnedPercent}%
          </p>
          <p className="mt-1 text-xs text-[#11664C] dark:text-[#A7F3D0] tabular-nums">
            {remainingCount} steps left to explore
          </p>
        </div>

        <div className="rounded-[20px] clay-pink p-5">
          <p className="text-xs font-medium text-[#9F1239] dark:text-[#FECDD3]">
            Key Concepts Learned
          </p>
          <p className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#221F3B] dark:text-white tabular-nums">
            {totalTerms > 0 ? Math.round((learnedTerms / totalTerms) * 100) : 0}%
          </p>
          <p className="mt-1 text-xs text-[#9F1239] dark:text-[#FECDD3] tabular-nums">
            {learnedTerms} of {totalTerms} terms covered
          </p>
        </div>

        <div className="rounded-[20px] clay-card p-5">
          <p className="text-xs font-medium text-[#595375] dark:text-[#C2BCE0]">
            Practice Actions Done
          </p>
          <p className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#221F3B] dark:text-white tabular-nums">
            {totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0}%
          </p>
          <p className="mt-1 text-xs text-[#595375] dark:text-[#C2BCE0] tabular-nums">
            {completedActions} of {totalActions} actions completed
          </p>
        </div>
      </div>

      {/* Graph Modes Card */}
      <section aria-labelledby="score-graphs-heading" className="rounded-[24px] clay-card p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="score-graphs-heading"
              className="font-display text-lg sm:text-xl font-bold text-[#221F3B] dark:text-[#F4F2FF]"
            >
              Visual Progress Graphs
            </h2>
            <p className="text-xs sm:text-sm text-[#595375] dark:text-[#C2BCE0]">
              Switch between Bar, Donut, and Cumulative Trend views
            </p>
          </div>

          <div
            role="group"
            aria-label="Graph display mode"
            className="flex flex-wrap items-center gap-1.5 rounded-2xl clay-inset p-1.5"
          >
            <button
              type="button"
              aria-pressed={graphMode === 'bar'}
              onClick={() => setGraphMode('bar')}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                graphMode === 'bar'
                  ? 'clay-btn-primary'
                  : 'text-[#595375] dark:text-[#C2BCE0] hover:text-[#221F3B] dark:hover:text-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Bar Graph
            </button>
            <button
              type="button"
              aria-pressed={graphMode === 'donut'}
              onClick={() => setGraphMode('donut')}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                graphMode === 'donut'
                  ? 'clay-btn-primary'
                  : 'text-[#595375] dark:text-[#C2BCE0] hover:text-[#221F3B] dark:hover:text-white'
              }`}
            >
              <PieChart className="h-3.5 w-3.5" aria-hidden="true" />
              Donut Chart
            </button>
            <button
              type="button"
              aria-pressed={graphMode === 'trend'}
              onClick={() => setGraphMode('trend')}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                graphMode === 'trend'
                  ? 'clay-btn-primary'
                  : 'text-[#595375] dark:text-[#C2BCE0] hover:text-[#221F3B] dark:hover:text-white'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              Trend Curve
            </button>
          </div>
        </div>

        {totalSteps === 0 ? (
          <div className="rounded-2xl clay-inset p-8 text-center">
            <p className="font-display text-base font-semibold text-[#221F3B] dark:text-[#F4F2FF]">
              No active learning route selected yet
            </p>
            <p className="mt-1 text-sm text-[#595375] dark:text-[#C2BCE0]">
              Pick a topic in Route Map or complete the quiz to track your learned percentages and graphs.
            </p>
          </div>
        ) : (
          <>
            {graphMode === 'bar' && (
              <div className="grid gap-6 lg:grid-cols-12 items-end">
                <div className="lg:col-span-7 rounded-2xl clay-inset p-5">
                  <p className="text-xs font-semibold text-[#595375] dark:text-[#C2BCE0] mb-4">
                    Step-by-Step Completion Bars
                  </p>
                  <div
                    className="grid gap-3 items-end h-52 pt-4"
                    style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
                  >
                    {steps.map((step) => {
                      const isDone = completedStepIds.includes(step.id);
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => onToggleStepComplete(step.id)}
                          title={`${step.title}: ${isDone ? '100% learned' : 'Not completed yet'} (click to toggle)`}
                          className="group flex flex-col items-center justify-end h-full"
                        >
                          <span className="mb-1.5 font-mono text-[11px] font-semibold text-[#221F3B] dark:text-[#F4F2FF] tabular-nums">
                            {isDone ? '100%' : '0%'}
                          </span>
                          <div className="w-full max-w-[44px] flex-1 flex items-end justify-center">
                            <div
                              className={`w-full rounded-t-xl rounded-b-md transition-all duration-200 group-hover:scale-[1.04] ${
                                isDone
                                  ? 'bg-gradient-to-t from-[#169C73] to-[#4ADEB2] shadow-md'
                                  : 'bg-[#DCD2FB] dark:bg-[#312B54]'
                              }`}
                              style={{ height: isDone ? '100%' : '22%' }}
                            />
                          </div>
                          <span className="mt-2 font-mono text-[11px] font-medium text-[#595375] dark:text-[#C2BCE0]">
                            S{step.stepNumber}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-xs text-[#595375] dark:text-[#C2BCE0]">
                    Tip: Click any step bar to toggle whether you’ve learned it.
                  </p>
                </div>

                <div className="lg:col-span-5 space-y-2.5">
                  {steps.map((step) => {
                    const isDone = completedStepIds.includes(step.id);
                    return (
                      <div
                        key={step.id}
                        className="flex items-center justify-between gap-3 rounded-xl clay-inset px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              isDone ? 'text-[#169C73]' : 'text-[#9B93B8]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium text-[#221F3B] dark:text-[#F4F2FF]">
                            {step.stepNumber}. {step.title}
                          </span>
                        </div>
                        <span
                          className={`font-mono font-semibold tabular-nums shrink-0 ${
                            isDone
                              ? 'text-[#11664C] dark:text-[#6EE7B7]'
                              : 'text-[#595375] dark:text-[#C2BCE0]'
                          }`}
                        >
                          {isDone ? '100%' : '0%'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {graphMode === 'donut' && (
              <div className="grid gap-8 md:grid-cols-12 items-center">
                <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl clay-inset p-6">
                  <svg
                    width="180"
                    height="180"
                    viewBox="0 0 180 180"
                    role="img"
                    aria-label={`Donut chart showing ${learnedPercent}% learned and completed`}
                  >
                    <circle
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      className="text-[#E0D9FA] dark:text-[#2E2852]"
                      strokeWidth="18"
                    />
                    <circle
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke="#7C3AED"
                      strokeWidth="18"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeOffset}
                      transform="rotate(-90 90 90)"
                    />
                    <text
                      x="90"
                      y="86"
                      textAnchor="middle"
                      className="fill-[#221F3B] dark:fill-[#F4F2FF] font-display text-3xl font-bold"
                    >
                      {learnedPercent}%
                    </text>
                    <text
                      x="90"
                      y="108"
                      textAnchor="middle"
                      className="fill-[#595375] dark:fill-[#C2BCE0] text-xs font-medium"
                    >
                      Learned
                    </text>
                  </svg>
                </div>

                <div className="md:col-span-7 space-y-4">
                  <div className="rounded-2xl clay-mint p-4">
                    <div className="flex items-center justify-between text-sm font-semibold text-[#11664C] dark:text-[#A7F3D0]">
                      <span>Completed Milestones</span>
                      <span className="tabular-nums">{learnedPercent}%</span>
                    </div>
                    <p className="mt-1 text-xs text-[#174B3A] dark:text-[#D1FAE5]">
                      {completedCount} of {totalSteps} steps mastered in {selectedTopic}.
                    </p>
                  </div>
                  <div className="rounded-2xl clay-lavender p-4">
                    <div className="flex items-center justify-between text-sm font-semibold text-[#6F31E2] dark:text-[#DDD6FE]">
                      <span>Key Terms Understood</span>
                      <span className="tabular-nums">
                        {totalTerms > 0 ? Math.round((learnedTerms / totalTerms) * 100) : 0}%
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#595375] dark:text-[#C2BCE0]">
                      {learnedTerms} of {totalTerms} core ideas completed across finished steps.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {graphMode === 'trend' && (
              <div className="rounded-2xl clay-inset p-5">
                <p className="text-xs font-semibold text-[#595375] dark:text-[#C2BCE0] mb-3">
                  Cumulative Learning Progress Across Steps 1–{steps.length}
                </p>
                <svg
                  viewBox="0 0 500 200"
                  className="w-full h-56"
                  role="img"
                  aria-label={`Cumulative learning progress trend ending at ${learnedPercent}%`}
                >
                  {[0, 50, 100].map((pct) => {
                    const y = 165 - (pct / 100) * 130;
                    return (
                      <g key={pct}>
                        <line
                          x1="28"
                          y1={y}
                          x2="472"
                          y2={y}
                          stroke="currentColor"
                          className="text-[#DCD2FB] dark:text-[#342D5C]"
                          strokeDasharray="4 4"
                        />
                        <text
                          x="4"
                          y={y + 4}
                          className="fill-[#595375] dark:fill-[#C2BCE0] text-[10px] font-mono"
                        >
                          {pct}%
                        </text>
                      </g>
                    );
                  })}

                  {trendPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#169C73"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={trendPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                    />
                  )}

                  {trendPoints.map((p) => (
                    <g key={p.step.id}>
                      <circle cx={p.x} cy={p.y} r="6" fill="#7C3AED" stroke="#ffffff" strokeWidth="2" />
                      <text
                        x={p.x}
                        y="188"
                        textAnchor="middle"
                        className="fill-[#595375] dark:fill-[#C2BCE0] text-[11px] font-mono"
                      >
                        S{p.step.stepNumber}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            )}
          </>
        )}
      </section>

      {/* Topic-by-Topic & Quiz Subject Summary */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[24px] clay-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]">
            Topics You Have Explored
          </h2>
          {trackedTopics.length === 0 ? (
            <p className="text-sm text-[#595375] dark:text-[#C2BCE0]">
              Choose a topic to start tracking completion percentages across subjects.
            </p>
          ) : (
            <div className="space-y-3">
              {trackedTopics.map((item) => (
                <div key={item.topic} className="rounded-2xl clay-inset p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => onSelectTopic(item.topic)}
                      className="font-semibold text-[#221F3B] dark:text-[#F4F2FF] hover:text-[#6F31E2] text-left truncate"
                    >
                      {item.topic}
                    </button>
                    <span className="font-mono text-xs font-bold text-[#6F31E2] dark:text-[#C4B5FD] tabular-nums">
                      {item.pct}% ({item.done}/{item.count})
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/80 dark:bg-[#242042]">
                    <div
                      className="h-full rounded-full bg-[#169C73] transition-transform duration-200 origin-left"
                      style={{ transform: `scaleX(${Math.max(0.03, item.pct / 100)})` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-[24px] clay-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]">
            Quiz Subject Affinity Scores
          </h2>
          {subjectScores.length === 0 ? (
            <p className="text-sm text-[#595375] dark:text-[#C2BCE0]">
              Complete the 6-question career quiz to view your subject percentages here.
            </p>
          ) : (
            <div className="space-y-3">
              {subjectScores.map((s) => (
                <div key={s.domain} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-[#221F3B] dark:text-[#F4F2FF]">{s.domain}</span>
                    <span className="font-mono font-semibold text-[#11664C] dark:text-[#6EE7B7] tabular-nums">
                      {s.score}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full clay-inset">
                    <div
                      className="h-full rounded-full bg-[#8344F6] transition-transform duration-200 origin-left"
                      style={{ transform: `scaleX(${Math.max(0.05, s.score / 100)})` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
