import { useWindowsStore } from '@/common/stores/windowsStore';
import { WindowInfo } from '@/common/types/window';
import { Arrangement } from '@/common/utils/arrangeWindows';
import { useTaskManagerStore } from '../stores/taskManagerStore';

/**
 * Commandes du menu Fenêtres et du menu contextuel des applications. Comme sous
 * Windows, elles visent la tâche choisie, ou toutes s'il n'y en a pas.
 */
export const taskCommands = (taskManagerWindowId: string) => {
  const store = useWindowsStore.getState;
  const targets = (): WindowInfo[] => {
    const { selectedTaskId } = useTaskManagerStore.getState();
    const tasks = store().windows.filter(({ id }) => id !== taskManagerWindowId);
    const selected = tasks.filter(({ id }) => id === selectedTaskId);
    return selected.length > 0 ? selected : tasks;
  };
  return {
    arrange: (arrangement: Arrangement) => store().arrange(arrangement),
    minimize: () => targets().forEach(({ id, buttons }) => buttons?.minimize?.enabled && store().toggleMinimizeWindow(id, true)),
    maximize: () =>
      targets().forEach(({ id, isMaximized, fixedSize, buttons }) => {
        if (isMaximized || fixedSize || !buttons?.maximize?.enabled) return;
        store().restoreWindow(id);
        store().toggleMaximizeWindow(id);
      }),
    /** Devant les autres fenêtres, mais le Gestionnaire des tâches reste actif. */
    bringToFront: () => {
      targets().forEach(({ id }) => store().restoreWindow(id));
      store().bringToFront(taskManagerWindowId);
    },
    switchTo: (id: string) => {
      if (useTaskManagerStore.getState().options.minimizeOnUse) store().toggleMinimizeWindow(taskManagerWindowId, true);
      store().restoreWindow(id);
    },
  };
};
