import type { NativeProgram } from '@/apps/Shareware/native';
import { endsWith } from '@/apps/Shareware/windows';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWorkArea } from '@/common/utils/workArea';
import { Timer } from '@/kevin/components/Timer';

const size = { width: 206, height: 158 };

/** Le chrono de Kévin, dans un coin de l'écran. Le fermer ne retarde pas son père. */
const papa: NativeProgram = {
  start: ({ pid, name, icon, quit }) => {
    const windowId = `${pid}_main`;
    const area = getWorkArea();
    const { openWindow, updateWindow, restoreWindow } = useWindowsStore.getState();
    openWindow(windowId, pid, name, <Timer />, <img src={icon} alt="" />, {
      size,
      position: { x: Math.max(0, area.width - size.width - 14), y: 14 },
      fixedSize: true,
      buttons: { minimize: { visible: true, enabled: true }, maximize: { visible: true, enabled: false } },
    });
    updateWindow(windowId, { alwaysOnTop: true });
    endsWith(windowId, quit);
    return { stop: () => undefined, show: () => restoreWindow(windowId) };
  },
};

export default papa;
