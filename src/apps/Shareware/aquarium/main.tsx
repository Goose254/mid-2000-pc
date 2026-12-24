import { useWindowsStore } from '@/common/stores/windowsStore';
import type { NativeProgram } from '../native';
import { centered } from '../windows';
import { TankWindow } from './TankWindow';

const WINDOW_SIZE = { width: 720, height: 548 };

/** Aquarium (`aquarium.exe`) : un bac dans une fenêtre, ou en écran de veille. */
const aquarium: NativeProgram = {
  start: ({ pid, name, icon }) => {
    const windowId = `${pid}_bac`;
    const { openWindow, closeWindow, bringToFront } = useWindowsStore.getState();
    openWindow(windowId, pid, name, <TankWindow windowId={windowId} />, <img src={icon} alt="" />, centered(WINDOW_SIZE));
    return { stop: () => closeWindow(windowId), show: () => bringToFront(windowId) };
  },
};

export default aquarium;
