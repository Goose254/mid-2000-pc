import { FS_STORAGE_KEY, useFsStore } from '@/common/fs';
import { serviceState } from '@/common/stores/servicesStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { readStored } from '@/common/utils/storage';
import { systemNow } from '@/common/utils/systemClock';
import { applySnapshot, PointKind, PREFIX, RenamedItem, RestorePoint, Settings, Snapshot, surplus, takeSnapshot } from './restore';

/** Restauration faite : ce qu'il faut pour en rendre compte, et pour l'annuler. */
export interface DoneRestore {
  /** Point remis en place. */
  time: number;
  name: string;
  isUndo: boolean;
  renamed: RenamedItem[];
  hasFailed?: boolean;
}

interface RestoreState {
  points: RestorePoint[];
  lastId: number;
  /** Dernière restauration annulable, et le point pris juste avant elle. */
  undo: { pointId: number; time: number; name: string } | null;
  /** Résultat à montrer à la prochaine ouverture de session. */
  result: DoneRestore | null;
}

export const useRestoreStore = createSettingsStore<RestoreState>(`${PREFIX}restore-v1`, { points: [], lastId: 0, undo: null, result: null });

const pointKey = (id: number): string => `${PREFIX}restore-point-${id}`;

export const isRestoreOn = (): boolean => serviceState('srservice').startup !== 'disabled';

const erase = (points: RestorePoint[]): void => {
  const { settings, change } = useRestoreStore.getState();
  points.forEach(({ id }) => window.localStorage.removeItem(pointKey(id)));
  const kept = settings.points.filter((point) => !points.includes(point));
  change({ points: kept, undo: kept.some(({ id }) => id === settings.undo?.pointId) ? settings.undo : null });
};

/** Désactiver la Restauration du système efface tous ses points. */
export const eraseAllPoints = (): void => erase(useRestoreStore.getState().settings.points);

/**
 * Prend un point ; les plus anciens laissent leur place, sauf `protectedId`, qu'on
 * s'apprête à restaurer. Rend `null` si le stockage est plein malgré tout.
 */
export const createPoint = (kind: PointKind, name?: string, protectedId?: number): RestorePoint | null => {
  const id = useRestoreStore.getState().settings.lastId + 1;
  const point: RestorePoint = { id, time: systemNow(), kind, name };
  const data = JSON.stringify(takeSnapshot({ ...window.localStorage }, useFsStore.getState().root));
  /** Efface les plus anciens pour en garder `limit` ; faux s'il n'y a rien à effacer. */
  const keepOnly = (limit: number): boolean => {
    const old = surplus(useRestoreStore.getState().settings.points, limit).filter((other) => other.id !== protectedId);
    erase(old);
    return old.length > 0;
  };
  // Un point par « pour cent » du disque réservé dans Propriétés système.
  keepOnly(useSystemSettingsStore.getState().settings.restoreShare - 1);
  for (;;) {
    const { settings, change } = useRestoreStore.getState();
    try {
      window.localStorage.setItem(pointKey(id), data);
      change({ lastId: id, points: [...settings.points, point] });
      return point;
    } catch {
      if (!keepOnly(settings.points.length - 1)) return null;
    }
  }
};

/**
 * Remet un point en place dans le stockage, une fois la session fermée. Les
 * programmes gardent leurs réglages en mémoire : la page doit être rechargée
 * aussitôt, avant que l'un d'eux ne les réécrive.
 */
export const applyPoint = (id: number, target: Pick<DoneRestore, 'time' | 'name'>, before: RestorePoint | null): void => {
  const { change } = useRestoreStore.getState();
  const isUndo = before === null;
  const snapshot = readStored(pointKey(id)) as Snapshot | null;
  const disk = readStored(FS_STORAGE_KEY) as { root: Snapshot['files'] } | null;
  if (!snapshot || !disk) {
    change({ result: { ...target, isUndo, renamed: [], hasFailed: true } });
    return;
  }
  const stored: Settings = { ...window.localStorage };
  const { files, settings, removed, renamed } = applySnapshot(snapshot, stored, disk.root);
  try {
    removed.forEach((key) => window.localStorage.removeItem(key));
    Object.entries(settings).forEach(([key, value]) => window.localStorage.setItem(key, value));
    window.localStorage.setItem(FS_STORAGE_KEY, JSON.stringify({ ...disk, root: files }));
    change({ undo: before && { ...target, pointId: before.id }, result: { ...target, isUndo, renamed } });
  } catch {
    // Plus de place : tout redevient comme avant, et la page de résultat le dit.
    Object.keys(settings).forEach((key) => window.localStorage.removeItem(key));
    Object.entries(stored).forEach(([key, value]) => window.localStorage.setItem(key, value));
    change({ result: { ...target, isUndo, renamed: [], hasFailed: true } });
  }
};
