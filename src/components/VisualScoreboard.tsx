import { ArrowRight, BarChart3 } from 'lucide-react';
import type { SubjectScore } from '../types';

interface VisualScoreboardProps {
  subjectScores: SubjectScore[];
  selectedTopic: string;
  completedCount?: number;
  totalSteps?: number;
  onSelectTopic?: (topic: string) => void;
  onTakeQuiz?: () => void;
  compact?: boolean;
}

const SHORT_DOMAIN_LABELS: Record<string, string> = {
  'Social Work & Community': 'Social Work',
  'Technology & Software': 'Technology',
  'Science & Healthcare': 'Science & Health',
  'Arts, Design & Media': 'Arts & Media',
  'Business, Law & Policy': 'Business & Law',
};

const BAR_STYLES = [
  'bg-gradient-to-t from-[#7C3AED] to-[#A77BFA] shadow-[0_8px_16px_-4px_rgba(124,58,237,0.35),inset_0_2px_3px_rgba(255,255,255,0.45)]',
  'bg-gradient-to-t from-[#169C73] to-[#4ADEB2] shadow-[0_8px_16px_-4px_rgba(22,156,115,0.3),inset_0_2px_3px_rgba(255,255,255,0.45)]',
  'bg-gradient-to-t from-[#C7A6FC] to-[#E0CEFD] shadow-[inset_0_2px_3px_rgba(255,255,255,0.6)]',
  'bg-gradient-to-t from-[#F5A8C4] to-[#FAD0DF] shadow-[inset_0_2px_3px_rgba(255,255,255,0.6)]',
  'bg-gradient-to-t from-[#9EC8F8] to-[#C5E0FC] shadow-[inset_0_2px_3px_rgba(255,255,255,0.6)]',
];

export function VisualScoreboard({
  subjectScores,
  selectedTopic,
  completedCount = 0,
  totalSteps = 7,
  onSelectTopic,
  onTakeQuiz,
  compact = false,
}: VisualScoreboardProps) {
  const hasScores = subjectScores && subjectScores.length > 0;
  const topSubject = hasScores ? subjectScores[0] : null;
  const socialSubject = hasScores
    ? subjectScores.find((s) => s.domain === 'Social Work & Community')
    : null;
  const routePercent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  if (!hasScores) {
    return (
      <section aria-label="Visual Scoreboard" className="rounded-[24px] clay-card p-6 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#656082] dark:text-[#C2BCE0]">
              <BarChart3 className="h-4 w-4 text-[#8344F6] dark:text-[#C4B5FD]" aria-hidden="true" />
              <span>Visual Scoreboard</span>
            </div>
            <h2 className="mt-1 font-display text-lg sm:text-xl font-bold text-[#221F3B] dark:text-[#F4F2FF]">
              All-Subjects Scoreboard
            </h2>
            <p className="mt-1 text-sm text-[#656082] dark:text-[#C2BCE0]">
              Take the 6-question all-subjects quiz to see your visual scores across Social Work, Science, Arts, Business, and Technology.
            </p>
          </div>
          {onTakeQuiz && (
            <button
              type="button"
              onClick={onTakeQuiz}
              className="inline-flex items-center gap-2 rounded-xl clay-btn-primary px-5 py-2.5 text-sm font-semibold transition-all whitespace-nowrap shrink-0"
            >
              Take Career Quiz
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Visual Scoreboard" className="space-y-4">
      {/* Top 4 Pastel Clay KPI Cards */}
      {!compact && (
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[20px] clay-lavender p-4 sm:p-5">
            <p className="text-xs font-medium text-[#5D567C] dark:text-[#C2BCE0]">Top Subject Match</p>
            <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#221F3B] dark:text-[#F4F2FF] tabular-nums">
              {topSubject?.score ?? 0}%
            </p>
            <p className="mt-1 text-xs font-semibold text-[#6F31E2] dark:text-[#C4B5FD] truncate">
              {topSubject?.domain}
            </p>
          </div>

          <div className="rounded-[20px] clay-mint p-4 sm:p-5">
            <p className="text-xs font-medium text-[#11664C] dark:text-[#A7F3D0]">Social &amp; Community</p>
            <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#221F3B] dark:text-[#F4F2FF] tabular-nums">
              {socialSubject?.score ?? 0}%
            </p>
            <p className="mt-1 text-xs font-medium text-[#11664C] dark:text-[#A7F3D0] truncate">
              {(socialSubject?.score ?? 0) >= 45
                ? 'Strong fit for Social Work'
                : 'Social impact affinity'}
            </p>
          </div>

          <div className="rounded-[20px] clay-pink p-4 sm:p-5">
            <p className="text-xs font-medium text-[#9F1239] dark:text-[#FECDD3]">Route Map Progress</p>
            <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#221F3B] dark:text-[#F4F2FF] tabular-nums">
              {routePercent}%
            </p>
            <p className="mt-1 text-xs font-medium text-[#9F1239] dark:text-[#FECDD3] tabular-nums truncate">
              {completedCount} of {totalSteps} steps done
            </p>
          </div>

          <div className="rounded-[20px] clay-card p-4 sm:p-5">
            <p className="text-xs font-medium text-[#656082] dark:text-[#C2BCE0]">Active Topic</p>
            <p className="mt-2 font-display text-base sm:text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF] line-clamp-2">
              {selectedTopic.trim() || 'Choose a topic'}
            </p>
            <p className="mt-1 text-xs text-[#656082] dark:text-[#C2BCE0] tabular-nums">
              {subjectScores.length} subjects scored
            </p>
          </div>
        </div>
      )}

      {/* Main Clay Visual Scoreboard Chart + Ranked Bars */}
      <div className="rounded-[24px] clay-card p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#656082] dark:text-[#C2BCE0]">
              <BarChart3 className="h-4 w-4 text-[#8344F6] dark:text-[#C4B5FD]" aria-hidden="true" />
              <span>Visual Scoreboard · All Subjects</span>
            </div>
            <h3 className="mt-1 font-display text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]">
              Subject Affinity &amp; Score Comparison
            </h3>
          </div>
          {onSelectTopic && (
            <span className="text-xs text-[#656082] dark:text-[#C2BCE0]">
              Click any subject column to develop its Route Map
            </span>
          )}
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12 items-end">
          {/* Clay 3D Vertical Column Chart */}
          <div className="lg:col-span-6 rounded-2xl clay-inset p-5">
            <div className="grid grid-cols-5 gap-3 items-end h-48 pt-6">
              {subjectScores.map((item, idx) => {
                const barHeight = Math.max(18, item.score);
                const isSocial = item.domain === 'Social Work & Community';
                const barClass = isSocial
                  ? BAR_STYLES[1]
                  : idx === 0
                  ? BAR_STYLES[0]
                  : BAR_STYLES[Math.min(idx + 1, BAR_STYLES.length - 1)];

                return (
                  <button
                    key={item.domain}
                    type="button"
                    disabled={!onSelectTopic}
                    onClick={() => onSelectTopic?.(item.recommendedTopic)}
                    title={`${item.domain}: ${item.score}%`}
                    className={`group flex flex-col items-center justify-end h-full ${
                      onSelectTopic ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <span className="mb-1.5 font-mono text-[11px] font-semibold text-[#221F3B] dark:text-[#F4F2FF] tabular-nums">
                      {item.score}%
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end justify-center">
                      <div
                        className={`w-full rounded-t-xl rounded-b-md transition-transform duration-200 group-hover:scale-[1.03] ${barClass}`}
                        style={{ height: `${barHeight}%` }}
                      />
                    </div>
                    <span className="mt-2.5 text-[11px] font-medium text-[#656082] dark:text-[#C2BCE0] text-center leading-tight line-clamp-2">
                      {SHORT_DOMAIN_LABELS[item.domain] ?? item.domain}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ranked Scoreboard Rows */}
          <div className="lg:col-span-6 space-y-3">
            {subjectScores.map((item, idx) => {
              const isSocial = item.domain === 'Social Work & Community';
              return (
                <div key={item.domain} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#656082] dark:text-[#C2BCE0] tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span className="font-medium text-[#221F3B] dark:text-[#F4F2FF]">{item.domain}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-[#221F3B] dark:text-[#F4F2FF] tabular-nums">
                        {item.score}%
                      </span>
                      {onSelectTopic && (
                        <button
                          type="button"
                          onClick={() => onSelectTopic(item.recommendedTopic)}
                          className="text-xs font-semibold text-[#7C3AED] dark:text-[#C4B5FD] hover:underline whitespace-nowrap"
                        >
                          Build {item.recommendedTopic} route
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full clay-inset">
                    <div
                      className={`h-full rounded-full transition-transform duration-200 origin-left ${
                        isSocial ? 'bg-[#169C73]' : 'bg-[#8344F6]'
                      }`}
                      style={{ transform: `scaleX(${Math.max(0.08, item.score / 100)})` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
