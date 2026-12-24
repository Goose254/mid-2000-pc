import { useTaskManagerStore } from '@/apps/TaskManager/stores/taskManagerStore';
import { useProcessesStore } from '@/common/stores/processesStore';
import { computeNetworkUsage, computeSystemMetrics } from '@/apps/TaskManager/utils/processMetrics';
import type { NotepadFont } from '@/apps/Notepad/font';
import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { findCounter, findObject, Machine, PERF_OBJECTS, TOTAL } from './counters';

/** Réglages du Moniteur système et liste des compteurs suivis. */

export const LINE_STYLES = ['solid', 'dash', 'dot', 'dashDot', 'dashDotDot'] as const;
export type LineStyle = (typeof LINE_STYLES)[number];

export interface Tracked {
  key: string;
  objectId: number;
  counterId: number;
  /** Vide : l'objet n'a pas d'instance. */
  instance: string;
  color: string;
  /** Puissance de dix ; `null` suit l'échelle par défaut du compteur. */
  scale: number | null;
  width: number;
  style: LineStyle;
}

export type CounterChoice = Pick<Tracked, 'objectId' | 'counterId' | 'instance'>;
export type Display = 'graph' | 'histogram' | 'report';
export type ReportValue = 'default' | 'current' | 'minimum' | 'maximum' | 'average';
export type ColorTarget = 'graph' | 'control' | 'text' | 'grid' | 'bar';

export interface MonitorSettings {
  display: Display;
  showsLegend: boolean;
  showsValueBar: boolean;
  showsToolbar: boolean;
  reportValue: ReportValue;
  is3d: boolean;
  hasBorder: boolean;
  interval: number;
  /** Faux : l'affichage est gelé. */
  isSampling: boolean;
  allowsDuplicates: boolean;
  title: string;
  axis: string;
  gridV: boolean;
  gridH: boolean;
  showsNumbers: boolean;
  minimum: number;
  maximum: number;
  colors: Record<ColorTarget, string>;
  font: NotepadFont | null;
}

export const DEFAULT_SETTINGS: MonitorSettings = {
  display: 'graph',
  showsLegend: true,
  showsValueBar: true,
  showsToolbar: true,
  reportValue: 'default',
  is3d: true,
  hasBorder: false,
  interval: 1,
  isSampling: true,
  allowsDuplicates: true,
  title: '',
  axis: '',
  gridV: false,
  gridH: false,
  showsNumbers: true,
  minimum: 0,
  maximum: 100,
  colors: { graph: 'var(--face, #ece9d8)', control: 'var(--face, #ece9d8)', text: '#000000', grid: '#808080', bar: '#ff0000' },
  font: null,
};

/** Couleurs de la liste, dans l'ordre où elles sont données aux nouveaux compteurs. */
export const COLORS = [
  '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#800000', '#008000',
  '#000080', '#808000', '#800080', '#008080', '#c0c0c0', '#808080', '#000000', '#ffffff',
];

let nextKey = 0;
/** Suit un compteur, dans la première couleur encore libre. */
export const track = (choice: CounterChoice, others: Tracked[], color?: string): Tracked => ({
  ...choice,
  key: String((nextKey += 1)),
  color: color ?? COLORS.find((candidate) => !others.some((other) => other.color === candidate)) ?? COLORS[others.length % COLORS.length],
  scale: null,
  width: 1,
  style: 'solid',
});

const isSame = (a: CounterChoice, b: CounterChoice): boolean => a.objectId === b.objectId && a.counterId === b.counterId && a.instance === b.instance;

/** Liste complétée ; sans doublons autorisés, ceux qui y sont déjà sont laissés de côté. */
export const addCounters = (list: Tracked[], choices: CounterChoice[], allowsDuplicates: boolean): { list: Tracked[]; hasSkipped: boolean } => {
  const fresh = allowsDuplicates ? choices : choices.filter((choice) => !list.some((other) => isSame(other, choice)));
  return { list: fresh.reduce((all, choice) => [...all, track(choice, all)], list), hasSkipped: fresh.length < choices.length };
};

/** Les trois compteurs que Windows XP montre à l'ouverture. */
export const defaultCounters = (): Tracked[] => [
  track({ objectId: 4, counterId: 40, instance: '' }, [], '#ffff00'),
  track({ objectId: 234, counterId: 1400, instance: TOTAL }, [], '#0000ff'),
  track({ objectId: 238, counterId: 6, instance: TOTAL }, [], '#00ff00'),
];

export const scaleOf = (tracked: Tracked): number => tracked.scale ?? findCounter(tracked.objectId, tracked.counterId)?.scale ?? 0;

/** Chemin d'un compteur : « \\PC\Processeur(_Total)\% Temps processeur ». */
export const pathOf = (choice: CounterChoice, computer: string, nameOf: (id: number) => string): string =>
  `\\\\${computer}\\${nameOf(choice.objectId)}${choice.instance && `(${choice.instance})`}\\${nameOf(choice.counterId)}`;

/** Compteur d'un chemin, ou `null` s'il n'est pas connu dans cette langue. */
export const parsePath = (path: string, nameOf: (id: number) => string): CounterChoice | null => {
  const [, object, instance = '', counter] = /^\\\\[^\\]+\\([^\\(]+)(?:\((.*)\))?\\([^\\]+)$/.exec(path) ?? [];
  const found = PERF_OBJECTS.find(({ id }) => nameOf(id) === object);
  const type = found?.counters.find(({ id }) => nameOf(id) === counter);
  return found && type ? { objectId: found.id, counterId: type.id, instance } : null;
};

/** Programmes ouverts : ceux qui ont une fenêtre, comme dans le Gestionnaire des tâches. */
const runningPrograms = () => {
  const { windows } = useWindowsStore.getState();
  return useAppsStore.getState().instances.filter(({ pid }) => windows.some(({ appPid }) => appPid === pid));
};

let lastTick = 0;
/** Relève la machine : au même instant que le Gestionnaire des tâches s'il est ouvert, sinon une seconde plus loin. */
export const readMachine = (): Machine => {
  const { tickCount, refreshRate, terminatedPids } = useTaskManagerStore.getState();
  const running = runningPrograms();
  const isShared = refreshRate !== 'paused' && running.some(({ appId }) => appId === 'taskmgr.exe');
  lastTick = isShared ? tickCount : Math.max(lastTick, tickCount) + 1;
  return {
    metrics: computeSystemMetrics(running, lastTick, terminatedPids, useProcessesStore.getState().processes),
    before: computeSystemMetrics(running, lastTick - 1, terminatedPids, useProcessesStore.getState().processes),
    tick: lastTick,
    network: computeNetworkUsage(lastTick),
    uptime: performance.now() / 1000,
  };
};

/** Valeur de chaque compteur suivi. */
export const readCounters = (counters: Tracked[]): Record<string, number | null> => {
  const machine = readMachine();
  return Object.fromEntries(counters.map(({ key, objectId, counterId, instance }) => [key, findCounter(objectId, counterId)?.read(machine, instance) ?? null]));
};

/** Instances proposées à cet instant, sans rien faire avancer. */
export const instancesOf = (objectId: number): string[] => {
  const list = findObject(objectId)?.instances;
  if (!list) return [];
  const { tickCount, terminatedPids } = useTaskManagerStore.getState();
  const metrics = computeSystemMetrics(runningPrograms(), tickCount, terminatedPids, useProcessesStore.getState().processes);
  return list({ metrics, before: metrics, tick: tickCount, network: 0, uptime: 0 });
};
