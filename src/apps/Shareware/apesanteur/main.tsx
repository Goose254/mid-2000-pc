import { useWindowsStore } from '@/common/stores/windowsStore';
import { FIXED_WINDOW } from '@/apps/singleWindowApp';
import type { NativeProgram } from '../native';
import { centered } from '../windows';
import { Cockpit } from './Cockpit';
import { Flight } from './flight';

const WINDOW_SIZE = { width: 372, height: 254 };

/** Apesanteur (`apesanteur.exe`) : les fenêtres et les icônes se décrochent. */
const apesanteur: NativeProgram = {
  start: ({ pid, name, icon, quit }) => {
    const windowId = `${pid}_poste`;
    const { openWindow, closeWindow, bringToFront } = useWindowsStore.getState();
    const flight = new Flight();
    openWindow(windowId, pid, name, <Cockpit flight={flight} onLand={quit} />, <img src={icon} alt="" />, { ...FIXED_WINDOW, ...centered(WINDOW_SIZE) });
    return {
      stop: () => {
        flight.stop();
        closeWindow(windowId);
      },
      show: () => bringToFront(windowId),
    };
  },
};

export default apesanteur;
