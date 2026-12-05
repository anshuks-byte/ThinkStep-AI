import { ArrowUp, Eye, Loader2 } from 'lucide-react';
import { useId } from 'react';

export function AnswerComposer({
  value,
  onChange,
  onSubmit,
  onShowSolution,
  isSubmitting,
  isCompleted,
  turnCount,
}) {
  const textareaId = useId();
  const helpTextId = useId();
  const isDisabled = isSubmitting || isCompleted;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isDisabled) {
      return;
    }
    onSubmit(value);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (!isDisabled) {
        onSubmit(value);
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
    >
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor={textareaId}
            className="text-xs font-medium text-[#0F172A] dark:text-slate-200"
          >
            Your Binary Search Reasoning
          </label>
          <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
            {isCompleted ? 'Run completed' : `Turn ${turnCount + 1} of 3`}
          </span>
        </div>

        <textarea
          id={textareaId}
          rows={3}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isDisabled}
          aria-describedby={helpTextId}
          maxLength={4000}
          placeholder="Explain your reasoning in your own words..."
          className="w-full resize-y min-h-[84px] max-h-52 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-500 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <p id={helpTextId} className="text-[11px] text-[#64748B] dark:text-slate-400">
          Press <kbd className="rounded border border-[#E2E8F0] dark:border-slate-700 px-1 py-0.5 font-mono text-[10px]">Enter</kbd> to submit,{' '}
          <kbd className="rounded border border-[#E2E8F0] dark:border-slate-700 px-1 py-0.5 font-mono text-[10px]">Shift+Enter</kbd> for a new line.
        </p>

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onShowSolution}
            disabled={isDisabled}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-[#64748B] dark:text-slate-400" aria-hidden="true" />
            <span>Show Solution</span>
          </button>

          <button
            type="submit"
            disabled={isDisabled}
            aria-label="Submit reasoning"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Evaluating...</span>
              </>
            ) : (
              <>
                <span>Submit</span>
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
