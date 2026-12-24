import { flushFs, useFsStore } from '@/common/fs';
import { machineStorage } from '@/common/network/machine';
import { serviceState } from '@/common/stores/servicesStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { tried } from '@/common/tips/triedStore';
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
  points.forEach(({ id }) => machineStorage.removeItem(pointKey(id)));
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
  const data = JSON.stringify(takeSnapshot(machineStorage.entries(), useFsStore.getState().root));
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
      machineStorage.setItem(pointKey(id), data);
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
 * sitôt la promesse tenue, avant que l'un d'eux ne les réécrive.
 */
export const applyPoint = async (id: number, target: Pick<DoneRestore, 'time' | 'name'>, before: RestorePoint | null): Promise<void> => {
  const { change } = useRestoreStore.getState();
  const isUndo = before === null;
  const snapshot = readStored(pointKey(id)) as Snapshot | null;
  if (!snapshot) {
    change({ result: { ...target, isUndo, renamed: [], hasFailed: true } });
    return;
  }
  const stored: Settings = machineStorage.entries();
  const { root, replaceRoot } = useFsStore.getState();
  const { files, settings, removed, renamed } = applySnapshot(snapshot, stored, root);
  try {
    removed.forEach((key) => machineStorage.removeItem(key));
    Object.entries(settings).forEach(([key, value]) => machineStorage.setItem(key, value));
    replaceRoot(files, true);
    if (!(await flushFs())) throw new Error('Disque plein');
    change({ undo: before && { ...target, pointId: before.id }, result: { ...target, isUndo, renamed } });
    tried('restauration-systeme');
  } catch {
    // Plus de place : tout redevient comme avant, et la page de résultat le dit.
    replaceRoot(root, true);
    Object.keys(settings).forEach((key) => machineStorage.removeItem(key));
    Object.entries(stored).forEach(([key, value]) => machineStorage.setItem(key, value));
    change({ result: { ...target, isUndo, renamed: [], hasFailed: true } });
  }
};
