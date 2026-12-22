import { useAppsStore } from '@/common/stores/appsStore';
import { useServicesStore } from '@/common/stores/servicesStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { systemNow } from '@/common/utils/systemClock';
import { createPoint, eraseAllPoints, isRestoreOn, useRestoreStore } from './restoreStore';

const DAY = 86_400_000;
/** Windows attend d'être tranquille pour prendre son point de vérification. */
const IDLE_MS = 20_000;

/**
 * Part du Bureau que tient le service « Restauration du système » : le point de
 * vérification quotidien, le résultat d'une restauration au redémarrage, et
 * l'effacement des points quand on le désactive. Rend de quoi l'arrêter.
 */
export const startSystemRestore = (): (() => void) => {
  if (useRestoreStore.getState().settings.result) useAppsStore.getState().launchApp('rstrui.exe');

  const checkpoint = window.setTimeout(() => {
    const { points } = useRestoreStore.getState().settings;
    const isRecent = points.some(({ time }) => Math.abs(systemNow() - time) < DAY);
    if (isRestoreOn() && !useSystemStore.getState().isSafeMode && !isRecent) createPoint('checkpoint');
  }, IDLE_MS);

  const eraseWhenOff = () => {
    if (!isRestoreOn() && useRestoreStore.getState().settings.points.length > 0) eraseAllPoints();
  };
  eraseWhenOff();
  const unsubscribe = useServicesStore.subscribe(eraseWhenOff);
  return () => {
    window.clearTimeout(checkpoint);
    unsubscribe();
  };
};
