import type { BurialFormData, GraveDesign, PlotPosition } from './types';

// Plot identity is separate from layout so new cemetery zones can be added later.
export const PLOTS: PlotPosition[] = [
  { id: 'old-yard-01', zone: 'old-yard', row: 1, column: 1 },
  { id: 'old-yard-02', zone: 'old-yard', row: 1, column: 2 },
  { id: 'old-yard-03', zone: 'old-yard', row: 1, column: 3 },
  { id: 'old-yard-04', zone: 'old-yard', row: 2, column: 1 },
  { id: 'old-yard-05', zone: 'old-yard', row: 2, column: 2 },
  { id: 'old-yard-06', zone: 'old-yard', row: 2, column: 3 },
  { id: 'old-yard-07', zone: 'old-yard', row: 3, column: 1 },
  { id: 'old-yard-08', zone: 'old-yard', row: 3, column: 2 },
  { id: 'old-yard-09', zone: 'old-yard', row: 3, column: 3 },
  { id: 'old-yard-10', zone: 'old-yard', row: 4, column: 1 },
  { id: 'old-yard-11', zone: 'old-yard', row: 4, column: 2 },
  { id: 'old-yard-12', zone: 'old-yard', row: 4, column: 3 },
];

export const CAUSES = [
  'Scope creep',
  'No users',
  'Lost interest',
  'Too expensive',
  'Bad idea',
  'Better competitor',
  'AI replaced it',
  'Never shipped',
  'Built the wrong thing',
  'Founder got distracted',
  'Other',
] as const;

export const DESIGNS: Array<{ id: GraveDesign; label: string }> = [
  { id: 'rounded', label: 'Classic' },
  { id: 'peaked', label: 'Gabled' },
  { id: 'slab', label: 'Monolith' },
  { id: 'cross', label: 'Ornate' },
  { id: 'tablet', label: 'Ancient' },
  { id: 'obelisk', label: 'Dramatic' },
];

export const PLOT_IDS = PLOTS.map((plot) => plot.id);

export const GITHUB_REPOSITORY_PATTERN =
  /^https:\/\/github\.com\/[a-z0-9](?:[a-z0-9-]{0,38})\/[a-z0-9._-]+\/?$/i;

// If this project dies, cause of death: scope creep.
export function validateBurialForm(form: BurialFormData): string | null {
  const projectName = form.projectName.trim();
  const born = form.born.trim();
  const story = form.story.trim();
  const customCause = form.customCause.trim();

  if (!projectName || projectName.length > 80) return 'Project name is required and must be 80 characters or fewer.';
  if (!GITHUB_REPOSITORY_PATTERN.test(form.repoUrl.trim())) return 'Enter a valid GitHub repository URL.';
  if (!born || born.length > 140) return 'The project origin is required and must be 140 characters or fewer.';
  if (!story || story.length > 500) return 'Life story is required and must be 500 characters or fewer.';
  if (!(CAUSES as readonly string[]).includes(form.cause)) return 'Choose a valid cause of death.';
  if (form.cause === 'Other' && (!customCause || customCause.length > 60)) {
    return 'Custom cause is required and must be 60 characters or fewer.';
  }
  if (!DESIGNS.some((design) => design.id === form.design)) return 'Choose a valid gravestone design.';

  return null;
}
