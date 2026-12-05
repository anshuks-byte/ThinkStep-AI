import { AlertCircle, RefreshCw, RotateCcw, X } from 'lucide-react';

export function ErrorState({
  error,
  onRetryLoad,
  onStartNewRun,
  onDismiss,
  compact = false,
}) {
  if (!error) {
    return null;
  }

  return (
    <div
      role="alert"
      className={`rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/90 dark:bg-red-950/30 text-[#0F172A] dark:text-slate-100 ${
        compact ? 'p-3.5' : 'p-6 max-w-md w-full shadow-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626] dark:text-red-400"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-[#DC2626] dark:text-red-300">
            {error.title || 'Something went wrong'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {error.message}
          </p>

          {(error.canRetryLoad || error.canStartNewRun) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {error.canRetryLoad && onRetryLoad && (
                <button
                  type="button"
                  onClick={onRetryLoad}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Connection
                </button>
              )}
              {error.canStartNewRun && onStartNewRun && (
                <button
                  type="button"
                  onClick={onStartNewRun}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Start New Run
                </button>
              )}
            </div>
          )}
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss error"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-red-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-red-900/40 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
