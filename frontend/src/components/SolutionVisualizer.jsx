import { CheckCircle2, ChevronLeft, ChevronRight, Pause, RotateCcw } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { ArrayDisplay } from './ArrayDisplay.jsx';

export function SolutionVisualizer({ solution, arrayValues = [] }) {
  const iterations = solution?.iterations || [];
  const [stepIndex, setStepIndex] = useState(0);
  const [isReplaying, setIsReplaying] = useState(false);
  const tableCaptionId = useId();

  useEffect(() => {
    setStepIndex(0);
    setIsReplaying(false);
  }, [solution]);

  useEffect(() => {
    if (!isReplaying || iterations.length === 0) {
      return undefined;
    }
    if (stepIndex >= iterations.length - 1) {
      setIsReplaying(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setStepIndex((prev) => Math.min(iterations.length - 1, prev + 1));
    }, 1100);
    return () => clearTimeout(timer);
  }, [isReplaying, stepIndex, iterations.length]);

  if (!solution || iterations.length === 0) {
    return null;
  }

  const current = iterations[Math.min(stepIndex, iterations.length - 1)];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === iterations.length - 1;
  const isFoundStep = current.midValue === solution.target;

  const handlePrevious = () => {
    setIsReplaying(false);
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setIsReplaying(false);
    setStepIndex((prev) => Math.min(iterations.length - 1, prev + 1));
  };

  const handleReplayToggle = () => {
    if (isReplaying) {
      setIsReplaying(false);
      return;
    }
    setStepIndex(0);
    setIsReplaying(true);
  };

  return (
    <section
      aria-labelledby="visualizer-heading"
      className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3
            id="visualizer-heading"
            className="text-sm font-semibold text-[#0F172A] dark:text-slate-100"
          >
            Worked Solution Visualizer
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Step through each authorized Binary Search iteration.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={isFirst}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Previous
          </button>

          <span className="px-2 font-mono text-xs font-medium text-[#0F172A] dark:text-slate-200">
            Iteration {current.iteration} of {iterations.length}
          </span>

          <button
            type="button"
            onClick={handleNext}
            disabled={isLast}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleReplayToggle}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-[#4F46E5] dark:text-[#818CF8] hover:bg-indigo-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            {isReplaying ? (
              <>
                <Pause className="h-3 w-3" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Replay
              </>
            )}
          </button>
        </div>
      </div>

      {/* Legend with text labels so meaning never depends solely on color */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#64748B] dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-indigo-300 bg-indigo-100 dark:bg-indigo-950" aria-hidden="true" />
          Active range [low..high]
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#4F46E5]" aria-hidden="true" />
          Middle element (mid)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-slate-300 bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
          Discarded
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#16A34A]" aria-hidden="true" />
          Found target
        </span>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-3.5">
        <ArrayDisplay
          values={arrayValues}
          target={solution.target}
          mode="visualizer"
          iterationData={current}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 p-3 space-y-1.5">
          <div className="font-semibold text-[#0F172A] dark:text-slate-200">
            Pointers & Midpoint Formula
          </div>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            <span className="rounded bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 px-2 py-0.5">
              low = {current.low}
            </span>
            <span className="rounded bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 px-2 py-0.5">
              high = {current.high}
            </span>
            <span className="rounded bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-2 py-0.5 text-[#4F46E5] dark:text-[#818CF8] font-semibold">
              mid = {current.mid} (val {current.midValue})
            </span>
          </div>
          <p className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
            mid = floor(({current.low} + {current.high}) / 2) = {current.mid}
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/50 p-3 space-y-1.5">
          <div className="font-semibold text-[#0F172A] dark:text-slate-200">
            Comparison & Boundary Update
          </div>
          <p className="font-mono text-xs text-[#0F172A] dark:text-slate-100">
            {current.comparison} → <span className="font-semibold">{current.decision}</span>
          </p>
          <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-300">
            {current.explanation}
          </p>
        </div>
      </div>

      {(isLast || isFoundStep) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/80 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
            Target {solution.target} found at final index{' '}
            <span className="font-mono">{solution.finalIndex}</span>
          </span>
          <span className="font-mono font-medium">
            Middle elements inspected: {solution.inspectedElements}
          </span>
        </div>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-labelledby={tableCaptionId}
        className="overflow-x-auto rounded-lg border border-[#E2E8F0] dark:border-slate-800"
      >
        <table className="w-full min-w-[540px] border-collapse text-left text-xs">
          <caption
            id={tableCaptionId}
            className="bg-[#F8FAFC] dark:bg-slate-950/60 px-3 py-2 text-left text-xs font-semibold text-[#0F172A] dark:text-slate-200 border-b border-[#E2E8F0] dark:border-slate-800"
          >
            Worked Binary Search Trace Table (Final index: {solution.finalIndex}, Middle elements inspected: {solution.inspectedElements})
          </caption>
          <thead className="bg-[#F8FAFC] dark:bg-slate-950/40 text-[#64748B] dark:text-slate-400">
            <tr className="border-b border-[#E2E8F0] dark:border-slate-800">
              <th scope="col" className="px-3 py-2 font-medium">Iteration</th>
              <th scope="col" className="px-3 py-2 font-medium">low</th>
              <th scope="col" className="px-3 py-2 font-medium">high</th>
              <th scope="col" className="px-3 py-2 font-medium">mid</th>
              <th scope="col" className="px-3 py-2 font-medium">array[mid]</th>
              <th scope="col" className="px-3 py-2 font-medium">Comparison</th>
              <th scope="col" className="px-3 py-2 font-medium">Update / Decision</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {iterations.map((row, idx) => {
              const isSelected = idx === stepIndex;
              return (
                <tr
                  key={row.iteration}
                  className={
                    isSelected
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
                      : 'bg-white dark:bg-slate-900'
                  }
                >
                  <th
                    scope="row"
                    className="px-3 py-2 font-mono font-semibold text-[#0F172A] dark:text-slate-100"
                  >
                    {row.iteration}
                  </th>
                  <td className="px-3 py-2 font-mono">{row.low}</td>
                  <td className="px-3 py-2 font-mono">{row.high}</td>
                  <td className="px-3 py-2 font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8]">
                    {row.mid}
                  </td>
                  <td className="px-3 py-2 font-mono">{row.midValue}</td>
                  <td className="px-3 py-2 font-mono">{row.comparison}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{row.decision}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
