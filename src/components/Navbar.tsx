import { Home, Map, Sparkles, MessageCircle } from 'lucide-react';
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
  { id: 'opportunities', label: 'Opportunities', icon: Sparkles },
  { id: 'mentor', label: 'Mentor', icon: MessageCircle },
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
          {/* Zone 1: User-provided website logo + wordmark on one line */}
          <button
            type="button"
            onClick={() => onSelectSection('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8344F6]"
            aria-label="CareerOS Home"
          >
            <img
              src="/assets/aistudio/image_e47dad61.png"
              alt="CareerOS logo"
              className="h-9 w-9 rounded-xl object-cover shadow-sm border border-white/80 bg-black shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#221F3B]">
              CareerOS
            </span>
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8344F6] ${
                    isActive
                      ? 'text-[#7C3AED] font-semibold'
                      : 'text-[#656082] hover:text-[#221F3B]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#8344F6]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Consistent Topic Indicator & Quick Switcher */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onQuickTopicClick}
              title={`Selected topic: ${selectedTopic}`}
              className="flex items-center gap-2 rounded-xl clay-lavender px-3.5 py-2 text-xs font-medium text-[#221F3B] hover:brightness-98 transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8344F6]"
            >
              <span className="text-[#5D567C] hidden sm:inline">Topic:</span>
              <span className="max-w-[140px] sm:max-w-[180px] truncate font-semibold text-[#6F31E2]">
                {selectedTopic}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#DCD2FB] bg-white/95 backdrop-blur-md shadow-[0_-6px_20px_-6px_rgba(94,80,165,0.16)]"
      >
        <div className="grid grid-cols-4 h-15">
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
                    ? 'text-[#7C3AED] bg-[#EFEAFF]/70 font-semibold'
                    : 'text-[#656082] hover:text-[#221F3B]'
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
