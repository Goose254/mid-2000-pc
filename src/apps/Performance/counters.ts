import { VIRTUAL_DRIVES } from '@/apps/Explorer/model';
import { LINK_BYTES, SENT_SHARE } from '@/apps/TaskManager/stores/taskManagerStore';
import { IDLE_PID, ProcessMetric, SystemMetrics } from '@/apps/TaskManager/utils/processMetrics';

/**
 * Compteurs de performance. Les numéros sont ceux de Windows (perfc00c.dat) : les
 * noms et les explications en découlent. Les valeurs partent toutes de la machine
 * que simule le Gestionnaire des tâches, pour que les deux programmes s'accordent.
 */

export const TOTAL = '_Total';
/** Part du noyau dans le temps processeur, comme dans le Gestionnaire des tâches. */
const KERNEL = 0.35;
const PAGE = 4096;

/** Ce que la machine simulée fait à un instant donné. */
export interface Machine {
  metrics: SystemMetrics;
  /** Une seconde plus tôt : les débits sont des différences. */
  before: SystemMetrics;
  tick: number;
  /** Utilisation du réseau, en pour cent. */
  network: number;
  /** Secondes depuis l'ouverture de la session. */
  uptime: number;
}

export interface CounterType {
  id: number;
  /** Échelle par défaut, en puissance de dix. */
  scale: number;
  read: (machine: Machine, instance: string) => number | null;
}

export interface PerfObject {
  id: number;
  /** Absent : l'objet n'a pas d'instance. */
  instances?: (machine: Machine) => string[];
  counters: CounterType[];
}

const counter = (id: number, scale: number, read: CounterType['read']): CounterType => ({ id, scale, read });
const object = (id: number, counters: CounterType[], instances?: PerfObject['instances']): PerfObject => ({ id, counters, instances });

/** Agitation propre à une mesure, dans [0, 1[ : la même pour un même instant. */
const jitter = (seed: number, tick: number): number => {
  const value = Math.sin(seed * 12.9898 + tick * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

/** Accès au disque : rares et groupés, plus nombreux quand le processeur travaille. */
const disk = ({ tick, metrics }: Machine) => {
  const burst = jitter(1, Math.floor(tick / 3)) ** 6 * jitter(2, tick);
  const reads = burst * 70 + metrics.cpuUsage * 0.08 * jitter(3, tick);
  const writes = 0.6 + jitter(4, tick) ** 3 * 9;
  const readTime = 0.006 + jitter(5, tick) * 0.006;
  const writeTime = 0.002 + jitter(6, tick) * 0.003;
  return {
    reads,
    writes,
    readTime,
    writeTime,
    /** Part de la seconde passée à lire, à écrire. */
    reading: reads * readTime,
    writing: writes * writeTime,
    readSize: 8192 + Math.round(jitter(7, tick) * 6) * PAGE,
    writeSize: PAGE + Math.round(jitter(8, tick) * 3) * PAGE,
  };
};

/** Pages : une partie des lectures du disque sert des défauts de page. */
const paging = (machine: Machine) => {
  const { reads, writes } = disk(machine);
  const faults = 20 + machine.metrics.cpuUsage * 14 * (0.5 + jitter(9, machine.tick));
  return { reads: reads * 0.6, writes: writes * 0.05, input: reads * 0.6 * 4, output: writes * 0.4, faults };
};

/** Instances d'un processus : `svchost`, `svchost#1`… */
export const processInstances = (metrics: SystemMetrics): Map<string, ProcessMetric> => {
  const seen = new Map<string, number>();
  const instances = new Map<string, ProcessMetric>();
  for (const process of [...metrics.processes].reverse()) {
    const name = process.pid === IDLE_PID ? 'Idle' : process.imageName.replace(/\.(exe|cpl|msc|scr)$/i, '');
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    instances.set(count === 0 ? name : `${name}#${count}`, process);
  }
  return instances;
};

/** Valeur d'un processus, ou somme de tous ; `null` s'il est terminé. */
const ofProcess =
  (read: (process: ProcessMetric) => number): CounterType['read'] =>
  ({ metrics }, instance) => {
    if (instance === TOTAL) return metrics.processes.reduce((sum, process) => sum + read(process), 0);
    const process = processInstances(metrics).get(instance);
    return process ? read(process) : null;
  };

/** Progression d'un cumul en une seconde. */
const rateOf =
  (read: (process: ProcessMetric) => number): CounterType['read'] =>
  (machine, instance) => {
    const now = ofProcess(read)(machine, instance);
    const before = ofProcess(read)({ ...machine, metrics: machine.before }, instance);
    return now === null || before === null ? null : Math.max(0, now - before);
  };

const cpu = (share: number): CounterType['read'] => (machine) => machine.metrics.cpuUsage * share;
const sumOf = (machine: Machine, read: (process: ProcessMetric) => number) => rateOf(read)(machine, TOTAL) ?? 0;

/** Compteur tiré des accès au disque. */
const diskCounter = (id: number, scale: number, read: (use: ReturnType<typeof disk>) => number): CounterType => ({ id, scale, read: (machine) => read(disk(machine)) });

const DISK_COUNTERS: CounterType[] = [
  diskCounter(198, 1, ({ reads }) => (reads > 15 ? 1 : 0)),
  diskCounter(200, 0, ({ reading, writing }) => (reading + writing) * 100),
  diskCounter(1400, 2, ({ reading, writing }) => reading + writing),
  diskCounter(202, 0, ({ reading }) => reading * 100),
  diskCounter(1402, 2, ({ reading }) => reading),
  diskCounter(204, 0, ({ writing }) => writing * 100),
  diskCounter(1404, 2, ({ writing }) => writing),
  diskCounter(206, 3, ({ reading, writing, reads, writes }) => (reading + writing) / (reads + writes)),
  diskCounter(208, 3, ({ readTime }) => readTime),
  diskCounter(210, 3, ({ writeTime }) => writeTime),
  diskCounter(212, 0, ({ reads, writes }) => reads + writes),
  diskCounter(214, 0, ({ reads }) => reads),
  diskCounter(216, 0, ({ writes }) => writes),
  diskCounter(218, -4, ({ reads, writes, readSize, writeSize }) => reads * readSize + writes * writeSize),
  diskCounter(220, -4, ({ reads, readSize }) => reads * readSize),
  diskCounter(222, -4, ({ writes, writeSize }) => writes * writeSize),
  diskCounter(226, -2, ({ readSize }) => readSize),
  diskCounter(228, -2, ({ writeSize }) => writeSize),
  diskCounter(1482, 0, ({ reading, writing }) => Math.max(0, 1 - reading - writing) * 100),
];

const CARD = 'NVIDIA nForce Networking Controller';
/** Taille moyenne d'un paquet. */
const PACKET = 900;
/** Trafic de la carte réseau ; la boucle locale ne sert pas. */
const wire = (id: number, scale: number, read: (bytes: number) => number): CounterType => ({
  id,
  scale,
  read: ({ network }, instance) => (instance === CARD ? read((network / 100) * LINK_BYTES) : 0),
});

const DRIVE = VIRTUAL_DRIVES.find(({ id }) => id === 'C');
const MEGABYTE = 1024 ** 2;

/** Objets de performance, dans l'ordre de leurs numéros ; la liste les trie par nom. */
export const PERF_OBJECTS: PerfObject[] = [
  object(2, [
    counter(10, 0, (machine) => 12 + sumOf(machine, (process) => process.ioReads)),
    counter(12, 0, (machine) => 3 + sumOf(machine, (process) => process.ioWrites)),
    counter(14, -1, (machine) => 40 + sumOf(machine, (process) => process.ioOther)),
    counter(16, -3, (machine) => sumOf(machine, (process) => process.ioReadBytes)),
    counter(18, -3, (machine) => sumOf(machine, (process) => process.ioWriteBytes)),
    counter(20, -3, (machine) => sumOf(machine, (process) => process.ioOtherBytes)),
    counter(146, -2, ({ metrics, tick }) => 420 + metrics.cpuUsage * 45 + jitter(10, tick) * 160),
    counter(150, -2, ({ metrics, tick }) => 900 + metrics.cpuUsage * 130 + jitter(11, tick) * 700),
    counter(406, 0, (machine) => 15 + sumOf(machine, (process) => process.ioReads + process.ioWrites)),
    counter(674, -5, ({ uptime }) => uptime),
    counter(44, 1, ({ metrics, tick }) => Math.floor(metrics.cpuUsage / 25 + jitter(12, tick) * 1.4)),
    counter(248, 0, ({ metrics }) => metrics.processCount),
    counter(250, -1, ({ metrics }) => metrics.totalThreads),
  ]),
  object(4, [
    counter(28, -1, (machine) => paging(machine).faults),
    counter(24, -6, ({ metrics }) => metrics.physicalAvailableKo * 1024),
    counter(26, -6, ({ metrics }) => metrics.commitTotalKo * 1024),
    counter(30, -7, ({ metrics }) => metrics.commitLimitKo * 1024),
    counter(34, -1, (machine) => paging(machine).faults * 0.3),
    counter(36, -1, (machine) => paging(machine).faults * 0.2),
    counter(38, -1, (machine) => paging(machine).faults * 0.45),
    counter(40, 0, (machine) => paging(machine).input + paging(machine).output),
    counter(822, 0, (machine) => paging(machine).input),
    counter(42, 0, (machine) => paging(machine).reads),
    counter(48, 0, (machine) => paging(machine).output),
    counter(50, 0, (machine) => paging(machine).writes),
    counter(56, -6, ({ metrics }) => metrics.kernelPagedKo * 1024),
    counter(58, -5, ({ metrics }) => metrics.kernelNonPagedKo * 1024),
    counter(818, -6, ({ metrics }) => metrics.systemCacheKo * 1024),
    counter(1406, 0, ({ metrics }) => (metrics.commitTotalKo / metrics.commitLimitKo) * 100),
    counter(1380, -4, ({ metrics }) => metrics.physicalAvailableKo),
    counter(1382, -1, ({ metrics }) => Math.floor(metrics.physicalAvailableKo / 1024)),
  ]),
  object(
    230,
    [
      counter(6, 0, ofProcess((process) => process.cpu)),
      counter(142, 0, ofProcess((process) => (process.pid === IDLE_PID ? 0 : process.cpu * (1 - KERNEL)))),
      counter(144, 0, ofProcess((process) => (process.pid === IDLE_PID ? process.cpu : process.cpu * KERNEL))),
      counter(174, -6, ofProcess((process) => (process.virtualMemoryKo + process.memoryKo * 4) * 1024)),
      counter(28, -1, rateOf((process) => process.pageFaults)),
      counter(178, -5, ofProcess((process) => process.peakMemoryKo * 1024)),
      counter(180, -5, ofProcess((process) => process.memoryKo * 1024)),
      counter(184, -5, ofProcess((process) => process.virtualMemoryKo * 1024)),
      counter(186, -5, ofProcess((process) => process.virtualMemoryKo * 1024)),
      counter(680, 0, ofProcess((process) => process.threads)),
      counter(682, 0, ofProcess((process) => (process.pid === IDLE_PID ? 0 : 8))),
      counter(684, -4, ({ uptime }) => uptime),
      counter(784, -1, (machine, instance) => (instance === TOTAL ? 0 : ofProcess((process) => process.displayPid)(machine, instance))),
      counter(56, -4, ofProcess((process) => process.pagedPoolKo * 1024)),
      counter(58, -3, ofProcess((process) => process.nonPagedPoolKo * 1024)),
      counter(952, 0, ofProcess((process) => process.handles)),
      counter(1412, 0, rateOf((process) => process.ioReads)),
      counter(1414, 0, rateOf((process) => process.ioWrites)),
      counter(1418, 0, rateOf((process) => process.ioOther)),
      counter(1420, -3, rateOf((process) => process.ioReadBytes)),
      counter(1422, -3, rateOf((process) => process.ioWriteBytes)),
      counter(1426, -3, rateOf((process) => process.ioOtherBytes)),
    ],
    ({ metrics }) => [TOTAL, ...processInstances(metrics).keys()]
  ),
  object(234, DISK_COUNTERS, () => [TOTAL, '0 C:']),
  object(
    236,
    [
      counter(408, 0, () => (DRIVE?.freeBytes && DRIVE.totalBytes ? (DRIVE.freeBytes / DRIVE.totalBytes) * 100 : 0)),
      counter(410, -3, () => Math.floor((DRIVE?.freeBytes ?? 0) / MEGABYTE)),
      ...DISK_COUNTERS,
    ],
    () => [TOTAL, 'C:']
  ),
  object(
    238,
    [
      counter(6, 0, cpu(1)),
      counter(142, 0, cpu(1 - KERNEL)),
      counter(144, 0, cpu(KERNEL)),
      counter(148, -2, ({ metrics, tick, network }) => 100 + metrics.cpuUsage * 2 + network * 9 + jitter(13, tick) * 30),
      counter(696, 0, cpu(0.03)),
      counter(698, 0, cpu(0.05)),
    ],
    () => [TOTAL, '0']
  ),
  object(260, [
    counter(248, 0, ({ metrics }) => metrics.processCount),
    counter(250, -1, ({ metrics }) => metrics.totalThreads),
    counter(252, -2, ({ metrics }) => Math.round(metrics.totalHandles * 0.32)),
    counter(254, -1, ({ metrics }) => Math.round(metrics.totalHandles * 0.05)),
    counter(256, -1, ({ metrics }) => Math.round(metrics.totalHandles * 0.06)),
    counter(258, -2, ({ metrics }) => Math.round(metrics.totalHandles * 0.11)),
  ]),
  object(
    510,
    [
      wire(388, -4, (bytes) => bytes),
      wire(400, 0, (bytes) => bytes / PACKET),
      wire(266, 0, (bytes) => (bytes * (1 - SENT_SHARE)) / PACKET),
      wire(452, 0, (bytes) => (bytes * SENT_SHARE) / PACKET),
      counter(520, -6, (_, instance) => (instance === CARD ? LINK_BYTES * 8 : 10_000_000)),
      wire(264, -4, (bytes) => bytes * (1 - SENT_SHARE)),
      wire(506, -4, (bytes) => bytes * SENT_SHARE),
      counter(530, 0, () => 0),
      counter(542, 0, () => 0),
      counter(544, 1, () => 0),
    ],
    () => [CARD, 'MS TCP Loopback interface']
  ),
  object(
    700,
    [
      counter(702, 0, ({ metrics }) => (metrics.commitTotalKo / metrics.commitLimitKo) * 22),
      counter(704, 0, ({ metrics }) => Math.ceil((metrics.commitTotalKo / metrics.commitLimitKo) * 22) + 1),
    ],
    () => [TOTAL, '\\??\\C:\\pagefile.sys']
  ),
];

export const findObject = (id: number): PerfObject | undefined => PERF_OBJECTS.find((entry) => entry.id === id);
export const findCounter = (objectId: number, id: number): CounterType | undefined => findObject(objectId)?.counters.find((entry) => entry.id === id);
