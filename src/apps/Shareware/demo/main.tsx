import { useLayersStore } from '@/common/stores/layersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { FIXED_WINDOW } from '@/apps/singleWindowApp';
import type { NativeProgram } from '../native';
import type { DemoSetting } from '../settings';
import { sharewareText } from '../texts';
import { centered, endsWith } from '../windows';
import { Config } from './Config';
import { Screen } from './Screen';

const CONFIG_SIZE = { width: 372, height: 344 };
const WINDOW_SIZE = { width: 648, height: 512 };

/** Gratin (`demo64k.exe`) : une boîte de réglages, puis l'écran entier, ou une fenêtre. */
const demo: NativeProgram = {
  staysInTray: true,
  start: ({ pid, name, icon, quit, begins }) => {
    const configId = `${pid}_reglages`;
    const windowId = `${pid}_ecran`;
    const { show, hide } = useLayersStore.getState();
    const { openWindow, closeWindow, bringToFront } = useWindowsStore.getState();
    const picture = <img src={icon} alt="" />;
    const clear = () => {
      hide(windowId);
      closeWindow(windowId);
    };
    const configure = (hasNoCard: boolean) => {
      openWindow(configId, pid, sharewareText('demo.config.title'), <Config windowId={configId} hasNoCard={hasNoCard} onStart={run} onQuit={quit} />, picture, { ...FIXED_WINDOW, ...centered(CONFIG_SIZE) });
      endsWith(configId, quit);
    };
    const fail = () => {
      configure(true);
      clear();
    };
    const run = (setting: DemoSetting) => {
      if (setting.isFull) show(windowId, <Screen setting={setting} onBegin={begins} onEnd={quit} onFail={fail} />);
      else {
        openWindow(windowId, pid, name, <Screen setting={setting} windowId={windowId} onBegin={begins} onEnd={quit} onFail={fail} />, picture, centered(WINDOW_SIZE));
        endsWith(windowId, quit);
      }
      closeWindow(configId);
    };
    configure(false);
    return {
      stop: () => {
        clear();
        closeWindow(configId);
      },
      show: () => [configId, windowId].forEach(bringToFront),
    };
  },
};

export default demo;
