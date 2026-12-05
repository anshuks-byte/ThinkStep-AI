import { ArrowRight, Award, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { SolutionVisualizer } from './SolutionVisualizer.jsx';

function getUnderstandingStyle(level) {
  switch (level) {
    case 'Demonstrated Understanding':
      return {
        badgeClass:
          'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[#16A34A] dark:text-emerald-300',
        borderClass: 'border-emerald-200 dark:border-emerald-900/70',
      };
    case 'Developing':
      return {
        badgeClass:
          'border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-[#4F46E5] dark:text-[#818CF8]',
        borderClass: 'border-indigo-200 dark:border-indigo-900/70',
      };
    default:
      return {
        badgeClass:
          'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300',
        borderClass: 'border-[#E2E8F0] dark:border-slate-800',
      };
  }
}

export function UnderstandingReport({
  session,
  arrayValues = [],
  onStartNewRun,
  isResetting,
}) {
  if (!session || session.status !== 'COMPLETED') {
    return null;
  }

  const level = session.understandingLevel || 'Getting Started';
  const styles = getUnderstandingStyle(level);
  const demonstratedSkills = Array.isArray(session.demonstratedSkills)
    ? session.demonstratedSkills
    : [];
  const misconceptions = Array.isArray(session.misconceptions)
    ? session.misconceptions
    : [];

  return (
    <div className="space-y-4">
      <section
        aria-labelledby="understanding-report-heading"
        className={`rounded-xl border bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-xs ${styles.borderClass}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-slate-400">
              <Award className="h-4 w-4 text-[#4F46E5] dark:text-[#818CF8]" aria-hidden="true" />
              <span id="understanding-report-heading">Understanding Report</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-sm font-semibold ${styles.badgeClass}`}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {level}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 px-2.5 py-1.5">
              <span className="text-[#64748B] dark:text-slate-400">Turns: </span>
              <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-100">
                {session.turnCount} / 3
              </span>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 px-2.5 py-1.5">
              <span className="text-[#64748B] dark:text-slate-400">Hints: </span>
              <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-100">
                {session.hintCount} / {session.maxHints}
              </span>
            </div>
          </div>
        </div>

        {session.assessmentReason && (
          <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
              Assessment Evidence
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#0F172A] dark:text-slate-200">
              {session.assessmentReason}
            </p>
          </div>
        )}

        {demonstratedSkills.length > 0 && (
          <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#16A34A] dark:text-emerald-400">
              Demonstrated Skills
            </p>
            <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
              {demonstratedSkills.map((skill, idx) => (
                <li key={idx}>{skill}</li>
              ))}
            </ul>
          </div>
        )}

        {misconceptions.length > 0 && (
          <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Observed Misconceptions
            </p>
            <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
              {misconceptions.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {session.nextStep && (
          <div className="rounded-lg border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/60 dark:bg-indigo-950/30 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4F46E5] dark:text-[#818CF8]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Recommended Next Step
            </div>
            <p className="mt-1 flex items-start gap-1.5 text-sm leading-relaxed text-[#0F172A] dark:text-slate-100">
              <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-[#4F46E5] dark:text-[#818CF8]" aria-hidden="true" />
              <span>{session.nextStep}</span>
            </p>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onStartNewRun}
            disabled={isResetting}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-medium text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${isResetting ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isResetting ? 'Starting New Run...' : 'Start New Run'}</span>
          </button>
        </div>
      </section>

      {session.solution && (
        <SolutionVisualizer solution={session.solution} arrayValues={arrayValues} />
      )}
    </div>
  );
}
