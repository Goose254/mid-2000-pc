import { create } from 'zustand';

import { onSessionReset } from '@/common/session';
import { useAppsStore } from '@/common/stores/appsStore';
import { useProcessesStore } from '@/common/stores/processesStore';
import { SHELL_APP, SHELL_PID } from '@/common/stores/shellStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { readStored, writeStored } from '@/common/utils/storage';
import { getAppIdFromPid } from '@/common/utils/windowId';

import {
  computeNetworkUsage,
  computeSystemMetrics,
  emptyMetrics,
  SystemMetrics,
} from '../utils/processMetrics';

/**
 * Store propre au Gestionnaire des tâches.
 *
 * Il centralise le « temps virtuel » (compteur de tick) et l'échantillonnage
 * des historiques utilisés par l'onglet Performances et l'onglet Mise en
 * réseau. Un seul rythme d'actualisation pilote tout le monde, ce qui garantit
 * que la barre d'état, la liste des processus et les courbes affichent des
 * valeurs cohérentes au même instant.
 *
 * L'application étant en instance unique, ce singleton est sûr.
 */

/** Nombre d'échantillons conservés dans les historiques (fenêtre glissante). */
export const HISTORY_LENGTH = 90;

export type RefreshRate = 'high' | 'normal' | 'low' | 'paused';

const REFRESH_RATE_MS: Record<RefreshRate, number> = {
  high: 500,
  normal: 1000,
  low: 4000,
  paused: 0,
};

/** Intervalle (ms) associé à un rythme d'actualisation ; 0 = en pause. */
export function getRefreshIntervalMs(rate: RefreshRate): number {
  return REFRESH_RATE_MS[rate];
}

/** Index des onglets (react-tabs) — permet le basculement inter-onglets. */
export const TAB_APPLICATIONS = 0;
export const TAB_PROCESSES = 1;
export const TAB_PERFORMANCE = 2;
export const TAB_NETWORK = 3;
export const TAB_USERS = 4;

/** Options du menu « Options ». */
export interface TaskManagerOptions {
  alwaysOnTop: boolean;
  /** « Basculer vers » réduit le Gestionnaire des tâches. */
  minimizeOnUse: boolean;
  /** Réduit, il n'a plus de bouton dans la barre des tâches, seulement son icône. */
  hideWhenMinimized: boolean;
  /** Processus : « Afficher les tâches 16 bits ». */
  show16Bit: boolean;
  /** Performances : part du noyau, en rouge. */
  kernelTimes: boolean;
  /** Performances : « Un graphique par UC ». */
  graphPerCpu: boolean;
  /** Mise en réseau. */
  networkAlwaysActive: boolean;
  cumulative: boolean;
  autoScale: boolean;
  showScale: boolean;
  bytesSent: boolean;
  bytesReceived: boolean;
  bytesTotal: boolean;
  /** Utilisateurs : « ORDINATEUR\\nom ». */
  fullAccountName: boolean;
}

/** Présentation de l'onglet Applications. */
export type TaskView = 'large' | 'small' | 'details';

const DEFAULT_OPTIONS: TaskManagerOptions = {
  alwaysOnTop: false,
  minimizeOnUse: true,
  hideWhenMinimized: false,
  show16Bit: true,
  kernelTimes: false,
  graphPerCpu: true,
  networkAlwaysActive: false,
  cumulative: false,
  autoScale: true,
  showScale: true,
  bytesSent: false,
  bytesReceived: false,
  bytesTotal: true,
  fullAccountName: false,
};

/** Colonnes facultatives de l'onglet Processus, dans l'ordre d'affichage. */
export const PROCESS_COLUMNS = [
  'pid',
  'userName',
  'sessionId',
  'cpu',
  'cpuTime',
  'memoryKo',
  'peakMemoryKo',
  'memoryDeltaKo',
  'pageFaults',
  'userObjects',
  'ioReads',
  'ioReadBytes',
  'pageFaultsDelta',
  'virtualMemoryKo',
  'pagedPoolKo',
  'nonPagedPoolKo',
  'priority',
  'handles',
  'threads',
  'gdiObjects',
  'ioWrites',
  'ioWriteBytes',
  'ioOther',
  'ioOtherBytes',
] as const;
export type ProcessColumn = (typeof PROCESS_COLUMNS)[number];

/** Colonnes facultatives de l'onglet Mise en réseau. */
export const NETWORK_COLUMNS = [
  'description',
  'usage',
  'speed',
  'state',
  'sentThroughput',
  'receivedThroughput',
  'throughput',
  'sent',
  'received',
  'bytes',
  'sentDelta',
  'receivedDelta',
  'bytesDelta',
] as const;
export type NetworkColumn = (typeof NETWORK_COLUMNS)[number];

export const USER_COLUMNS = ['id', 'status', 'client', 'session'] as const;
export type UserColumn = (typeof USER_COLUMNS)[number];

export type Priority = 'realtime' | 'high' | 'aboveNormal' | 'normal' | 'belowNormal' | 'low';

const SETTINGS_KEY = 'mid-2000-pc-taskmgr-v1';

interface Settings {
  options: TaskManagerOptions;
  columns: ProcessColumn[];
  networkColumns: NetworkColumn[];
  userColumns: UserColumn[];
  taskView: TaskView;
}

/** Comme sous Windows, les options sont retenues d'une utilisation à l'autre. */
const loadSettings = (): Settings => {
  const stored = readStored(SETTINGS_KEY) as Partial<Settings> | null;
  return {
    options: { ...DEFAULT_OPTIONS, ...stored?.options },
    columns: Array.isArray(stored?.columns)
      ? PROCESS_COLUMNS.filter((column) => stored.columns?.includes(column))
      : ['userName', 'cpu', 'memoryKo'],
    networkColumns: Array.isArray(stored?.networkColumns)
      ? NETWORK_COLUMNS.filter((column) => stored.networkColumns?.includes(column))
      : ['usage', 'speed', 'state'],
    userColumns: Array.isArray(stored?.userColumns) ? USER_COLUMNS.filter((column) => stored.userColumns?.includes(column)) : [...USER_COLUMNS],
    taskView: stored?.taskView ?? 'details',
  };
};

interface TaskManagerState extends Settings {
  tickCount: number;
  refreshRate: RefreshRate;
  metrics: SystemMetrics;
  cpuHistory: number[];
  pfHistory: number[];
  netHistory: number[];
  /** Octets passés par la carte réseau depuis l'ouverture de la session. */
  netSent: number;
  netReceived: number;
  /** Fenêtre choisie dans l'onglet Applications, que vise le menu Fenêtres. */
  selectedTaskId: string | null;
  selectTask: (id: string | null) => void;
  resetNetwork: () => void;
  setTaskView: (view: TaskView) => void;
  commitPeakKo: number;
  /** pids des processus système synthétiques terminés par l'utilisateur. */
  terminatedPids: Set<string>;
  /** Priorité affichée par pid (cosmétique, style XP). */
  priorities: Record<string, Priority>;
  /** Onglet actif (contrôlé pour permettre « Aller au processus »). */
  activeTabIndex: number;
  /** pid à sélectionner dans l'onglet Processus (consommé une fois). */
  processToSelect: string | null;
  setRefreshRate: (rate: RefreshRate) => void;
  setActiveTabIndex: (index: number) => void;
  /** Bascule sur l'onglet Processus en pré-sélectionnant le pid indiqué. */
  goToProcess: (pid: string) => void;
  clearProcessToSelect: () => void;
  /** Termine un processus système synthétique (le retire de la liste). */
  terminateProcess: (pid: string) => void;
  /** Repart de zéro (fin de session) : processus terminés, priorités, courbes. */
  resetSession: () => void;
  /** Mémorise la priorité (cosmétique) d'un processus. */
  setPriority: (pid: string, priority: Priority) => void;
  toggleOption: (option: keyof TaskManagerOptions) => void;
  setColumns: (columns: ProcessColumn[]) => void;
  setNetworkColumns: (columns: NetworkColumn[]) => void;
  setUserColumns: (columns: UserColumn[]) => void;
  /** Avance d'un pas la simulation et rafraîchit métriques + historiques. */
  tick: () => void;
}

/** Ajoute une valeur à un historique borné (fenêtre glissante). */
function pushHistory(history: number[], value: number): number[] {
  const next = history.length >= HISTORY_LENGTH ? history.slice(1) : history.slice();
  next.push(value);
  return next;
}

/**
 * Instances d'applications réellement en cours d'exécution : celles qui
 * possèdent au moins une fenêtre. On écarte ainsi les instances « fantômes »
 * du socle (svchost, etc.) : la liste authentique des processus système est
 * désormais fournie par `processMetrics`.
 */
function runningUserInstances() {
  const windows = useWindowsStore.getState().windows;
  return useAppsStore
    .getState()
    .instances.filter((instance) => windows.some((window) => window.appPid === instance.pid));
}

/** Débit d'une liaison à 100 Mbits/s, en octets par seconde. */
export const LINK_BYTES = 12_500_000;
/** Part des octets envoyés dans le trafic simulé. */
export const SENT_SHARE = 0.3;

const save = ({ options, columns, networkColumns, userColumns, taskView }: Settings) =>
  writeStored(SETTINGS_KEY, { options, columns, networkColumns, userColumns, taskView } satisfies Settings);

export const useTaskManagerStore = create<TaskManagerState>((set, get) => ({
  ...loadSettings(),
  tickCount: 0,
  refreshRate: 'normal',
  metrics: emptyMetrics(),
  cpuHistory: [],
  pfHistory: [],
  netHistory: [],
  netSent: 0,
  netReceived: 0,
  selectedTaskId: null,
  commitPeakKo: 0,
  terminatedPids: new Set<string>(),
  priorities: {},
  activeTabIndex: 0,
  processToSelect: null,

  selectTask: (selectedTaskId) => set({ selectedTaskId }),

  resetNetwork: () => set({ netHistory: [], netSent: 0, netReceived: 0 }),

  setTaskView: (taskView) => {
    set({ taskView });
    save(get());
  },

  setRefreshRate: (rate) => set({ refreshRate: rate }),

  setActiveTabIndex: (index) => set({ activeTabIndex: index }),

  // Un dossier est une fenêtre d'`explorer.exe`, qui tient aussi le Bureau.
  goToProcess: (pid) => set({ activeTabIndex: TAB_PROCESSES, processToSelect: getAppIdFromPid(pid) === SHELL_APP ? SHELL_PID : pid }),

  clearProcessToSelect: () => set({ processToSelect: null }),

  terminateProcess: (pid) => {
    const terminatedPids = new Set(get().terminatedPids);
    terminatedPids.add(pid);
    set({ terminatedPids });
    get().tick();
  },

  resetSession: () =>
    set({
      terminatedPids: new Set<string>(),
      priorities: {},
      cpuHistory: [],
      pfHistory: [],
      netHistory: [],
      netSent: 0,
      netReceived: 0,
      selectedTaskId: null,
      commitPeakKo: 0,
      activeTabIndex: 0,
      processToSelect: null,
    }),

  setPriority: (pid, priority) =>
    set((state) => ({ priorities: { ...state.priorities, [pid]: priority } })),

  toggleOption: (option) => {
    const { options } = get();
    set({ options: { ...options, [option]: !options[option] } });
    save(get());
  },

  setColumns: (columns) => {
    set({ columns });
    save(get());
  },

  setNetworkColumns: (networkColumns) => {
    set({ networkColumns });
    save(get());
  },

  setUserColumns: (userColumns) => {
    set({ userColumns });
    save(get());
  },

  tick: () => {
    const state = get();
    const nextTick = state.tickCount + 1;

    const metrics = computeSystemMetrics(
      runningUserInstances(),
      nextTick,
      state.terminatedPids,
      useProcessesStore.getState().processes
    );
    const networkUsage = computeNetworkUsage(nextTick);
    // Sans « Onglet toujours actif », le réseau n'est relevé que lorsqu'on le regarde.
    const watchesNetwork = state.options.networkAlwaysActive || state.activeTabIndex === TAB_NETWORK;
    const bytes = (networkUsage / 100) * LINK_BYTES;
    const pfUsage = (metrics.commitTotalKo / metrics.commitLimitKo) * 100;

    set({
      tickCount: nextTick,
      metrics,
      commitPeakKo: Math.max(state.commitPeakKo, metrics.commitTotalKo),
      cpuHistory: pushHistory(state.cpuHistory, metrics.cpuUsage),
      pfHistory: pushHistory(state.pfHistory, pfUsage),
      ...(watchesNetwork && {
        netHistory: pushHistory(state.netHistory, networkUsage),
        netSent: state.netSent + Math.round(bytes * SENT_SHARE),
        netReceived: state.netReceived + Math.round(bytes * (1 - SENT_SHARE)),
      }),
    });
  },
}));

onSessionReset(() => useTaskManagerStore.getState().resetSession());
