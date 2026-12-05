import { Layers, Moon, RotateCcw, Sun } from 'lucide-react';

export function Header({
  theme,
  onToggleTheme,
  showReset,
  isResetting,
  isSubmitting,
  onResetSession,
}) {
  return (
    <header className="border-b border-[#E2E8F0] dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white shadow-xs">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-[#0F172A] dark:text-slate-100">
                ThinkStep AI
              </h1>
              <span className="inline-flex items-center rounded-md border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 text-[11px] font-medium text-[#4F46E5] dark:text-[#818CF8]">
                Learning Studio
              </span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
              Think. Discover. Understand.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {showReset && (
            <button
              type="button"
              onClick={onResetSession}
              disabled={isResetting || isSubmitting}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <RotateCcw
                className={`h-3.5 w-3.5 ${isResetting ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isResetting ? 'Starting...' : 'Start New Run'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
