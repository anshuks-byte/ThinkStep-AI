import { BookOpen, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export function ConceptCard({ learningObjective, learningNotes = [] }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <details
      className="concept-details group rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-[#0F172A] dark:text-slate-100 select-none hover:bg-slate-100/70 dark:hover:bg-slate-800/60 rounded-xl transition-colors">
        <span className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#4F46E5] dark:text-[#818CF8]" aria-hidden="true" />
          <span>Concept Card: Binary Search Notes</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </summary>

      <div className="border-t border-[#E2E8F0] dark:border-slate-800 px-4 py-3.5 space-y-3">
        {learningObjective && (
          <div className="rounded-lg border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/30 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4F46E5] dark:text-[#818CF8]">
              Learning Objective
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#0F172A] dark:text-slate-200">
              {learningObjective}
            </p>
          </div>
        )}

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
            Key Rules & Properties
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300 list-disc pl-4">
            {learningNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}
