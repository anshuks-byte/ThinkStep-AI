import {
  AlertTriangle,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  Compass,
  HelpCircle,
  Lightbulb,
  User,
} from 'lucide-react';

function getMentorMeta(message) {
  switch (message.kind) {
    case 'hint':
      return {
        label: message.hintNumber ? `Hint ${message.hintNumber}` : 'Hint',
        Icon: Lightbulb,
        containerClass:
          'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30',
        badgeClass:
          'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800',
        iconWrapClass:
          'bg-amber-100 dark:bg-amber-900/50 text-[#F59E0B]',
      };
    case 'clarification':
      return {
        label: 'Neutral Clarification',
        Icon: HelpCircle,
        containerClass:
          'border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/60 dark:bg-indigo-950/30',
        badgeClass:
          'bg-indigo-100 dark:bg-indigo-900/60 text-[#4F46E5] dark:text-indigo-200 border-indigo-200 dark:border-indigo-800',
        iconWrapClass:
          'bg-indigo-100 dark:bg-indigo-900/50 text-[#4F46E5] dark:text-[#818CF8]',
      };
    case 'redirect':
      return {
        label: 'Focus Redirect',
        Icon: Compass,
        containerClass:
          'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70',
        badgeClass:
          'bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600',
        iconWrapClass:
          'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
      };
    case 'summary':
      return {
        label: 'Final Assessment',
        Icon: CheckCircle2,
        containerClass:
          'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30',
        badgeClass:
          'bg-emerald-100 dark:bg-emerald-900/60 text-[#16A34A] dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        iconWrapClass:
          'bg-emerald-100 dark:bg-emerald-900/50 text-[#16A34A] dark:text-emerald-400',
      };
    case 'solution':
      return {
        label: 'Worked Solution Authorized',
        Icon: BookOpenCheck,
        containerClass:
          'border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/30',
        badgeClass:
          'bg-indigo-100 dark:bg-indigo-900/60 text-[#4F46E5] dark:text-indigo-200 border-indigo-200 dark:border-indigo-800',
        iconWrapClass:
          'bg-indigo-100 dark:bg-indigo-900/50 text-[#4F46E5] dark:text-[#818CF8]',
      };
    default:
      return {
        label: 'AI Mentor',
        Icon: Bot,
        containerClass:
          'border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/60',
        badgeClass:
          'bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700',
        iconWrapClass:
          'bg-indigo-50 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#818CF8]',
      };
  }
}

export function MessageBubble({ message }) {
  if (message.role === 'learner') {
    const isSolutionRequest = message.kind === 'solution_request';
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] sm:max-w-[82%] rounded-xl border border-indigo-200 dark:border-indigo-800 bg-[#4F46E5] px-4 py-3 text-white shadow-xs">
          <div className="mb-1 flex items-center justify-between gap-3 text-[11px] text-indigo-100">
            <span className="inline-flex items-center gap-1 font-medium">
              <User className="h-3 w-3" aria-hidden="true" />
              {isSolutionRequest ? 'You (Action)' : 'You'}
            </span>
            <span className="font-mono">Turn {message.turnNumber}</span>
          </div>
          <p
            className={`whitespace-pre-wrap text-sm leading-relaxed ${
              message.isEmpty || isSolutionRequest ? 'italic text-indigo-100' : 'text-white'
            }`}
          >
            {message.content}
          </p>
        </div>
      </div>
    );
  }

  const meta = getMentorMeta(message);
  const Icon = meta.Icon;
  const isFallback = message.providerMode === 'fallback';

  return (
    <div className="flex justify-start">
      <div
        className={`w-full max-w-[94%] sm:max-w-[90%] rounded-xl border px-4 py-3 shadow-xs ${meta.containerClass}`}
      >
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex h-6 w-6 items-center justify-center rounded-md ${meta.iconWrapClass}`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
            {message.turnNumber > 0 && (
              <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                Turn {message.turnNumber}
              </span>
            )}
          </div>

          {isFallback && (
            <span
              title="Generated by the backend rule-based fallback tutor because Gemini was unavailable or unconfigured."
              className="inline-flex items-center gap-1 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-100/80 dark:bg-amber-950/60 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
              Rule-based Fallback
            </span>
          )}
        </div>

        <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#0F172A] dark:text-slate-100">
          {message.content}
        </p>
      </div>
    </div>
  );
}
