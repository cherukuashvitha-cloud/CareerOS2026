import { useMemo, useState } from 'react';
import { ExternalLink, Search, RotateCcw } from 'lucide-react';
import {
  OPPORTUNITIES_CATALOG,
  formatDeadlineLabel,
  getDaysUntil,
  isTopicRelevant,
} from '../data/careerData';
import type { LocationMode, OpportunityType } from '../types';

interface OpportunitiesPageProps {
  selectedTopic: string;
}

const TYPES: Array<'All' | OpportunityType> = [
  'All',
  'Hackathon',
  'Ideathon',
  'Internship',
  'Event & Program',
];

function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function OpportunitiesPage({ selectedTopic }: OpportunitiesPageProps) {
  const hasTopic = selectedTopic.trim().length > 0;
  const [selectedType, setSelectedType] = useState<'All' | OpportunityType>('All');
  const [topicFilter, setTopicFilter] = useState<string>(hasTopic ? 'recommended' : 'all');
  const [locationFilter, setLocationFilter] = useState<'All' | LocationMode>('All');
  const [deadlineWindow, setDeadlineWindow] = useState<'all' | '30' | '90'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Guard: never display expired opportunities as current
  const activeOpportunities = useMemo(() => {
    return OPPORTUNITIES_CATALOG.filter((opp) => getDaysUntil(opp.deadlineISO) >= 0).sort((a, b) => {
      const aMatch = isTopicRelevant(a, selectedTopic) ? 0 : 1;
      const bMatch = isTopicRelevant(b, selectedTopic) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.deadlineISO.localeCompare(b.deadlineISO);
    });
  }, [selectedTopic]);

  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    activeOpportunities.forEach((opp) => opp.topicTags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [activeOpportunities]);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return activeOpportunities.filter((opp) => {
      if (selectedType !== 'All' && opp.type !== selectedType) return false;
      if (topicFilter === 'recommended' && !isTopicRelevant(opp, selectedTopic)) {
        return false;
      }
      if (
        topicFilter !== 'all' &&
        topicFilter !== 'recommended' &&
        !opp.topicTags.includes(topicFilter)
      ) {
        return false;
      }
      if (locationFilter !== 'All' && opp.locationMode !== locationFilter) return false;

      const days = getDaysUntil(opp.deadlineISO);
      if (deadlineWindow === '30' && days > 30) return false;
      if (deadlineWindow === '90' && days > 90) return false;

      if (query) {
        const haystack = `${opp.title} ${opp.organizer} ${opp.description} ${opp.topicTags.join(' ')}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [
    activeOpportunities,
    selectedType,
    topicFilter,
    selectedTopic,
    locationFilter,
    deadlineWindow,
    searchQuery,
  ]);

  const resetFilters = () => {
    setSelectedType('All');
    setTopicFilter('all');
    setLocationFilter('All');
    setDeadlineWindow('all');
    setSearchQuery('');
  };

  const getClayTone = (type: OpportunityType) => {
    switch (type) {
      case 'Hackathon':
        return 'clay-lavender';
      case 'Ideathon':
        return 'clay-pink';
      case 'Internship':
        return 'clay-mint';
      default:
        return 'clay-card';
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="rounded-[24px] clay-card p-6 sm:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#656082] dark:text-[#C2BCE0]">
              Current &amp; upcoming listings{hasTopic ? ` · Tailored for ${selectedTopic}` : ''}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#221F3B] dark:text-[#F4F2FF]">
              Opportunities Explorer
            </h1>
            <p className="mt-1.5 text-sm text-[#656082] dark:text-[#C2BCE0]">
              Active hackathons, ideathons, internships, and student programs with verified upcoming deadlines.
            </p>
          </div>
          <p aria-live="polite" className="text-xs font-medium text-[#11664C] dark:text-[#A7F3D0] tabular-nums shrink-0">
            Showing {filtered.length} of {activeOpportunities.length} open opportunities
          </p>
        </div>

        {/* Interactive Filters */}
        <div className="mt-6 space-y-4 border-t border-[#E6E0FA] dark:border-[#342D5C] pt-5">
          {/* Type segmented tabs */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by opportunity type">
            {TYPES.map((type) => {
              const active = selectedType === type;
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedType(type)}
                  className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'clay-btn-primary font-semibold'
                      : 'clay-inset text-[#595375] dark:text-[#C2BCE0] hover:text-[#221F3B] dark:hover:text-white'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>

          {/* Search + Dropdown filters */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595375] dark:text-[#C2BCE0]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search opportunities..."
                aria-label="Search opportunities"
                className="min-h-[44px] w-full rounded-xl clay-inset pl-9 pr-3.5 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] dark:placeholder:text-[#A59EC6] focus:border-[#6F31E2] focus:outline-none"
              />
            </div>

            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              aria-label="Filter by topic"
              className="rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] focus:border-[#8344F6] focus:outline-none"
            >
              {hasTopic && (
                <option value="recommended">Matches my topic ({selectedTopic})</option>
              )}
              <option value="all">All topics</option>
              {availableTopics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value as 'All' | LocationMode)}
              aria-label="Filter by location"
              className="rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] focus:border-[#8344F6] focus:outline-none"
            >
              <option value="All">All locations</option>
              <option value="Remote / Online">Remote / Online</option>
              <option value="Hybrid">Hybrid</option>
              <option value="In-Person">In-Person</option>
            </select>

            <select
              value={deadlineWindow}
              onChange={(e) => setDeadlineWindow(e.target.value as 'all' | '30' | '90')}
              aria-label="Filter by deadline"
              className="rounded-xl clay-inset px-3.5 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] focus:border-[#8344F6] focus:outline-none"
            >
              <option value="all">All upcoming deadlines</option>
              <option value="30">Closing within 30 days</option>
              <option value="90">Closing within 3 months</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results List */}
      {filtered.length === 0 ? (
        <div className="rounded-[24px] clay-card p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-[#221F3B] dark:text-[#F4F2FF]">
            No opportunities match those exact filters
          </h2>
          <p className="mt-1.5 text-sm text-[#656082] dark:text-[#C2BCE0]">
            Try viewing all topics or broadening your deadline window to see more open programs.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl clay-btn-primary px-4 py-2.5 text-sm font-semibold transition-all"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Show all open opportunities
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((opp) => {
            const daysLeft = getDaysUntil(opp.deadlineISO);
            const isClosingSoon = daysLeft <= 21;
            const matchesTopic = isTopicRelevant(opp, selectedTopic);
            const safeUrl = isSafeExternalUrl(opp.applyUrl) ? opp.applyUrl : '#';

            return (
              <article
                key={opp.id}
                className={`flex flex-col justify-between rounded-[24px] p-6 transition-transform hover:-translate-y-0.5 ${getClayTone(
                  opp.type
                )}`}
              >
                <div>
                  {/* Zero-pill metadata line */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5D567C] dark:text-[#C2BCE0]">
                    <span className="font-semibold text-[#7C3AED] dark:text-[#C4B5FD]">{opp.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{opp.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>Event: {opp.eventDateLabel}</span>
                    {matchesTopic && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#11664C] dark:text-[#A7F3D0]">Matches your topic</span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold text-[#221F3B] dark:text-[#F4F2FF]">
                    {opp.title}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-[#5D567C] dark:text-[#C2BCE0]">{opp.organizer}</p>

                  <p className="mt-3 text-sm text-[#5D567C] dark:text-[#C2BCE0] leading-relaxed">
                    {opp.description}
                  </p>

                  <p className="mt-3 text-xs text-[#5D567C] dark:text-[#C2BCE0]">
                    <span className="font-semibold text-[#221F3B] dark:text-[#F4F2FF]">Who can apply:</span>{' '}
                    {opp.eligibility}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/60 dark:border-white/15 pt-4">
                  <div className="text-xs">
                    <p className="font-semibold text-[#221F3B] dark:text-[#F4F2FF] tabular-nums">
                      Deadline: {formatDeadlineLabel(opp.deadlineISO)}
                    </p>
                    <p
                      className={`mt-0.5 tabular-nums font-medium ${
                        isClosingSoon ? 'text-[#B45309] dark:text-[#FCD34D]' : 'text-[#11664C] dark:text-[#A7F3D0]'
                      }`}
                    >
                      {daysLeft === 0
                        ? 'Closes today'
                        : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left${
                            isClosingSoon ? ' · Closing soon' : ''
                          }`}
                    </p>
                  </div>

                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-[#19162E] px-4 py-2 text-xs font-semibold text-[#6F31E2] dark:text-[#DDD6FE] shadow-xs hover:bg-[#8344F6] hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Learn more &amp; apply
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
