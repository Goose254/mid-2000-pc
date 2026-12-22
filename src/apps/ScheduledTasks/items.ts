import i18n from '@/i18n';
import New16 from '@/assets/icons/mstask-new-16.png';
import New32 from '@/assets/icons/mstask-new-32.png';
import New48 from '@/assets/icons/mstask-new-48.png';
import { taskIcon } from './programs';
import { describeTrigger } from './schedule';
import { nextTime, RunningTask, ScheduledTask } from './taskStore';

export const NEW_TASK = 'new';
export const COLUMNS = ['name', 'schedule', 'next', 'last', 'status', 'result', 'creator'] as const;
export type Column = (typeof COLUMNS)[number];
export const VIEWS = ['thumbnails', 'tiles', 'icons', 'list', 'details'] as const;
export type View = (typeof VIEWS)[number];

/** Une ligne de la fenêtre : une tâche, ou « Création d'une tâche planifiée ». */
export interface TaskItem {
  key: string;
  label: string;
  cells: Record<Column, string>;
  /** Valeurs de tri, quand le texte ne se range pas tout seul. */
  order: Partial<Record<Column, number>>;
  icons: Record<16 | 32 | 48, string>;
  mark?: 'clock' | 'off';
}

const t = (key: string, values?: Record<string, string | number>): string => i18n.t(`ScheduledTasks:${key}`, values);

const formatTime = (time: number): string =>
  new Intl.DateTimeFormat(i18n.language, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .format(time)
    .replace(', ', ' ');

export const newItem = (): TaskItem => ({
  key: NEW_TASK,
  label: t('create'),
  cells: { name: t('create'), schedule: '', next: '', last: '', status: '', result: '', creator: '' },
  order: {},
  icons: { 16: New16, 32: New32, 48: New48 },
});

const nextText = (task: ScheduledTask, next: number | null): string => {
  if (!task.isEnabled) return t('disabled');
  if (next !== null) return formatTime(next);
  const event = task.triggers.find(({ kind }) => kind === 'startup' || kind === 'logon' || kind === 'idle');
  return t(event ? `next.${event.kind}` : 'never');
};

export const toItem = (task: ScheduledTask, running: RunningTask | undefined, now: number): TaskItem => {
  const next = nextTime(task, now);
  const { large, medium, xsmall } = taskIcon(task.command);
  const [first, ...others] = task.triggers;
  return {
    key: task.id,
    label: task.name,
    cells: {
      name: task.name,
      schedule: others.length > 0 ? t('several') : first ? describeTrigger(first, i18n.language, t) : t('notPlanned'),
      next: nextText(task, next),
      last: task.lastRun === null ? t('never') : formatTime(task.lastRun),
      status: running ? t('running') : task.failure ? t(`failure.${task.failure}`) : '',
      result: `0x${(task.lastResult ?? 0).toString(16)}`,
      creator: task.creator,
    },
    order: { next: next ?? Infinity, last: task.lastRun ?? 0, result: task.lastResult ?? 0 },
    icons: { 16: xsmall, 32: medium, 48: large },
    mark: task.isEnabled ? 'clock' : 'off',
  };
};

/** Tri d'une colonne ; « Création d'une tâche planifiée » reste en tête. */
export const sortItems = (items: TaskItem[], column: Column, isReversed: boolean): TaskItem[] =>
  [...items].sort((a, b) => {
    const [x, y] = [a.order[column], b.order[column]];
    const byColumn = x !== undefined && y !== undefined ? (x === y ? 0 : x < y ? -1 : 1) : a.cells[column].localeCompare(b.cells[column]);
    return (byColumn || a.label.localeCompare(b.label)) * (isReversed ? -1 : 1);
  });
