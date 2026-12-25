import i18n from 'i18next';
import type { ProcessState } from '@/common/stores/processesStore';
import { SHELL_APP, SHELL_PID, useShellStore } from '@/common/stores/shellStore';
import { AppInstance } from '@/common/types/appTemplate';

/**
 * Simulation crédible des métriques du Gestionnaire des tâches.
 *
 * Toutes les valeurs sont *déterministes* : elles ne dépendent que du pid du
 * processus et d'un compteur de « tick » (le temps virtuel piloté par
 * `taskManagerStore`). Deux composants qui recalculent avec les mêmes entrées
 * obtiennent donc exactement les mêmes chiffres, ce qui garantit la cohérence
 * entre l'onglet Processus, l'onglet Performances et la barre d'état.
 *
 * Le caractère « stable par processus » vient du hash du pid : la mémoire de
 * base, le compte utilisateur, le nombre de threads/handles ne bougent pas ;
 * seule une légère ondulation (fonction du tick) fait varier la mémoire et l'UC
 * de façon plausible dans le temps.
 */

// Processus inactif du système : ligne synthétique toujours présente qui
// absorbe le pourcentage d'UC non consommé (comme sous Windows XP).
export const IDLE_PID = '__system_idle__';

/** Compte propriétaire d'un processus ; `user` est le compte connecté. */
export type ProcessAccount = 'system' | 'local' | 'network' | 'user';

// ---------------------------------------------------------------------------
// Enveloppe mémoire de la machine simulée (en Ko).
//
// Un seul point de vérité : `TOTAL_PHYSICAL_MEMORY_KB`. La mémoire physique
// totale, la limite de charge dédiée et toutes les valeurs dérivées
// (disponible, cache, charge dédiée) en découlent, de sorte que la barre
// d'état, l'onglet Performances et la somme des colonnes Processus restent
// cohérents entre eux.
// ---------------------------------------------------------------------------

/** Mémoire physique totale (Ko) = mémoire affichée par le BIOS (2 Go). */
export const TOTAL_PHYSICAL_MEMORY_KB = 2_097_152;

/** Mémoire physique totale exposée à l'onglet Performances. */
export const PHYSICAL_TOTAL_KO = TOTAL_PHYSICAL_MEMORY_KB;

/** Limite de la charge dédiée : alignée sur la mémoire physique (« / 2048 Mo »). */
export const COMMIT_LIMIT_KO = TOTAL_PHYSICAL_MEMORY_KB;

const OS_BASE_COMMIT_KO = 118_000; // charge dédiée de base (noyau + services) non comptée dans les working sets
const SYSTEM_CACHE_BASE_KO = 178_000;
const KERNEL_PAGED_BASE_KO = 41_400;
const KERNEL_NONPAGED_BASE_KO = 6_600;

/**
 * Catégorie d'arrêtabilité d'un processus (fidèle à Windows XP) :
 * - `protected` : non arrêtable (« Accès refusé »).
 * - `fatal`     : arrêt = plantage système (écran bleu / BSOD).
 * - `normal`    : arrêtable après avertissement.
 */
export type ProcessCategory = 'protected' | 'fatal' | 'normal';

export interface ProcessMetric {
  /** pid réel de l'instance (ou pid synthétique pour les processus système). */
  pid: string;
  /** PID affiché. */
  displayPid: number;
  /** Nom de l'image (ex: svchost.exe). */
  imageName: string;
  account: ProcessAccount;
  /** Pourcentage d'UC (0..100). */
  cpu: number;
  /** Utilisation mémoire (working set) en Ko. */
  memoryKo: number;
  /** Plus forte utilisation mémoire (Ko). */
  peakMemoryKo: number;
  /** Variation de mémoire depuis l'actualisation précédente (Ko). */
  memoryDeltaKo: number;
  /** Mémoire virtuelle (Ko). */
  virtualMemoryKo: number;
  pageFaults: number;
  /** Défauts de page depuis l'actualisation précédente. */
  pageFaultsDelta: number;
  pagedPoolKo: number;
  nonPagedPoolKo: number;
  userObjects: number;
  gdiObjects: number;
  ioReads: number;
  ioReadBytes: number;
  ioWrites: number;
  ioWriteBytes: number;
  ioOther: number;
  ioOtherBytes: number;
  /** Temps processeur consommé (secondes). */
  cpuTime: number;
  /** Nombre de threads. */
  threads: number;
  /** Nombre de handles. */
  handles: number;
  /** Catégorie d'arrêtabilité. */
  category: ProcessCategory;
  /** false pour les entrées protégées (processus inactif, System). */
  killable: boolean;
}

export interface SystemMetrics {
  processes: ProcessMetric[];
  /** UC utilisée globale (%). */
  cpuUsage: number;
  processCount: number;
  totalThreads: number;
  totalHandles: number;
  physicalTotalKo: number;
  physicalAvailableKo: number;
  systemCacheKo: number;
  /** Charge dédiée utilisée (Ko). */
  commitTotalKo: number;
  commitLimitKo: number;
  kernelPagedKo: number;
  kernelNonPagedKo: number;
}

/** `service` : réparti entre les trois comptes de service. */
type AccountKind = ProcessAccount | 'service';

interface ProcessProfile {
  memMin: number;
  memMax: number;
  cpuMax: number;
  account: AccountKind;
  threadsBase: number;
  handlesBase: number;
}

// Profils par nom d'image : bornes mémoire (Ko), UC max plausible et type de
// compte. Les valeurs restent modestes pour que la somme des UC laisse une
// large part au processus inactif (comportement fidèle à XP au repos).
const PROFILES: Record<string, ProcessProfile> = {
  'System': { memMin: 212, memMax: 288, cpuMax: 1, account: 'system', threadsBase: 52, handlesBase: 260 },
  'smss.exe': { memMin: 380, memMax: 520, cpuMax: 1, account: 'system', threadsBase: 3, handlesBase: 20 },
  'csrss.exe': { memMin: 3200, memMax: 5200, cpuMax: 2, account: 'system', threadsBase: 11, handlesBase: 320 },
  'winlogon.exe': { memMin: 2000, memMax: 3600, cpuMax: 1, account: 'system', threadsBase: 18, handlesBase: 420 },
  'services.exe': { memMin: 3000, memMax: 4600, cpuMax: 2, account: 'system', threadsBase: 15, handlesBase: 260 },
  'lsass.exe': { memMin: 1200, memMax: 2200, cpuMax: 1, account: 'system', threadsBase: 18, handlesBase: 360 },
  'svchost.exe': { memMin: 1900, memMax: 13_000, cpuMax: 3, account: 'service', threadsBase: 6, handlesBase: 60 },
  'spoolsv.exe': { memMin: 4000, memMax: 5600, cpuMax: 1, account: 'system', threadsBase: 10, handlesBase: 120 },
  'ctfmon.exe': { memMin: 2400, memMax: 3600, cpuMax: 2, account: 'user', threadsBase: 1, handlesBase: 40 },
  'alg.exe': { memMin: 3000, memMax: 3900, cpuMax: 1, account: 'local', threadsBase: 5, handlesBase: 90 },
  'wuauclt.exe': { memMin: 4000, memMax: 6000, cpuMax: 2, account: 'user', threadsBase: 5, handlesBase: 130 },
  'rundll32.exe': { memMin: 3200, memMax: 4600, cpuMax: 2, account: 'user', threadsBase: 2, handlesBase: 40 },
  'explorer.exe': { memMin: 14_000, memMax: 22_000, cpuMax: 5, account: 'user', threadsBase: 12, handlesBase: 300 },
  'taskmgr.exe': { memMin: 4200, memMax: 6400, cpuMax: 4, account: 'user', threadsBase: 3, handlesBase: 90 },
  'winmine.exe': { memMin: 2200, memMax: 3400, cpuMax: 2, account: 'user', threadsBase: 3, handlesBase: 60 },
};

const DEFAULT_PROFILE: ProcessProfile = {
  memMin: 3000,
  memMax: 9000,
  cpuMax: 4,
  account: 'user',
  threadsBase: 5,
  handlesBase: 80,
};

/**
 * Définition d'un processus système « de base » lancé au démarrage de Windows XP.
 * Ces processus sont synthétiques (non liés à une vraie fenêtre) : ils sont
 * toujours présents, sauf ceux que l'utilisateur a explicitement terminés.
 */
interface SystemProcessDef {
  pid: string;
  imageName: string;
  category: ProcessCategory;
  /** Compte forcé (prioritaire sur celui du profil). */
  account?: AccountKind;
}

/**
 * Liste authentique des processus lancés par défaut sous Windows XP, dans un
 * ordre plausible. `taskmgr.exe` et les applications de l'utilisateur ne
 * figurent PAS ici : ils proviennent des vraies instances fenêtrées.
 */
export const SYSTEM_PROCESSES: SystemProcessDef[] = [
  { pid: IDLE_PID, imageName: 'System Idle Process', category: 'protected', account: 'system' },
  { pid: 'system-4', imageName: 'System', category: 'protected', account: 'system' },
  { pid: 'smss-0', imageName: 'smss.exe', category: 'fatal', account: 'system' },
  { pid: 'csrss-0', imageName: 'csrss.exe', category: 'fatal', account: 'system' },
  { pid: 'winlogon-0', imageName: 'winlogon.exe', category: 'fatal', account: 'system' },
  { pid: 'services-0', imageName: 'services.exe', category: 'fatal', account: 'system' },
  { pid: 'lsass-0', imageName: 'lsass.exe', category: 'fatal', account: 'system' },
  { pid: 'svchost-0', imageName: 'svchost.exe', category: 'normal', account: 'system' },
  { pid: 'svchost-1', imageName: 'svchost.exe', category: 'normal', account: 'network' },
  { pid: 'svchost-2', imageName: 'svchost.exe', category: 'normal', account: 'local' },
  { pid: 'svchost-3', imageName: 'svchost.exe', category: 'normal', account: 'system' },
  { pid: 'svchost-4', imageName: 'svchost.exe', category: 'normal', account: 'local' },
  { pid: 'spoolsv-0', imageName: 'spoolsv.exe', category: 'normal', account: 'system' },
  { pid: SHELL_PID, imageName: SHELL_APP, category: 'normal', account: 'user' },
  { pid: 'ctfmon-0', imageName: 'ctfmon.exe', category: 'normal', account: 'user' },
  { pid: 'alg-0', imageName: 'alg.exe', category: 'normal', account: 'local' },
  { pid: 'wuauclt-0', imageName: 'wuauclt.exe', category: 'normal', account: 'user' },
];

/** Hash déterministe 32 bits (FNV-1a). */
function hashString(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 0x01000193);
  }
  return h >>> 0;
}

/**
 * Onde pseudo-continue déterministe dans [0,1]. La combinaison de deux
 * fréquences et d'une phase propre au processus donne un profil « organique »
 * qui ne se répète pas visiblement à l'œil.
 */
function wave(seed: number, tick: number): number {
  const phase = ((seed % 1000) / 1000) * Math.PI * 2;
  const a = Math.sin(tick * 0.35 + phase);
  const b = Math.sin(tick * 0.11 + phase * 1.7);
  return (a * 0.6 + b * 0.4 + 1) / 2;
}

/** Répartit les `svchost.exe` sans compte explicite, de façon stable par pid. */
function resolveAccount(kind: AccountKind, pid: string): ProcessAccount {
  if (kind !== 'service') return kind;
  return (['system', 'local', 'network'] as const)[hashString(pid) % 3];
}

/**
 * Construit la métrique d'un processus à partir d'un pid, d'un nom d'image et
 * d'une catégorie. Utilisé aussi bien pour les processus système synthétiques
 * que pour les vraies instances fenêtrées.
 */
function buildMetric(
  pid: string,
  imageName: string,
  category: ProcessCategory,
  accountOverride: AccountKind | undefined,
  tick: number
): ProcessMetric {
  const profile = PROFILES[imageName] ?? DEFAULT_PROFILE;

  // Mémoire : base stable (dérivée du pid) + ondulation ±3 %.
  const span = Math.max(1, profile.memMax - profile.memMin);
  const baseMemory = profile.memMin + (hashString(`${pid}:mem`) % span);
  const memoryAt = (time: number) =>
    Math.round(baseMemory * (0.97 + 0.06 * wave(hashString(`${pid}:memw`), time)));
  const memoryKo = memoryAt(tick);

  // UC : la plupart du temps proche de 0, avec de courtes montées (^3).
  const cpuWave = wave(hashString(`${pid}:cpu`), tick);
  const cpu = Math.round(profile.cpuMax * Math.pow(cpuWave, 3));

  const threads = profile.threadsBase + (hashString(`${pid}:thr`) % 12);
  const handles = profile.handlesBase + (hashString(`${pid}:hnd`) % 200);
  const faultRate = hashString(`${pid}:pf`) % 4;
  // Seuls les programmes qui ont une fenêtre tiennent des objets graphiques.
  const drawn = (accountOverride ?? profile.account) === 'user' ? 1 : 0;
  const pick = (key: string, minimum: number, range: number) => minimum + (hashString(`${pid}:${key}`) % range);
  const ioReads = pick('ior', 4, 900) + tick * (hashString(`${pid}:ior`) % 3);
  const ioWrites = pick('iow', 1, 300) + Math.floor((tick * (hashString(`${pid}:iow`) % 3)) / 4);
  const ioOther = pick('ioo', 40, 4000) + tick * (hashString(`${pid}:ioo`) % 5);

  return {
    pid,
    displayPid: pid === 'system-4' ? 4 : 200 + (hashString(`${pid}:pid`) % 900) * 4,
    imageName,
    account: resolveAccount(accountOverride ?? profile.account, pid),
    cpu,
    memoryKo,
    peakMemoryKo: Math.ceil(baseMemory * 1.03),
    memoryDeltaKo: memoryKo - memoryAt(tick - 1),
    virtualMemoryKo: Math.round(baseMemory * (0.55 + (hashString(`${pid}:vm`) % 60) / 100)),
    pageFaults: Math.round(baseMemory / 3) + tick * faultRate,
    pageFaultsDelta: faultRate,
    pagedPoolKo: pick('pp', 8, 90),
    nonPagedPoolKo: pick('np', 1, 9),
    userObjects: drawn * pick('usr', 6, 120),
    gdiObjects: drawn * pick('gdi', 12, 180),
    ioReads,
    ioReadBytes: ioReads * pick('iorb', 400, 5000),
    ioWrites,
    ioWriteBytes: ioWrites * pick('iowb', 60, 2400),
    ioOther,
    ioOtherBytes: ioOther * pick('ioob', 20, 160),
    cpuTime: Math.floor(tick * profile.cpuMax * 0.012) + (hashString(`${pid}:time`) % (profile.cpuMax * 3)),
    threads,
    handles,
    category,
    killable: category !== 'protected',
  };
}

/**
 * Métriques système complètes à un instant donné.
 *
 * @param userInstances Instances d'applications réellement en cours (fenêtrées).
 * @param tick Temps virtuel.
 * @param terminatedPids pids des processus système synthétiques déjà terminés.
 * @param measured Programmes qui ont leur propre fil : leurs vraies mesures.
 */
export function computeSystemMetrics(
  userInstances: AppInstance[],
  tick: number,
  terminatedPids: ReadonlySet<string> = new Set(),
  measured: Record<string, ProcessState> = {}
): SystemMetrics {
  // Processus système « de base » (hors processus inactif, traité à part) et
  // hors ceux que l'utilisateur a terminés.
  const isEnded = (pid: string) => (pid === SHELL_PID ? !useShellStore.getState().isRunning : terminatedPids.has(pid));
  const baseProcesses = SYSTEM_PROCESSES.filter(
    (def) => def.pid !== IDLE_PID && !isEnded(def.pid)
  ).map((def) => buildMetric(def.pid, def.imageName, def.category, def.account, tick));

  // Applications réellement ouvertes par l'utilisateur (winmine.exe, taskmgr.exe...),
  // toujours « normal ». Les dossiers n'en sont pas : ils sont à l'`explorer.exe` du Bureau.
  const userProcesses = userInstances.filter(({ appId }) => appId !== SHELL_APP).map((instance) => {
    const metric = buildMetric(instance.pid, instance.appId, 'normal', undefined, tick);
    const real = measured[instance.pid];
    if (!real) return metric;
    return { ...metric, cpu: real.cpu, memoryKo: real.memory, peakMemoryKo: real.peakMemory, memoryDeltaKo: 0, virtualMemoryKo: real.memory, threads: 1 };
  });

  const realProcesses = [...userProcesses, ...baseProcesses];

  const sumCpu = realProcesses.reduce((acc, p) => acc + p.cpu, 0);
  const cpuUsage = Math.min(99, sumCpu);

  // Processus inactif du système : absorbe l'UC restante (colonne UC → 100 %).
  // Protégé : jamais retiré de la liste.
  const idle: ProcessMetric = {
    pid: IDLE_PID,
    displayPid: 0,
    imageName: 'System Idle Process',
    account: 'system',
    cpu: 100 - cpuUsage,
    memoryKo: 28,
    peakMemoryKo: 28,
    memoryDeltaKo: 0,
    virtualMemoryKo: 0,
    pageFaults: 0,
    pageFaultsDelta: 0,
    pagedPoolKo: 0,
    nonPagedPoolKo: 0,
    userObjects: 0,
    gdiObjects: 0,
    ioReads: 0,
    ioReadBytes: 0,
    ioWrites: 0,
    ioWriteBytes: 0,
    ioOther: 0,
    ioOtherBytes: 0,
    cpuTime: tick,
    threads: 1,
    handles: 0,
    category: 'protected',
    killable: false,
  };

  const allProcesses = [...realProcesses, idle];

  const sumWorkingSet = realProcesses.reduce((acc, p) => acc + p.memoryKo, 0);
  const commitTotalKo = Math.min(COMMIT_LIMIT_KO, OS_BASE_COMMIT_KO + sumWorkingSet);
  const physicalAvailableKo = Math.max(
    32_768,
    PHYSICAL_TOTAL_KO - (OS_BASE_COMMIT_KO + sumWorkingSet)
  );

  const systemCacheKo = Math.round(SYSTEM_CACHE_BASE_KO + 40_000 * wave(hashString('cache'), tick));
  const kernelPagedKo = Math.round(KERNEL_PAGED_BASE_KO + 2_400 * wave(hashString('kpaged'), tick));
  const kernelNonPagedKo = Math.round(KERNEL_NONPAGED_BASE_KO + 600 * wave(hashString('knonpaged'), tick));

  const totalThreads = allProcesses.reduce((acc, p) => acc + p.threads, 0);
  const totalHandles = allProcesses.reduce((acc, p) => acc + p.handles, 0);

  return {
    processes: allProcesses,
    cpuUsage,
    processCount: allProcesses.length,
    totalThreads,
    totalHandles,
    physicalTotalKo: PHYSICAL_TOTAL_KO,
    physicalAvailableKo,
    systemCacheKo,
    commitTotalKo,
    commitLimitKo: COMMIT_LIMIT_KO,
    kernelPagedKo,
    kernelNonPagedKo,
  };
}

/** Utilisation réseau simulée (%) : faible au repos, avec de brèves pointes. */
export function computeNetworkUsage(tick: number): number {
  const base = wave(hashString('net-base'), tick);
  const spike = Math.pow(wave(hashString('net-spike'), tick), 4);
  return Math.min(100, Math.round(base * 2 + spike * 20));
}

/** Métriques vides (état initial du store avant le premier tick). */
export function emptyMetrics(): SystemMetrics {
  return {
    processes: [],
    cpuUsage: 0,
    processCount: 0,
    totalThreads: 0,
    totalHandles: 0,
    physicalTotalKo: PHYSICAL_TOTAL_KO,
    physicalAvailableKo: PHYSICAL_TOTAL_KO,
    systemCacheKo: SYSTEM_CACHE_BASE_KO,
    commitTotalKo: OS_BASE_COMMIT_KO,
    commitLimitKo: COMMIT_LIMIT_KO,
    kernelPagedKo: KERNEL_PAGED_BASE_KO,
    kernelNonPagedKo: KERNEL_NONPAGED_BASE_KO,
  };
}

// ---------------------------------------------------------------------------
// Mise en forme, dans la langue de l'utilisateur
// ---------------------------------------------------------------------------

/** « 2 916 » en français, « 2,916 » en anglais. */
export const formatNumber = (value: number): string =>
  new Intl.NumberFormat(i18n.language).format(Math.round(value));

/** « 2 916 Ko » */
export const formatKo = (value: number): string => i18n.t('TaskManager:units.kb', { value: formatNumber(value) });

/** Une quantité en Ko, affichée en Mo : « 95 Mo ». */
export const formatMo = (valueKo: number): string =>
  i18n.t('TaskManager:units.mb', { value: Math.round(valueKo / 1024) });

/** Pourcentage d'UC sur deux chiffres : « 07 ». */
export const formatCpu = (cpu: number): string => String(Math.round(cpu)).padStart(2, '0');

/** Temps processeur : « 0:01:07 ». */
export const formatCpuTime = (seconds: number): string => {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
};
