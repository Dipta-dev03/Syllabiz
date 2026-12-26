import { MessageSquare, Moon, Sun } from 'lucide-react';
import type { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  hasPdf: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  isTutorOpen: boolean;
  onToggleTutor: () => void;
  unreadHint?: boolean;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; shortLabel: string }> = [
  { id: 'syllabus', label: 'Syllabus', shortLabel: 'Syllabus' },
  { id: 'summarize', label: 'Summarize Topics', shortLabel: 'Topics' },
  { id: 'quiz', label: 'Quiz', shortLabel: 'Quiz' },
];

export function Header({
  activeTab,
  onSelectTab,
  hasPdf,
  isDark,
  onToggleTheme,
  isTutorOpen,
  onToggleTutor,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('syllabus')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-md"
        >
          Syllabiz
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Workspace navigation" className="flex items-center gap-4 sm:gap-7 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const disabled = item.id !== 'syllabus' && !hasPdf;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-16 inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isActive
                    ? 'text-sky-700 dark:text-sky-400'
                    : disabled
                      ? 'text-slate-400 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-400'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.shortLabel}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-sky-600 dark:bg-sky-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme switch + primary AI Tutor action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleTutor}
            aria-expanded={isTutorOpen}
            className={`h-10 px-3.5 sm:px-4 inline-flex items-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              isTutorOpen
                ? 'bg-sky-700 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white'
            }`}
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>AI Tutor</span>
          </button>

          <span className="inline-block ml-1 pl-2 sm:pl-3 border-l border-slate-200 dark:border-slate-800 text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
            Developed by Dipta
          </span>
        </div>
      </div>
    </header>
  );
}
