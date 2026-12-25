import { useWindowsStore } from '@/common/stores/windowsStore';
import { FIXED_WINDOW } from '@/apps/singleWindowApp';
import type { NativeProgram } from '../native';
import { centered, endsWith } from '../windows';
import { Writer } from './Writer';

const WINDOW_SIZE = { width: 420, height: 300 };

/** La disquette de Julien (`disquette.exe`) : l'outil qui l'écrit. Le système, lui, démarre à la place de Windows (`Kolibri.tsx`). */
const disquette: NativeProgram = {
  isUnlimited: true,
  start: ({ pid, name, icon, quit }) => {
    const windowId = `${pid}_main`;
    const { openWindow, closeWindow, bringToFront } = useWindowsStore.getState();
    openWindow(windowId, pid, name, <Writer windowId={windowId} name={name} onQuit={quit} />, <img src={icon} alt="" />, { ...FIXED_WINDOW, ...centered(WINDOW_SIZE) });
    endsWith(windowId, quit);
    return { stop: () => closeWindow(windowId), show: () => bringToFront(windowId) };
  },
};

export default disquette;
