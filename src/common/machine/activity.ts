/**
 * Ce que la simulation fait travailler. Le disque virtuel, les programmes et les
 * outils le signalent ici d'une ligne ; `engine.ts` en fait du bruit si la page a
 * le droit d'en faire. Ce fichier ne dépend de rien : tout le monde peut l'importer.
 */
import { programSeconds, readSeconds } from './disk';

/** Travaux de fond : densité du grattement, et charge du processeur. */
export const WORKS = {
  boot: { effort: 0.8, load: 0.5 },
  session: { effort: 0.85, load: 0.6 },
  setup: { effort: 0.6, load: 0.5 },
  shutdown: { effort: 0.55, load: 0.3 },
  memoryDump: { effort: 1, load: 0.8 },
  defrag: { effort: 0.9, load: 0.6 },
  analysis: { effort: 0.6, load: 0.3 },
  search: { effort: 0.8, load: 0.5 },
  copy: { effort: 0.65, load: 0.2 },
} as const;
export type Work = keyof typeof WORKS;

interface Ear {
  /** Le disque dur a tant de secondes de travail en plus. */
  disk: (seconds: number) => void;
  /** Quelqu'un lit la disquette. */
  floppy: () => void;
  /** Un travail de fond commence ou s'arrête. */
  work: () => void;
}

let ear: Ear | null = null;
export const listen = (listener: Ear): void => {
  ear = listener;
};

/** Ce que Windows garde en mémoire : relire un fichier ne fait plus de bruit. */
const cached = new Set<string>();
export const forgetCache = (): void => cached.clear();

const isNew = (key: string): boolean => {
  if (cached.has(key)) return false;
  cached.add(key);
  return true;
};

/** Un dossier ou un fichier vient d'être lu. */
export const noteRead = (path: string, bytes = 0): void => {
  const drive = path.slice(0, 2).toUpperCase();
  if (drive === 'A:') ear?.floppy();
  else if (drive === 'C:' && isNew(path.toLowerCase())) ear?.disk(readSeconds(bytes));
};

/** Le disque vient d'être modifié. */
export const noteWrite = (): void => ear?.disk(0.22);

export const noteProgram = (id: string): void => ear?.disk(programSeconds(id, !isNew(`program:${id}`)));

const works = new Set<{ work: Work }>();

/** Un long travail commence ; la fonction rendue l'arrête. S'emploie tel quel dans un `useEffect`. */
export const startWork = (work: Work): (() => void) => {
  const entry = { work };
  works.add(entry);
  ear?.work();
  return () => {
    if (works.delete(entry)) ear?.work();
  };
};

/** Le plus exigeant des travaux en cours. */
export const currentWork = (): { effort: number; load: number } =>
  [...works].reduce(
    (most, { work }) => ({ effort: Math.max(most.effort, WORKS[work].effort), load: Math.max(most.load, WORKS[work].load) }),
    { effort: 0, load: 0 }
  );
