export function ArrayDisplay({
  values = [],
  target,
  mode = 'neutral',
  iterationData = null,
  compact = false,
}) {
  const isVisualizer = mode === 'visualizer' && iterationData !== null;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-[#64748B] dark:text-slate-400">
          Sorted Array ({values.length} elements)
        </span>
        {target !== undefined && target !== null && (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 px-2.5 py-1 text-xs font-medium text-[#0F172A] dark:text-slate-100">
            <span className="text-[#64748B] dark:text-slate-300">Target:</span>
            <span className="font-mono font-semibold text-[#4F46E5] dark:text-[#818CF8]">
              {target}
            </span>
          </div>
        )}
      </div>

      <div
        className="grid grid-cols-9 gap-1 sm:gap-1.5"
        role="list"
        aria-label="Practice array elements with zero-based indices"
      >
        {values.map((value, index) => {
          let cellStyle =
            'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100';
          let stateLabel = null;
          const pointerTags = [];

          if (isVisualizer) {
            const { low, high, mid, midValue } = iterationData;
            const isDiscarded = index < low || index > high;
            const isMid = index === mid;
            const isFound = isMid && midValue === target;

            if (index === low) pointerTags.push('LOW');
            if (index === mid) pointerTags.push('MID');
            if (index === high) pointerTags.push('HIGH');

            if (isFound) {
              cellStyle =
                'border-[#16A34A] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 ring-2 ring-[#16A34A] scale-[1.04] shadow-xs';
              stateLabel = 'FOUND';
            } else if (isMid) {
              cellStyle =
                'border-[#4F46E5] bg-[#4F46E5] text-white scale-[1.04] shadow-sm';
              stateLabel = 'MID';
            } else if (isDiscarded) {
              cellStyle =
                'border-dashed border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 opacity-60 scale-[0.97]';
              stateLabel = 'DISCARDED';
            } else {
              cellStyle =
                'border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-[#0F172A] dark:text-indigo-100';
              stateLabel = 'ACTIVE';
            }
          }

          return (
            <div key={index} role="listitem" className="flex flex-col items-center gap-1 min-w-0">
              {isVisualizer && (
                <div className="min-h-4 flex flex-wrap items-center justify-center gap-0.5 transition-all duration-300 motion-reduce:transition-none">
                  {pointerTags.map((tag) => (
                    <span
                      key={tag}
                      className={`rounded px-1 py-px text-[9px] font-mono font-semibold leading-tight transition-colors duration-300 motion-reduce:transition-none ${
                        tag === 'MID'
                          ? 'bg-[#4F46E5] text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div
                className={`flex w-full items-center justify-center rounded-lg border font-mono font-semibold transition-all duration-300 motion-reduce:transition-none ${
                  compact ? 'h-9 text-xs sm:h-10 sm:text-sm' : 'h-10 text-xs sm:h-11 sm:text-sm'
                } ${cellStyle}`}
              >
                {value}
              </div>

              <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                {index}
              </span>

              {isVisualizer && stateLabel && (
                <span className="sr-only">{stateLabel}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
