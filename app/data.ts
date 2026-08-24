import type { Grave, GraveDesign, PlotPosition } from './types';

export const STORAGE_KEY = 'project-graveyard:graves:v1';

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

// If this project dies, cause of death: scope creep.
export const SEED_GRAVES: Grave[] = [
  {
    id: 'seed-todo',
    plotId: 'old-yard-01',
    projectName: 'Todo.txt 2.0',
    repoUrl: 'https://github.com/fictional-dev/todo-txt-2',
    born: 'During a suspiciously productive Sunday afternoon',
    story: 'A revolutionary plain-text todo app with seventeen priority levels. The README was immaculate. The app never learned how to mark a task complete.',
    cause: 'Built the wrong thing',
    burialDate: '2025-02-14T12:00:00.000Z',
    design: 'rounded',
    epitaph: 'Died waiting for dark mode',
  },
  {
    id: 'seed-regex',
    plotId: 'old-yard-02',
    projectName: 'Regex Dating',
    repoUrl: 'https://github.com/fictional-dev/regex-dating',
    born: 'A bad joke in the office kitchen',
    story: 'Dating profiles matched exclusively through regular expressions. It attracted three users, all of whom escaped the character class.',
    cause: 'No users',
    burialDate: '2024-11-03T12:00:00.000Z',
    design: 'cross',
    epitaph: 'No matches found',
  },
  {
    id: 'seed-yaas',
    plotId: 'old-yard-04',
    projectName: 'YaaS',
    repoUrl: 'https://github.com/fictional-dev/yaas',
    born: 'A pitch deck with too many gradients',
    story: 'Yet-another-as-a-Service promised to disrupt disruption itself. Nobody could remember what it did by the second stand-up.',
    cause: 'Bad idea',
    burialDate: '2025-06-21T12:00:00.000Z',
    design: 'slab',
    epitaph: 'Yet another app, sadly',
  },
  {
    id: 'seed-ship-it',
    plotId: 'old-yard-07',
    projectName: 'Ship It Maybe',
    repoUrl: 'https://github.com/fictional-dev/ship-it-maybe',
    born: 'A hackathon with unlimited cold brew',
    story: 'A deployment tool that asked “Are you sure?” until everyone went home. It reached release candidate 0.0.0-rc.19 and went no further.',
    cause: 'Never shipped',
    burialDate: '2023-09-18T12:00:00.000Z',
    design: 'peaked',
    epitaph: 'Still on the launchpad',
  },
  {
    id: 'seed-tabs',
    plotId: 'old-yard-10',
    projectName: 'Tab Zero',
    repoUrl: 'https://github.com/fictional-dev/tab-zero',
    born: 'Tab number 184 in a browser window',
    story: 'An extension that closed every browser tab except the important ones. It considered all tabs important and consumed 1.4 GB of memory explaining why.',
    cause: 'Better competitor',
    burialDate: '2024-04-01T12:00:00.000Z',
    design: 'obelisk',
    epitaph: 'Gone, but still open',
  },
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
