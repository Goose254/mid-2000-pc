import { create } from 'zustand';

import { serviceState } from '@/common/stores/servicesStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { UserAccount, useUsersStore } from '@/common/stores/usersStore';
import { tried } from '@/common/tips/triedStore';
import { EVENT_KINDS, nextRunOf, Trigger } from './schedule';

export interface TaskOptions {
  deleteWhenDone: boolean;
  /** Durée maximale, en minutes. */
  stopAfter: number | null;
  /** Ne partir qu'après `idleMinutes` sans activité, attendues au plus `idleRetry`. */
  needsIdle: boolean;
  idleMinutes: number;
  idleRetry: number;
  stopsOnActivity: boolean;
  notOnBatteries: boolean;
  stopsOnBatteries: boolean;
  wakes: boolean;
}

export interface ScheduledTask {
  id: string;
  name: string;
  command: string;
  directory: string;
  comments: string;
  /** Compte sous lequel elle s'exécute ; son mot de passe est vérifié, jamais conservé. */
  accountId: string;
  hasPassword: boolean;
  creator: string;
  isEnabled: boolean;
  triggers: Trigger[];
  options: TaskOptions;
  lastRun: number | null;
  lastResult: number | null;
  /** Pourquoi elle n'est pas partie la dernière fois. */
  failure: 'missed' | 'failed' | null;
}

export const DEFAULT_OPTIONS: TaskOptions = {
  deleteWhenDone: false,
  stopAfter: 72 * 60,
  needsIdle: false,
  idleMinutes: 10,
  idleRetry: 60,
  stopsOnActivity: false,
  notOnBatteries: true,
  stopsOnBatteries: true,
  wakes: false,
};

export const useTasksStore = createSettingsStore<{ tasks: ScheduledTask[]; notifiesMissed: boolean }>('mid-2000-pc-tasks-v1', { tasks: [], notifiesMissed: false });

export interface RunningTask {
  /** Absent tant que le programme se charge. */
  windowId?: string;
  startedAt: number;
  stopAt: number | null;
}

/** Ce qui ne survit pas à la session : tâches en cours, service suspendu. */
export const useTaskSessionStore = create<{ running: Record<string, RunningTask>; isPaused: boolean }>(() => ({ running: {}, isPaused: false }));

export const tasks = (): ScheduledTask[] => useTasksStore.getState().settings.tasks;
export const findTask = (id: string): ScheduledTask | undefined => tasks().find((task) => task.id === id);

export const updateTask = (id: string, changes: Partial<ScheduledTask>): void =>
  useTasksStore.getState().change({ tasks: tasks().map((task) => (task.id === id ? { ...task, ...changes } : task)) });

export const removeTask = (id: string): void => useTasksStore.getState().change({ tasks: tasks().filter((task) => task.id !== id) });

/** Ajoute une tâche ; celle du même nom, s'il y en a une, est remplacée. */
export const addTask = (task: Omit<ScheduledTask, 'id' | 'lastRun' | 'lastResult' | 'failure'>): ScheduledTask => {
  const added: ScheduledTask = { ...task, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, lastRun: null, lastResult: null, failure: null };
  useTasksStore.getState().change({ tasks: [...tasks().filter(({ name }) => !isSameName(name, task.name)), added] });
  tried('tache-planifiee');
  return added;
};

export const isSameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();
export const isValidTaskName = (name: string): boolean => name.trim() !== '' && !/[<>:/\\|"*?]/.test(name);

/** Nom libre : « Copie de X », puis « Copie de X (2) ». */
export const freeName = (name: string, taken: string[]): string => {
  for (let n = 1; ; n += 1) {
    const candidate = n === 1 ? name : `${name} (${n})`;
    if (!taken.some((other) => isSameName(other, candidate))) return candidate;
  }
};

/** Prochaine heure d'une tâche active, `null` si elle n'en a plus. */
export const nextTime = (task: ScheduledTask, after: number): number | null => (task.isEnabled ? nextRunOf(task.triggers, after) : null);

export const waitsForEvent = (task: ScheduledTask): boolean => task.triggers.some(({ kind }) => EVENT_KINDS.includes(kind));

/** Compte désigné par « Vincent » ou par « ORDINATEUR\Vincent ». */
export const findAccount = (name: string): UserAccount | undefined => {
  const user = name.trim().split('\\').pop() ?? '';
  return useUsersStore.getState().users.find((candidate) => isSameName(candidate.name, user));
};

export const isServiceRunning = (): boolean => serviceState('Schedule').isRunning;
