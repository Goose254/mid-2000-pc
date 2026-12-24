/**
 * La session de SALON : elle reste ouverte quand sa page se ferme, et passe de
 * son écran à la fenêtre du Bureau à distance avec ses programmes.
 */
import type { BootStage } from '@/App';
import type { ProgramLaunchArgs } from '@/apps/Programs/launch';
import { getAppById } from '@/apps/registry';
import { flushFs } from '../fs';
import { useAppsStore } from '../stores/appsStore';
import { useSystemStore } from '../stores/systemStore';
import { useUsersStore } from '../stores/usersStore';
import { useWindowsStore } from '../stores/windowsStore';
import { readStored, removeStored, writeStored } from '../utils/storage';
import { getWindowIdForInstance } from '../utils/windowId';
import type { WindowInfo } from '../types/window';
import { hostInfo } from './hosts';
import { isRemoteSession, LINK, onLinkChange, readRemote } from './link';
import { currentMachine } from './machine';
import { abortShutdown } from './shutdown';
import { machinePower, readPower, reportPower } from './power';

interface SavedProgram extends Pick<WindowInfo, 'position' | 'size' | 'isMinimized' | 'isMaximized'> {
  appId: string;
  args?: unknown;
}

export interface SavedSession {
  userName: string;
  isLocked: boolean;
  /** Elle vient d'être choisie sur l'écran d'accueil : elle s'ouvre avec lui. */
  isNew?: boolean;
  /** De la fenêtre du dessous à celle du dessus. */
  programs: SavedProgram[];
}

const openPrograms = (): SavedProgram[] => {
  const { instances } = useAppsStore.getState();
  return [...useWindowsStore.getState().windows]
    .sort((a, b) => a.zIndex - b.zIndex)
    .flatMap((window) => {
      const instance = instances.find(({ pid }) => window.id === getWindowIdForInstance(pid));
      if (!instance) return [];
      const { isMaximized, isMinimized, preMaximizePosition, preMaximizeSize } = window;
      return [
        {
          appId: instance.appId,
          args: window.resumeArgs ? window.resumeArgs() : instance.args,
          position: (isMaximized && preMaximizePosition) || window.position,
          size: (isMaximized && preMaximizeSize) || window.size,
          isMinimized,
          isMaximized,
        },
      ];
    });
};

const openUser = (): string | null => {
  const { users, currentUserId } = useUsersStore.getState();
  return users.find(({ id }) => id === currentUserId)?.name ?? null;
};

const saveSession = (isLocked: boolean): void => {
  const userName = openUser();
  if (userName === null || machinePower(currentMachine()) !== 'up') removeStored(LINK.session);
  else writeStored(LINK.session, { userName, isLocked, programs: openPrograms() } satisfies SavedSession);
};

/** Rouvre les programmes, chacun à sa place. */
const openAgain = async (programs: SavedProgram[]): Promise<void> => {
  for (const { appId, args, position, size, isMinimized, isMaximized } of programs) {
    // Un programme installé n'est pas au registre : c'est son fichier que l'on rouvre.
    if (!getAppById(appId)) {
      if (args) void import('@/apps/Programs/launch').then(({ launchProgram }) => launchProgram(args as ProgramLaunchArgs));
      continue;
    }
    const pid = await useAppsStore.getState().openApp(appId, args);
    const id = pid && getWindowIdForInstance(pid);
    const { windows, updateWindow, toggleMaximizeWindow, toggleMinimizeWindow, keepWindowsInWorkArea } = useWindowsStore.getState();
    const window = windows.find((other) => other.id === id);
    if (!window) continue;
    updateWindow(window.id, { position, size: window.fixedSize ? window.size : size });
    keepWindowsInWorkArea();
    if (isMaximized) toggleMaximizeWindow(window.id);
    if (isMinimized) toggleMinimizeWindow(window.id, true);
  }
};

const logIn = (userName: string): boolean => {
  const user = useUsersStore.getState().users.find(({ name }) => name === userName);
  if (user) useUsersStore.getState().login(user.id);
  return user !== undefined;
};

/** Premier écran de la page, et ce qu'il reste à rouvrir. */
export const resumeSession = (): { stage: BootStage; programs: SavedProgram[] } => {
  if (currentMachine() === 'bureau') {
    removeStored(LINK.shutdown);
    return { stage: 'bios', programs: [] };
  }
  const power = machinePower('salon');
  // Un arrêt programmé a eu lieu entre-temps : il est fait, et la session avec.
  const hasStopped = power !== readPower('salon').power;
  if (hasStopped) {
    removeStored(LINK.shutdown);
    reportPower(power, null);
  }
  const session = hasStopped ? null : (readStored(LINK.session) as SavedSession | null);
  removeStored(LINK.session);
  if (power !== 'up') return { stage: power === 'off' ? 'poweroff' : 'bios', programs: [] };

  const remote = isRemoteSession() ? readRemote() : null;
  const userName = remote?.userName ?? session?.userName;
  if (!userName || !logIn(userName)) return { stage: 'logon', programs: [] };
  if (session?.userName !== userName || session.isNew) return { stage: 'windows-splash-screen', programs: [] };
  if (session.isLocked && !remote) useSystemStore.setState({ isLocked: true });
  return { stage: 'desktop', programs: session.programs };
};

export const reopenPrograms = (programs: SavedProgram[]): void => void openAgain(programs);

/** Pourquoi l'image de l'ordinateur quitte la fenêtre du client. */
export type EndReason = 'disconnected' | 'reclaimed' | 'loggedOff' | 'lost';

let hasEnded = false;

/** Rend la main au client ; la session, si elle reste ouverte, attend verrouillée. */
export const endRemoteSession = async (reason: EndReason): Promise<void> => {
  if (hasEnded) return;
  hasEnded = true;
  await flushFs();
  saveSession(true);
  if (reason !== 'reclaimed') removeStored(LINK.remote);
  window.parent.postMessage({ type: 'mid2000:remote-ended', reason }, window.location.origin);
};

/** La page se recharge d'elle-même : pas de question sur les documents, ils suivent. */
let isLeaving = false;

const handOver = async (): Promise<void> => {
  const remote = readRemote();
  if (!remote || remote.isConnected || isLeaving) return;
  isLeaving = true;
  await flushFs();
  window.location.reload();
};

/** À appeler avant tout autre écouteur de `beforeunload`. */
export const watchSession = (): void => {
  window.addEventListener('beforeunload', (event) => isLeaving && event.stopImmediatePropagation(), true);
  if (currentMachine() === 'bureau') {
    window.addEventListener('pagehide', () => reportPower('off', null));
    return;
  }
  window.addEventListener('pagehide', () => {
    if (!hasEnded) saveSession(isRemoteSession() || useSystemStore.getState().isLocked);
  });
  if (!isRemoteSession()) {
    onLinkChange(LINK.remote, () => void handOver());
    return;
  }
  onLinkChange(LINK.remote, () => {
    if (readRemote()?.isReclaimed) void endRemoteSession('reclaimed');
  });
  window.addEventListener('message', (event) => {
    if (event.origin === window.location.origin && event.data?.type === 'mid2000:remote-disconnect') void endRemoteSession('disconnected');
  });
};

/** Suit l'état de l'ordinateur, que l'autre consulte ; à distance, un écran sans session met fin à la connexion. */
export const reportStage = (power: ReturnType<typeof machinePower>, stage: BootStage): void => {
  reportPower(power, openUser());
  // Éteint ou redémarré autrement, l'arrêt programmé n'a plus lieu d'être.
  if (power !== 'up') abortShutdown(hostInfo(currentMachine()));
  if (!isRemoteSession()) return;
  if (stage === 'logon') void endRemoteSession('loggedOff');
  else if (power !== 'up' && stage !== 'shutting-down') void endRemoteSession('lost');
};
