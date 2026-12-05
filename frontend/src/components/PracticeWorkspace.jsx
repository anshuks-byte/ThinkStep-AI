import { CheckSquare, Target } from 'lucide-react';
import { ArrayDisplay } from './ArrayDisplay.jsx';
import { ConceptCard } from './ConceptCard.jsx';

export function PracticeWorkspace({ concept }) {
  const title = concept?.title || 'Binary Search';
  const arrayValues = concept?.practiceProblem?.array || [];
  const target = concept?.practiceProblem?.target;
  const requirements = concept?.practiceProblem?.requirements || [];

  return (
    <section
      aria-labelledby="practice-heading"
      className="flex flex-col gap-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="practice-heading"
            className="text-lg font-semibold tracking-tight text-[#0F172A] dark:text-slate-100"
          >
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
            Learn to find a target through logical reasoning.
          </p>
        </div>

        {target !== undefined && target !== null && (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1.5 text-xs font-medium text-[#4F46E5] dark:text-[#818CF8]">
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Find Target</span>
            <span className="font-mono font-bold">{target}</span>
          </div>
        )}
      </div>

      {/* Sticky on mobile/tablet so the array and target remain visible while interacting with the mentor */}
      <div className="sticky top-2 z-10 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/95 dark:bg-slate-950/95 backdrop-blur-xs p-3 sm:p-3.5 lg:static">
        <ArrayDisplay values={arrayValues} target={target} mode="neutral" compact />
      </div>

      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 p-3.5 sm:p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-slate-200">
          <CheckSquare className="h-4 w-4 text-[#4F46E5] dark:text-[#818CF8]" aria-hidden="true" />
          <h3>What Your Explanation Must Cover</h3>
        </div>
        <ol className="mt-2.5 space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-decimal pl-4">
          {requirements.map((item, index) => (
            <li key={index} className="leading-relaxed">
              {item}
            </li>
          ))}
        </ol>
      </div>

      <ConceptCard
        learningObjective={concept?.learningObjective}
        learningNotes={concept?.learningNotes}
      />
    </section>
  );
}
