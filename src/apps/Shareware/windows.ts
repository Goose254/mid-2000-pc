import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWorkArea } from '@/common/utils/workArea';

/** Fermer cette fenêtre met fin au programme, même s'il vit sur le Bureau. */
export const endsWith = (windowId: string, quit: () => void): void =>
  useWindowsStore.getState().updateWindow(windowId, {
    beforeClose: () => {
      queueMicrotask(quit);
      return true;
    },
  });

/** Place d'une fenêtre au milieu de l'écran. */
export const centered = (size: { width: number; height: number }) => {
  const { width, height } = getWorkArea();
  return { size, position: { x: Math.round((width - size.width) / 2), y: Math.max(0, Math.round((height - size.height) / 2)) } };
};
