/** File d'attente des imprimantes : les documents y avancent page par page, puis disparaissent. */
import { create } from 'zustand';
import { usePrintersStore } from '@/common/stores/printersStore';
import { serviceState } from '@/common/stores/servicesStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { tried } from '@/common/tips/triedStore';
import { systemNow } from '@/common/utils/systemClock';

export interface PrintJob {
  id: number;
  printerId: string;
  document: string;
  owner: string;
  pages: number;
  printed: number;
  /** Taille envoyée à l'imprimante, en octets. */
  size: number;
  submitted: number;
  isPaused: boolean;
}

interface PrintJobsState {
  jobs: PrintJob[];
}

export const usePrintJobs = create<PrintJobsState>(() => ({ jobs: [] }));

/** Une feuille toutes les deux secondes : une imprimante rapide de l'époque. */
export const PAGE_MS = 2000;
let timer: ReturnType<typeof setInterval> | null = null;
let lastId = 0;

const setJobs = (update: (jobs: PrintJob[]) => PrintJob[]): void => usePrintJobs.setState(({ jobs }) => ({ jobs: update(jobs) }));

/** Document que l'imprimante traite : le premier qui n'est pas suspendu. */
export const activeJob = (jobs: PrintJob[], printerId: string): PrintJob | undefined => jobs.find((job) => job.printerId === printerId && !job.isPaused);

/** Sort une page de chaque imprimante en marche. */
export const printPages = (): void => {
  if (!serviceState('Spooler').isRunning) return;
  const { printers } = usePrintersStore.getState().settings;
  setJobs((jobs) => {
    const active = new Set(printers.filter(({ isPaused }) => !isPaused).map(({ id }) => activeJob(jobs, id)?.id));
    return jobs
      .map((job) => (active.has(job.id) ? { ...job, printed: job.printed + 1 } : job))
      // Une imprimante supprimée emporte ses documents.
      .filter((job) => job.printed <= job.pages && printers.some(({ id }) => id === job.printerId));
  });
  if (usePrintJobs.getState().jobs.length === 0 && timer !== null) {
    clearInterval(timer);
    timer = null;
  }
};

/** Envoie un document ; faux si le spouleur d'impression est arrêté. */
export const submitJob = (job: Pick<PrintJob, 'printerId' | 'document' | 'pages' | 'size'>): boolean => {
  if (!serviceState('Spooler').isRunning) return false;
  const { users, currentUserId } = useUsersStore.getState();
  const owner = users.find(({ id }) => id === currentUserId)?.name ?? '';
  setJobs((jobs) => [...jobs, { ...job, id: ++lastId, owner, printed: 0, submitted: systemNow(), isPaused: false }]);
  timer ??= setInterval(printPages, PAGE_MS);
  tried('file-d-attente-impression');
  return true;
};

export const cancelJobs = (matches: (job: PrintJob) => boolean): void => setJobs((jobs) => jobs.filter((job) => !matches(job)));
export const changeJob = (id: number, changes: Partial<Pick<PrintJob, 'isPaused' | 'printed'>>): void =>
  setJobs((jobs) => jobs.map((job) => (job.id === id ? { ...job, ...changes } : job)));
