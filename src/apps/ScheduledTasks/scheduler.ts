import i18n from '@/i18n';
import { onSessionReset } from '@/common/session';
import { useAppsStore } from '@/common/stores/appsStore';
import { useBalloonStore } from '@/common/stores/balloonStore';
import { changeService, useServicesStore } from '@/common/stores/servicesStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { readStored, writeStored } from '@/common/utils/storage';
import { systemNow } from '@/common/utils/systemClock';
import { ACTIVITY } from '@/common/utils/useIdle';
import { runCommand } from '@/components/organisms/RunDialog/runCommand';
import { writeLog } from './log';
import { MINUTE, nextRun, Trigger, TriggerKind } from './schedule';
import { findTask, isServiceRunning, nextTime, removeTask, RunningTask, ScheduledTask, tasks, updateTask, useTasksStore, useTaskSessionStore, waitsForEvent } from './taskStore';

const CHECK_KEY = 'mid-2000-pc-task-check-v1';
/** Attente après l'ouverture de la session, le temps que le Bureau s'affiche. */
const LOGON_MS = 3000;
/** Un programme qui n'a pas ouvert de fenêtre d'ici là s'est contenté de ramener la sienne. */
const WINDOW_MS = 8000;
/** Retard toléré : un onglet en arrière-plan ne se réveille que chaque minute. */
const LATE_MS = 5 * MINUTE;

/** Codes de Windows : terminée, arrêtée de force, programme introuvable, compte refusé. */
const RESULT = { done: 0, killed: 0x40010004, missing: 0x80070002, account: 0x8004130f } as const;

let lastActivity = 0;
/** Tâches parties à l'heure, mais qui attendent que l'ordinateur soit inactif, et jusqu'à quand. */
let waiting = new Map<string, number>();
/** Déclencheurs « inactif » déjà servis depuis la dernière activité. */
let servedIdle = new Set<string>();
/** Les tâches « au démarrage » ne partent qu'une fois par démarrage de Windows. */
let hasBooted = false;
useSystemStore.subscribe(({ sessionRequest, bsodProcessName }) => {
  if (bsodProcessName || sessionRequest === 'restart' || sessionRequest === 'shutdown') hasBooted = false;
});
onSessionReset(() => {
  useTaskSessionStore.setState({ running: {}, isPaused: false });
  waiting = new Map();
});

const setRunning = (id: string, state: RunningTask | null): void =>
  useTaskSessionStore.setState(({ running }) => {
    const others = Object.fromEntries(Object.entries(running).filter(([key]) => key !== id));
    return { running: state ? { ...others, [id]: state } : others };
  });

const names = (task: ScheduledTask) => ({ task: `${task.name}.job`, program: task.command.replace(/^"([^"]*)".*$/, '$1') });

/** La tâche a fini : résultat, journal, et effacement si elle ne doit plus servir. */
const finish = (id: string, result: number): void => {
  setRunning(id, null);
  const task = findTask(id);
  if (!task) return;
  writeLog('finished', { ...names(task), code: result.toString(16) });
  updateTask(id, { lastResult: result });
  if (task.options.deleteWhenDone && !waitsForEvent(task) && nextTime(task, systemNow()) === null) removeTask(id);
};

/** Suit la fenêtre que le programme ouvre, jusqu'à sa fermeture. */
const follow = (id: string): void => {
  const known = new Set(useWindowsStore.getState().windows.map((window) => window.id));
  let windowId: string | undefined;
  const stop = (result: number) => {
    unsubscribe();
    window.clearTimeout(timer);
    // Terminée entre-temps par « Fin de tâche » : le résultat est déjà noté.
    if (useTaskSessionStore.getState().running[id]) finish(id, result);
  };
  const unsubscribe = useWindowsStore.subscribe(({ windows, closeWindow }) => {
    if (windowId !== undefined) {
      if (!windows.some((window) => window.id === windowId)) stop(RESULT.done);
      return;
    }
    windowId = windows.find((window) => !known.has(window.id))?.id;
    if (windowId === undefined) return;
    const state = useTaskSessionStore.getState().running[id];
    if (state) setRunning(id, { ...state, windowId });
    // Arrêtée pendant que son programme se chargeait.
    else closeWindow(windowId);
  });
  const timer = window.setTimeout(() => windowId === undefined && stop(RESULT.done), WINDOW_MS);
};

/** Exécute une tâche tout de suite ; `trigger` est l'horaire qui l'a déclenchée. */
export const runTask = (id: string, trigger?: Trigger): void => {
  const task = findTask(id);
  if (!task || useTaskSessionStore.getState().running[id]) return;
  const now = systemNow();
  const fail = (lastResult: number, reason: string) => {
    updateTask(id, { lastRun: now, lastResult, failure: 'failed' });
    writeLog(reason, names(task));
  };
  const account = useUsersStore.getState().users.find((user) => user.id === task.accountId);
  if (!account || (account.password && !task.hasPassword)) {
    fail(RESULT.account, 'badAccount');
    return;
  }

  const { stopAfter } = task.options;
  const limits = [stopAfter === null ? Infinity : now + stopAfter * MINUTE];
  if (trigger?.repeat?.stops) {
    const first = nextRun({ ...trigger, repeat: undefined }, now - trigger.repeat.duration * MINUTE);
    if (first !== null && first <= now) limits.push(first + trigger.repeat.duration * MINUTE);
  }
  const stopAt = Math.min(...limits);
  setRunning(id, { startedAt: now, stopAt: stopAt === Infinity ? null : stopAt });
  follow(id);
  if (runCommand(task.command) !== 'opened') {
    setRunning(id, null);
    fail(RESULT.missing, 'missing');
    return;
  }
  updateTask(id, { lastRun: now, failure: null });
  writeLog('launched', names(task));
};

/** « Fin de tâche » : ferme le programme sans lui demander son avis. */
export const endTask = (id: string): void => {
  const state = useTaskSessionStore.getState().running[id];
  if (!state) return;
  finish(id, RESULT.killed);
  if (state.windowId) useWindowsStore.getState().closeWindow(state.windowId);
};

/** L'heure est venue, ou l'évènement est arrivé. */
const trigger = (task: ScheduledTask, by: Trigger): void => {
  const { needsIdle, idleMinutes, idleRetry } = task.options;
  const now = systemNow();
  if (needsIdle && now - lastActivity < idleMinutes * MINUTE) waiting.set(task.id, now + idleRetry * MINUTE);
  else runTask(task.id, by);
};

const fireEvent = (kind: TriggerKind): void =>
  tasks().forEach((task) => {
    const by = task.isEnabled && task.triggers.find((candidate) => candidate.kind === kind);
    if (by) trigger(task, by);
  });

/** Lance ce qui est dû depuis `from` ; ce qui l'est depuis trop longtemps est manqué. */
const checkTimes = (from: number, now: number): void => {
  const missed = tasks().filter((task) => {
    if (!task.isEnabled) return false;
    const isDue = (after: number) => task.triggers.find((candidate) => (nextRun(candidate, after) ?? Infinity) <= now);
    const by = isDue(Math.max(from, now - LATE_MS));
    if (by) trigger(task, by);
    return !by && isDue(from) !== undefined;
  });
  if (missed.length === 0) return;
  missed.forEach(({ id }) => updateTask(id, { failure: 'missed' }));
  if (!useTasksStore.getState().settings.notifiesMissed) return;
  useBalloonStore.getState().show({
    anchor: 'clock',
    title: i18n.t('ScheduledTasks:service'),
    text: i18n.t('ScheduledTasks:missedTasks'),
    icon: 'warning',
    onClick: () => void useAppsStore.getState().launchApp('mstask.exe'),
  });
};

const checkIdle = (now: number): void => {
  const idle = now - lastActivity;
  tasks().forEach((task) => {
    const by = task.isEnabled && task.triggers.find((candidate) => candidate.kind === 'idle' && idle >= candidate.idleMinutes * MINUTE);
    if (!by || servedIdle.has(task.id)) return;
    servedIdle.add(task.id);
    runTask(task.id, by);
  });
  waiting.forEach((limit, id) => {
    const task = findTask(id);
    if (task && idle >= task.options.idleMinutes * MINUTE) runTask(id);
    else if (task && now <= limit) return;
    else if (task) {
      updateTask(id, { failure: 'missed' });
      writeLog('notIdle', names(task));
    }
    waiting.delete(id);
  });
};

const stopLateTasks = (now: number): void =>
  Object.entries(useTaskSessionStore.getState().running).forEach(([id, { startedAt, stopAt }]) => {
    const isResumed = findTask(id)?.options.stopsOnActivity && lastActivity > startedAt;
    if (isResumed || (stopAt !== null && now >= stopAt)) endTask(id);
  });

/** « Cesser d'utiliser » et « Démarrer le Planificateur de tâches », dont le service suit. */
export const setServiceRunning = (isRunning: boolean): void => {
  useTaskSessionStore.setState({ isPaused: false });
  changeService('Schedule', { isRunning, startup: isRunning ? 'auto' : 'disabled' });
};

/** Suspendu, le Planificateur ne lance plus rien ; les heures passées seront manquées. */
export const setPaused = (isPaused: boolean): void => {
  useTaskSessionStore.setState({ isPaused });
  writeLog(isPaused ? 'paused' : 'resumed');
};

/**
 * Planificateur de tâches, à démarrer avec le Bureau : il lance les tâches à
 * l'heure dite tant que la session est ouverte. Rend de quoi l'arrêter.
 */
export const startScheduler = (): (() => void) => {
  if (useSystemStore.getState().isSafeMode) return () => {};
  let isStarted = false;
  let minute = 0;
  lastActivity = systemNow();
  const noteActivity = () => {
    lastActivity = systemNow();
    servedIdle = new Set();
  };

  const tick = () => {
    if (!isServiceRunning() || useTaskSessionStore.getState().isPaused) return;
    const now = systemNow();
    // L'heure du PC a reculé : l'inactivité se compte de nouveau.
    lastActivity = Math.min(lastActivity, now);
    stopLateTasks(now);
    if (Math.floor(now / MINUTE) === minute) return;
    minute = Math.floor(now / MINUTE);
    const stored = readStored(CHECK_KEY);
    const from = typeof stored === 'number' ? Math.min(stored, now) : now;
    writeStored(CHECK_KEY, now);
    checkTimes(from, now);
    checkIdle(now);
  };

  let ticks = 0;
  const start = window.setTimeout(() => {
    isStarted = true;
    if (isServiceRunning()) {
      writeLog('started');
      if (!hasBooted) fireEvent('startup');
      fireEvent('logon');
    }
    hasBooted = true;
    tick();
    ticks = window.setInterval(tick, 1000);
  }, LOGON_MS);

  let wasRunning = isServiceRunning();
  const unsubscribe = useServicesStore.subscribe(() => {
    if (isServiceRunning() === wasRunning) return;
    wasRunning = !wasRunning;
    minute = 0;
    writeLog(wasRunning ? 'started' : 'stopped');
  });
  ACTIVITY.forEach((type) => window.addEventListener(type, noteActivity, true));
  return () => {
    window.clearTimeout(start);
    window.clearInterval(ticks);
    unsubscribe();
    ACTIVITY.forEach((type) => window.removeEventListener(type, noteActivity, true));
    if (isStarted && isServiceRunning()) writeLog('stopped');
  };
};
