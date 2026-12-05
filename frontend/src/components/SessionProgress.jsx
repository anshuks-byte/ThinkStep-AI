import { CheckCircle2, HelpCircle, Lightbulb, MessageSquare } from 'lucide-react';

const JOURNEY_STEPS = [
  { id: 'attempt', label: 'Attempt' },
  { id: 'refine', label: 'Refine' },
  { id: 'reflect', label: 'Reflect' },
];

export function SessionProgress({ session }) {
  const turnCount = session?.turnCount ?? 0;
  const hintCount = session?.hintCount ?? 0;
  const maxHints = session?.maxHints ?? 2;
  const clarificationUsed = Boolean(session?.clarificationUsed);
  const isCompleted = session?.status === 'COMPLETED';

  const activeStage = isCompleted
    ? 'reflect'
    : turnCount === 0
      ? 'attempt'
      : 'refine';

  return (
    <section
      aria-label="Session progress"
      className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs">
            <MessageSquare className="h-3.5 w-3.5 text-[#4F46E5] dark:text-[#818CF8]" aria-hidden="true" />
            <span className="text-[#64748B] dark:text-slate-400">Turns:</span>
            <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-100">
              {turnCount} / 3
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs">
            <Lightbulb className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
            <span className="text-[#64748B] dark:text-slate-400">Hints:</span>
            <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-100">
              {hintCount} / {maxHints}
            </span>
            {clarificationUsed && (
              <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                (max 1 after clarification)
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs">
            <HelpCircle className="h-3.5 w-3.5 text-[#64748B] dark:text-slate-400" aria-hidden="true" />
            <span className="text-[#64748B] dark:text-slate-400">Clarification:</span>
            <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-100">
              {clarificationUsed ? 1 : 0} / 1
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ol className="flex items-center gap-1.5 text-xs" aria-label="Learning journey">
            {JOURNEY_STEPS.map((step, index) => {
              const isCurrent = step.id === activeStage;
              const isDone =
                (step.id === 'attempt' && turnCount > 0) ||
                (step.id === 'refine' && isCompleted) ||
                (step.id === 'reflect' && isCompleted);

              return (
                <li key={step.id} className="flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium transition-colors ${
                      isCurrent
                        ? 'bg-[#4F46E5] text-white'
                        : isDone
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                          : 'text-[#64748B] dark:text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                  {index < JOURNEY_STEPS.length - 1 && (
                    <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                      →
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          {isCompleted && (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-xs font-medium text-[#16A34A] dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Completed
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
