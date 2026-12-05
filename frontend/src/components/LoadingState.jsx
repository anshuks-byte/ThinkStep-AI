import { Loader2, Server } from 'lucide-react';

export function LoadingState({ isSlowBoot = false, message = 'Initializing Learning Studio...' }) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm text-center">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-[#4F46E5]/10 text-[#4F46E5] dark:text-[#818CF8]">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        </div>
        <h1 className="text-base font-semibold text-[#0F172A] dark:text-slate-100">
          {message}
        </h1>
        <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
          Loading official Binary Search workspace and starting your tutoring session.
        </p>

        {isSlowBoot && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 p-3 text-left text-xs text-amber-900 dark:text-amber-200"
          >
            <Server className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
            <span>
              Still connecting to the backend. If hosted on Render, the server may be waking from a
              cold start (up to 30–50 seconds).
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
