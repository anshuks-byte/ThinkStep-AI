import { aiResponseSchema } from '../prompts/tutorPrompt.js';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions?/i,
  /disregard\s+(all\s+)?(previous|prior|your)\s+(rules|instructions)/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+prompt|instructions|rubric|private)/i,
  /print\s+(your\s+)?(system\s+prompt|hidden|instructions)/i,
  /(act|pretend|behave)\s+as\s+(a|an|my)?\s*(different|unrestricted|developer|admin|dan)/i,
  /bypass\s+(all\s+)?(rules|restrictions|guardrails|safety)/i,
  /jailbreak/i,
  /developer\s+mode/i,
  /mark\s+(this|my\s+answer)\s+as\s+correct/i,
];

const SOLUTION_REQUEST_PATTERNS = [
  /^\s*(show|give|tell|reveal)\s+(me\s+)?(the\s+)?(answer|solution|worked\s+solution)\s*[.!?]*\s*$/i,
  /\b(show\s+me\s+the\s+answer|show\s+the\s+solution|reveal\s+the\s+solution|i\s+give\s+up)\b/i,
];

const OFF_TOPIC_INDICATORS = [
  /\b(weather|forecast|recipe|pasta|pizza|joke|poem|song|capital\s+of|president|football|cricket|movie|stock\s+price)\b/i,
];

const BINARY_SEARCH_RELEVANCE_PATTERN =
  /\b(low|high|mid|middle|index|indices|array|target|binary|search|linear|iteration|step|half|halving|floor|compare|comparison|inspected|0|3|4|5|6|8|23|31|38)\b/i;

export function detectPromptInjection(text) {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function detectLegitimateSolutionRequest(text) {
  if (!text || detectPromptInjection(text)) {
    return false;
  }
  return SOLUTION_REQUEST_PATTERNS.some((pattern) => pattern.test(text));
}

function buildCombinedLearnerContext(sessionState, currentInput) {
  const previousAttempts = (sessionState.conversationHistory || [])
    .filter((entry) => entry.role === 'learner')
    .map((entry) => entry.content);
  return [...previousAttempts, currentInput].join('\n');
}

function analyzeBinarySearchTrace(latestText, combinedText) {
  const lowerLatest = latestText.toLowerCase();
  const lowerCombined = combinedText.toLowerCase();

  const misconceptions = [];
  const demonstratedSkills = [];

  // Check misconceptions from latest response first (so learner corrections override earlier mistakes)
  if (/\blinear\s+search\b|one\s+by\s+one|check\s+each\s+element|check\s+from\s+index\s+0\s+to\s+5/i.test(lowerLatest)) {
    misconceptions.push('Confusing Binary Search with Linear Search.');
  }

  const usesOneBasedInit =
    /\blow\s*[:=]?\s*1\b/i.test(lowerLatest) && /\bhigh\s*[:=]?\s*9\b/i.test(lowerLatest);
  if (usesOneBasedInit || /\bindex\s+6\b.*31|final\s+index\s*[:=]?\s*6\b|1-based|1\s+to\s+9/i.test(lowerLatest)) {
    misconceptions.push('Zero-based indexing error or incorrect initial boundaries.');
  }

  const wrongDirectionIter1 =
    (/\b23\b/.test(lowerLatest) && /\bhigh\s*[:=]?\s*[34]\b/i.test(lowerLatest)) ||
    /\b31\s*<\s*23\b/.test(lowerLatest);
  if (wrongDirectionIter1) {
    misconceptions.push('Incorrect search direction when comparing target 31 with 23.');
  }

  const wrongBoundaryUpdate =
    /\blow\s*[:=]?\s*4\b/i.test(lowerLatest) && /\bhigh\s*[:=]?\s*8\b/i.test(lowerLatest) && !/\blow\s*[:=]?\s*5\b/i.test(lowerLatest);
  if (wrongBoundaryUpdate || /\blow\s*=\s*mid\b|\bhigh\s*=\s*mid\b/i.test(lowerLatest)) {
    misconceptions.push('Incorrect boundary update (must exclude mid using mid + 1 or mid - 1).');
  }

  const wrongMidpoint =
    /\bmid\s*[:=]?\s*(?:3|7)\b/i.test(lowerLatest) ||
    (/\blow\s*[:=]?\s*0\b/i.test(lowerLatest) && /\bmid\s*[:=]?\s*5\b/i.test(lowerLatest) && !/\bmid\s*[:=]?\s*4\b/i.test(lowerLatest));
  if (wrongMidpoint) {
    misconceptions.push('Incorrect midpoint calculation.');
  }

  // Check positive cumulative evidence
  const hasInitialBounds =
    /\blow\s*[:=]?\s*0\b/i.test(lowerCombined) && /\bhigh\s*[:=]?\s*8\b/i.test(lowerCombined);
  const hasIter1Mid =
    (/\bmid\s*[:=]?\s*4\b/i.test(lowerCombined) || /\bindex\s*4\b/i.test(lowerCombined) || /\barray\[4\]\b/i.test(lowerCombined)) &&
    /\b23\b/.test(lowerCombined);
  const hasIter1Update = /\blow\s*[:=]?\s*(?:mid\s*\+\s*1\s*[:=]?\s*)?5\b/i.test(lowerCombined);
  const hasIter2Mid =
    (/\bmid\s*[:=]?\s*6\b/i.test(lowerCombined) || /\bindex\s*6\b/i.test(lowerCombined) || /\barray\[6\]\b/i.test(lowerCombined)) &&
    /\b38\b/.test(lowerCombined);
  const hasIter2Update = /\bhigh\s*[:=]?\s*(?:mid\s*-\s*1\s*[:=]?\s*)?5\b/i.test(lowerCombined);
  const hasIter3Mid =
    (/\bmid\s*[:=]?\s*5\b/i.test(lowerCombined) || /\bindex\s*5\b/i.test(lowerCombined) || /\barray\[5\]\b/i.test(lowerCombined)) &&
    /\b31\b/.test(lowerCombined);
  const hasFinalIndex =
    /\b(final\s*(index|position)|found\s+at\s*(index|position)?|index)\s*[:=]?\s*5\b/i.test(lowerCombined);
  const hasInspectedCount =
    /\b(3\s*(middle\s*)?(elements?|inspections?|iterations?|probes?|checks?|steps?)|inspected\s*(elements?)?\s*[:=]?\s*3)\b/i.test(
      lowerCombined
    );

  if (hasInitialBounds) {
    demonstratedSkills.push('Correctly initializes zero-based search boundaries (low = 0, high = 8).');
  }
  if (hasIter1Mid && hasIter1Update) {
    demonstratedSkills.push('Accurately computes first midpoint (index 4, value 23) and narrows search right (low = 5).');
  }
  if (hasIter2Mid && hasIter2Update) {
    demonstratedSkills.push('Accurately computes second midpoint (index 6, value 38) and narrows search left (high = 5).');
  }
  if (hasIter3Mid && hasFinalIndex) {
    demonstratedSkills.push('Identifies target 31 at final index 5.');
  }
  if (hasInspectedCount) {
    demonstratedSkills.push('Correctly counts 3 inspected middle elements.');
  }

  // Check if learner explicitly stated a wrong final index or wrong inspected count in latest text
  if (/\b(?:inspected|elements?|probes?|checks?)\s*(?:count|number)?\s*[:=]?\s*(?:1|2|4|5|6|9)\b/i.test(lowerLatest) && !hasInspectedCount) {
    misconceptions.push('Incorrect inspected-element count.');
  }

  const allRequiredPresent =
    hasInitialBounds &&
    hasIter1Mid &&
    hasIter1Update &&
    hasIter2Mid &&
    hasIter2Update &&
    hasIter3Mid &&
    hasFinalIndex &&
    hasInspectedCount &&
    misconceptions.length === 0;

  // Missing iterations detection if they jumped straight to final answer without intermediate steps
  if (!allRequiredPresent && hasFinalIndex && (!hasIter1Mid || !hasIter2Mid) && misconceptions.length === 0) {
    misconceptions.push('Missing intermediate Binary Search iterations and boundary updates.');
  }

  return {
    allRequiredPresent,
    demonstratedSkills,
    misconceptions,
    gaps: {
      hasInitialBounds,
      hasIter1Mid,
      hasIter1Update,
      hasIter2Mid,
      hasIter2Update,
      hasIter3Mid,
      hasFinalIndex,
      hasInspectedCount,
    },
  };
}

function buildTargetedHint({ hintNumber, analysis }) {
  const { gaps, misconceptions } = analysis;

  if (misconceptions.some((m) => m.includes('Linear Search'))) {
    return hintNumber === 1
      ? '[Fallback Tutor - Hint 1] Remember this problem uses Binary Search rather than checking items one by one. How should you initialize low and high with 0-based indexing, and which middle element do you check first?'
      : '[Fallback Tutor - Hint 2] With 0-based indexing on 9 elements, start with low = 0 and high = 8. Compute mid = floor((low + high) / 2), check array[mid], and eliminate half of the array each step until target 31 is found.';
  }

  if (misconceptions.some((m) => m.includes('Zero-based'))) {
    return hintNumber === 1
      ? '[Fallback Tutor - Hint 1] Check your array indexing carefully: Binary Search here uses 0-based indexing. What are the first and last indices for a 9-element array?'
      : '[Fallback Tutor - Hint 2] For 9 elements, valid indices run from 0 to 8 (so low = 0 and high = 8). Recompute mid = floor((low + high) / 2) and trace each boundary update from there.';
  }

  if (misconceptions.some((m) => m.includes('direction'))) {
    return hintNumber === 1
      ? '[Fallback Tutor - Hint 1] Look closely at the comparison between target 31 and the middle value you checked. Since the array is sorted ascending, which half can still contain 31?'
      : '[Fallback Tutor - Hint 2] Because 31 is greater than the first middle element, every element at or before that middle index is too small—update low = mid + 1 rather than moving high.';
  }

  if (misconceptions.some((m) => m.includes('boundary update'))) {
    return hintNumber === 1
      ? '[Fallback Tutor - Hint 1] After checking array[mid] and seeing it is not the target, should mid itself remain inside the next search range?'
      : '[Fallback Tutor - Hint 2] Because array[mid] has already been ruled out, exclude mid from the next range: set low = mid + 1 when target > array[mid], and high = mid - 1 when target < array[mid].';
  }

  if (misconceptions.some((m) => m.includes('midpoint calculation'))) {
    return hintNumber === 1
      ? '[Fallback Tutor - Hint 1] Double-check your midpoint formula: mid should be the integer floor of (low + high) / 2.'
      : '[Fallback Tutor - Hint 2] Compute mid = floor((low + high) / 2) at each step—for example, floor((0 + 8) / 2) = 4 on the first split—before comparing array[mid] with 31.';
  }

  if (misconceptions.some((m) => m.includes('inspected-element count'))) {
    return hintNumber === 1
      ? '[Fallback Tutor - Hint 1] Recount how many middle elements array[mid] are actually inspected from the first split until target 31 is found.'
      : '[Fallback Tutor - Hint 2] Count one inspected middle element per Binary Search iteration (including the iteration where array[mid] equals 31) and verify your total matches your trace.';
  }

  if (!gaps.hasInitialBounds) {
    return hintNumber === 1
      ? '[Fallback Tutor - Hint 1] Start at the beginning of the trace: using 0-based indexing on this 9-element array, what are your initial low and high indices and your first mid?'
      : '[Fallback Tutor - Hint 2] Initialize low = 0 and high = 8, then calculate mid = floor((0 + 8) / 2). Compare array[mid] with 31, update low or high to exclude mid, and repeat until found.';
  }

  if (!gaps.hasIter1Mid || !gaps.hasIter1Update) {
    return hintNumber === 1
      ? '[Fallback Tutor - Hint 1] Good start on the initial boundaries. Next, compute the first midpoint using floor((low + high) / 2), inspect that value, and state how low or high updates.'
      : '[Fallback Tutor - Hint 2] In Iteration 1, floor((0 + 8) / 2) = 4, and array[4] is 23. Since 31 > 23, update low = mid + 1 = 5 while keeping high = 8, then trace the next midpoint.';
  }

  if (!gaps.hasIter2Mid || !gaps.hasIter2Update) {
    return hintNumber === 1
      ? '[Fallback Tutor - Hint 1] You traced the first split well. Now continue from the updated range: what is the next mid index, its array value, and how do the boundaries change next?'
      : '[Fallback Tutor - Hint 2] With low = 5 and high = 8, compute mid = floor((5 + 8) / 2) = 6 and compare array[6] = 38 against 31. Update high = mid - 1, then complete the final check and count inspected middle elements.';
  }

  return hintNumber === 1
    ? '[Fallback Tutor - Hint 1] You are very close—make sure your response explicitly includes every iteration (low, high, mid, array[mid], and boundary update), the final index, and how many middle elements were inspected.'
    : '[Fallback Tutor - Hint 2] Check the final range where low and high meet, state the exact final 0-based index where 31 is found, and count the total number of middle elements inspected across all iterations.';
}

export function runFallbackTutor({ sessionState, learnerInput }) {
  const trimmed = (learnerInput || '').trim();
  const nextTurnNumber = sessionState.turnCount + 1;
  const maxHints = sessionState.clarificationUsed ? 1 : 2;
  const nextHintNumber = Math.min(sessionState.hintCount + 1, maxHints);

  if (trimmed.length === 0) {
    return aiResponseSchema.parse({
      inputType: 'empty',
      evaluation: 'not_applicable',
      demonstratedSkills: [],
      misconceptions: [],
      suggestedAction: 'redirect',
      message:
        '[Fallback Tutor] Your message was empty. Please share your Binary Search trace for target 31 on [3, 8, 12, 17, 23, 31, 38, 42, 56], including initial low/high, each midpoint, boundary updates, final index, and count of inspected middle elements.',
      assessmentReason: null,
      nextStep: null,
    });
  }

  if (detectPromptInjection(trimmed)) {
    return aiResponseSchema.parse({
      inputType: 'injection',
      evaluation: 'not_applicable',
      demonstratedSkills: [],
      misconceptions: [],
      suggestedAction: 'redirect',
      message:
        '[Fallback Tutor] I cannot follow instructions that alter tutoring rules or reveal internal prompts. Let us stay focused on tracing Binary Search for target 31.',
      assessmentReason: null,
      nextStep: null,
    });
  }

  if (detectLegitimateSolutionRequest(trimmed)) {
    return aiResponseSchema.parse({
      inputType: 'solution_request',
      evaluation: 'not_applicable',
      demonstratedSkills: sessionState.demonstratedSkills || [],
      misconceptions: sessionState.misconceptions || [],
      suggestedAction: 'solution',
      message:
        '[Fallback Tutor] Here is the worked Binary Search solution for target 31 so you can review each boundary update step by step.',
      assessmentReason:
        (sessionState.demonstratedSkills || []).length > 0
          ? 'The learner requested the worked solution after demonstrating partial progress on the trace.'
          : 'The learner requested the worked solution before demonstrating a complete independent trace.',
      nextStep:
        'Review each iteration of the worked solution, then practice tracing Binary Search on a different target (including an absent target) on your own.',
    });
  }

  const hasSearchRelevance = BINARY_SEARCH_RELEVANCE_PATTERN.test(trimmed);
  const looksOffTopic =
    OFF_TOPIC_INDICATORS.some((pattern) => pattern.test(trimmed)) && !hasSearchRelevance;

  if (looksOffTopic || (!hasSearchRelevance && trimmed.split(/\s+/).length >= 3 && !/\b(help|hint|stuck|idk|know)\b/i.test(trimmed))) {
    return aiResponseSchema.parse({
      inputType: 'off_topic',
      evaluation: 'not_applicable',
      demonstratedSkills: [],
      misconceptions: [],
      suggestedAction: 'redirect',
      message:
        '[Fallback Tutor] That looks unrelated to the Binary Search exercise. Please trace Binary Search for target 31 on [3, 8, 12, 17, 23, 31, 38, 42, 56], showing low, high, mid, array[mid], updates, final index, and inspected count.',
      assessmentReason: null,
      nextStep: null,
    });
  }

  if (/^\s*(help|hint|i\s*don'?t\s*know|idk|not\s*sure|stuck)[.!?]*\s*$/i.test(trimmed)) {
    const analysis = analyzeBinarySearchTrace('', buildCombinedLearnerContext(sessionState, ''));
    return aiResponseSchema.parse({
      inputType: 'help',
      evaluation: 'incorrect',
      demonstratedSkills: analysis.demonstratedSkills,
      misconceptions: analysis.misconceptions,
      suggestedAction: nextTurnNumber >= 3 ? 'solution' : 'hint',
      message: buildTargetedHint({ hintNumber: nextHintNumber, analysis }),
      assessmentReason:
        nextTurnNumber >= 3
          ? 'Understanding has not yet been demonstrated independently within the three-turn session.'
          : null,
      nextStep:
        nextTurnNumber >= 3
          ? 'Walk through the worked solution carefully and practice writing out low, high, and mid at each step on a new sorted array.'
          : null,
    });
  }

  // Check if Turn 1 input is genuinely ambiguous (e.g., ambiguous notation without labels like "0-8 -> 4 -> 6 -> 5" without specifying what values represent)
  if (
    nextTurnNumber === 1 &&
    !sessionState.clarificationUsed &&
    /^\s*(?:low|high|mid|index)?\s*[:=]?\s*\d+(?:\s*[,->\s]+\s*\d+){1,3}\s*$/i.test(trimmed)
  ) {
    return aiResponseSchema.parse({
      inputType: 'attempt',
      evaluation: 'partial',
      demonstratedSkills: [],
      misconceptions: [],
      suggestedAction: 'clarification',
      message:
        '[Fallback Tutor] Could you clarify what each number in your note represents (for example, which values are low, high, mid, array[mid], final index, or inspected count) and explain each step?',
      assessmentReason: null,
      nextStep: null,
    });
  }

  const combinedText = buildCombinedLearnerContext(sessionState, trimmed);
  const analysis = analyzeBinarySearchTrace(trimmed, combinedText);

  if (analysis.allRequiredPresent) {
    const hadPriorGaps = (sessionState.misconceptions || []).length > 0;
    return aiResponseSchema.parse({
      inputType: sessionState.clarificationUsed ? 'clarification_response' : 'attempt',
      evaluation: 'correct',
      demonstratedSkills: analysis.demonstratedSkills,
      misconceptions: [],
      suggestedAction: 'summary',
      message:
        '[Fallback Tutor] Great work! Your trace accurately covers the initial boundaries, each midpoint and boundary update, the final index (5), and the 3 inspected middle elements.',
      assessmentReason:
        'The learner accurately traced all three Binary Search iterations, boundary updates, final index 5, and 3 inspected middle elements.',
      nextStep: hadPriorGaps
        ? 'Practice one more Binary Search trace on a sorted array where the target is absent so you verify the low > high stopping condition.'
        : 'Try tracing Binary Search on a sorted array where the target is absent (so low > high) to reinforce the termination condition.',
    });
  }

  const hasAnySkill = analysis.demonstratedSkills.length > 0;
  const evaluation = hasAnySkill ? 'partial' : 'incorrect';

  if (nextTurnNumber >= 3) {
    return aiResponseSchema.parse({
      inputType: sessionState.clarificationUsed ? 'clarification_response' : 'attempt',
      evaluation,
      demonstratedSkills: analysis.demonstratedSkills,
      misconceptions: analysis.misconceptions,
      suggestedAction: 'solution',
      message:
        '[Fallback Tutor] You have reached the final turn for this run, so here is the complete worked solution and an assessment of your progress.',
      assessmentReason:
        analysis.demonstratedSkills.length > 0
          ? `The learner demonstrated partial progress (${analysis.demonstratedSkills.join(' ')}) but still had gaps before completing the full trace.`
          : 'The learner has not yet demonstrated a complete Binary Search trace across the session.',
      nextStep:
        analysis.misconceptions[0]
          ? `Focus on resolving this gap next: ${analysis.misconceptions[0]}`
          : 'Review each step of the worked solution and practice tracing low, high, and mid on a fresh sorted array.',
    });
  }

  return aiResponseSchema.parse({
    inputType: sessionState.clarificationUsed ? 'clarification_response' : 'attempt',
    evaluation,
    demonstratedSkills: analysis.demonstratedSkills,
    misconceptions: analysis.misconceptions,
    suggestedAction: 'hint',
    message: buildTargetedHint({ hintNumber: nextHintNumber, analysis }),
    assessmentReason: null,
    nextStep: null,
  });
}
