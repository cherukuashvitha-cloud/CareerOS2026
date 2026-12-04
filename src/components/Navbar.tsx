import { BarChart3, Bot, Home, Map, Sparkles } from 'lucide-react';
import { ASSETS } from '../data/careerData';
import type { AppSection } from '../types';

interface NavbarProps {
  activeSection: AppSection;
  selectedTopic: string;
  onSelectSection: (section: AppSection) => void;
  onQuickTopicClick: () => void;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'route', label: 'Route Map', icon: Map },
  { id: 'score', label: 'Score', icon: BarChart3 },
  { id: 'opportunities', label: 'Opportunities', icon: Sparkles },
  { id: 'bot', label: 'Bot', icon: Bot },
];

export function Navbar({
  activeSection,
  selectedTopic,
  onSelectSection,
  onQuickTopicClick,
}: NavbarProps) {
  return (
    <>
      <header className="sticky top-0 z-30 clay-nav backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: MindPath Logo + Wordmark */}
          <button
            type="button"
            onClick={() => onSelectSection('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 rounded-xl"
            aria-label="MindPath Home"
          >
            <img
              src={ASSETS.logo}
              alt="MindPath logo"
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-xl object-cover shadow-sm border border-white/80 shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#221F3B] dark:text-[#F4F2FF]">
              MindPath
            </span>
          </button>

          {/* Zone 2: Desktop Navigation Links (Score placed right after Route Map; Bot replaces Mentor) */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'text-[#6F31E2] dark:text-[#C4B5FD] font-semibold'
                      : 'text-[#595375] dark:text-[#C2BCE0] hover:text-[#221F3B] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#8344F6] dark:bg-[#A78BFA]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Student's Interested Topic */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onQuickTopicClick}
              title={selectedTopic ? `My interest: ${selectedTopic}` : 'Choose your interested topic'}
              className="min-h-[40px] flex items-center gap-2 rounded-xl clay-lavender px-3.5 py-2 text-xs font-semibold text-[#6F31E2] dark:text-[#DDD6FE] hover:brightness-98 transition-all duration-150 whitespace-nowrap shrink-0"
            >
              <span className="max-w-[160px] sm:max-w-[210px] truncate">
                {selectedTopic.trim() || 'Choose interest'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#DCD2FB] dark:border-[#342D5C] bg-white/95 dark:bg-[#18152C]/95 backdrop-blur-md shadow-[0_-6px_20px_-6px_rgba(94,80,165,0.16)]"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium whitespace-nowrap transition-colors duration-150 ${
                  isActive
                    ? 'text-[#6F31E2] dark:text-[#C4B5FD] bg-[#EFEAFF]/70 dark:bg-[#29224D] font-semibold'
                    : 'text-[#595375] dark:text-[#C2BCE0] hover:text-[#221F3B] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
