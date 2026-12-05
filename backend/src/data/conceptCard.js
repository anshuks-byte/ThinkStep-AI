const PUBLIC_CONCEPT_CARD = Object.freeze({
  id: 'binary-search-trace',
  title: 'Binary Search',
  learningObjective:
    'The learner should understand how Binary Search works on a sorted array, trace changes to search boundaries and identify the target\'s position.',
  learningNotes: Object.freeze([
    'Binary Search efficiently searches a sorted collection by repeatedly dividing the search range.',
    'The array is sorted in ascending order.',
    'Indexing starts from zero.',
    'All elements are distinct.',
    'Initialize low to the first index and high to the last index.',
    'Calculate mid = floor((low + high) / 2).',
    'If array[mid] equals the target, the element is found.',
    'If array[mid] is smaller than the target, update low = mid + 1.',
    'If array[mid] is greater than the target, update high = mid - 1.',
    'Repeat while low <= high.',
    'If low > high, the target is absent.',
    'Each iteration eliminates approximately half of the remaining search range.',
    'Time complexity: O(log n).',
    'Iterative auxiliary space: O(1).',
  ]),
  practiceProblem: Object.freeze({
    array: Object.freeze([3, 8, 12, 17, 23, 31, 38, 42, 56]),
    target: 31,
    requirements: Object.freeze([
      'Initial low and high.',
      'Mid index and corresponding array element in every iteration.',
      'How low or high changes after each comparison.',
      'Final index.',
      'Number of middle elements inspected.',
    ]),
  }),
});

const PRIVATE_REFERENCE_SOLUTION = Object.freeze({
  target: 31,
  finalIndex: 5,
  inspectedElements: 3,
  searchSuccessful: true,
  summaryText:
    'Iteration 1: low = 0, high = 8, mid = 4, array[mid] = 23 (31 > 23, so low = 5). Iteration 2: low = 5, high = 8, mid = 6, array[mid] = 38 (31 < 38, so high = 5). Iteration 3: low = 5, high = 5, mid = 5, array[mid] = 31 (target found). Final index: 5. Middle elements inspected: 3.',
  iterations: Object.freeze([
    Object.freeze({
      iteration: 1,
      low: 0,
      high: 8,
      mid: 4,
      midValue: 23,
      comparison: '31 > 23',
      decision: 'Update low = mid + 1 = 5',
      explanation:
        'Start with low = 0 and high = 8. mid = floor((0 + 8) / 2) = 4, and array[4] = 23. Since 31 > 23, discard the left half including index 4 and set low = 5.',
    }),
    Object.freeze({
      iteration: 2,
      low: 5,
      high: 8,
      mid: 6,
      midValue: 38,
      comparison: '31 < 38',
      decision: 'Update high = mid - 1 = 5',
      explanation:
        'With low = 5 and high = 8, mid = floor((5 + 8) / 2) = 6, and array[6] = 38. Since 31 < 38, discard the right half including index 6 and set high = 5.',
    }),
    Object.freeze({
      iteration: 3,
      low: 5,
      high: 5,
      mid: 5,
      midValue: 31,
      comparison: '31 === 31',
      decision: 'Target found at index 5',
      explanation:
        'With low = 5 and high = 5, mid = floor((5 + 5) / 2) = 5, and array[5] = 31. The target matches array[mid], so Binary Search terminates at index 5 after inspecting 3 middle elements.',
    }),
  ]),
});

export function getPublicConceptCard() {
  return {
    ...PUBLIC_CONCEPT_CARD,
    learningNotes: [...PUBLIC_CONCEPT_CARD.learningNotes],
    practiceProblem: {
      ...PUBLIC_CONCEPT_CARD.practiceProblem,
      array: [...PUBLIC_CONCEPT_CARD.practiceProblem.array],
      requirements: [...PUBLIC_CONCEPT_CARD.practiceProblem.requirements],
    },
  };
}

export function getWorkedSolution() {
  return {
    target: PRIVATE_REFERENCE_SOLUTION.target,
    finalIndex: PRIVATE_REFERENCE_SOLUTION.finalIndex,
    inspectedElements: PRIVATE_REFERENCE_SOLUTION.inspectedElements,
    searchSuccessful: PRIVATE_REFERENCE_SOLUTION.searchSuccessful,
    iterations: PRIVATE_REFERENCE_SOLUTION.iterations.map((step) => ({ ...step })),
  };
}

export function getPrivateReferenceSummaryText() {
  return PRIVATE_REFERENCE_SOLUTION.summaryText;
}
