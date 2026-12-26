import type { NativeProgram } from '@/apps/Shareware/native';
import { centered } from '@/apps/Shareware/windows';
import { useBalloonStore } from '@/common/stores/balloonStore';
import { useDisplayStore } from '@/common/stores/displayStore';
import { useFsStore } from '@/common/fs';
import { useTaskbarStore } from '@/common/stores/taskbarStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { TrayIcon } from '@/components/organisms/Taskbar/TrayIcon';
import i18n from '@/i18n';
import { ALERT_WALLPAPER } from '../catalog';
import { TitanWindow } from '../TitanWindow';

const FIRST_MS = 2500;
/** Refermé, il revient. */
const BACK_MS = 45_000;
const BALLOON_MS = 60_000;

/** Faux antivirus : il trouve toujours 847 menaces, et ne les enlève que contre 49,90 €. */
const titan: NativeProgram = {
  staysInTray: true,
  start: ({ pid, name, icon }) => {
    const windowId = `${pid}_main`;
    let timer = 0;
    const later = (delay: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(show, delay);
    };
    const show = () => {
      window.clearTimeout(timer);
      const { windows, openWindow, updateWindow, restoreWindow } = useWindowsStore.getState();
      if (windows.some(({ id }) => id === windowId)) {
        restoreWindow(windowId);
        return;
      }
      openWindow(windowId, pid, name, <TitanWindow windowId={windowId} icon={icon} />, <img src={icon} alt="" />, {
        ...centered({ width: 480, height: 366 }),
        fixedSize: true,
        buttons: { minimize: { visible: true, enabled: true }, maximize: { visible: true, enabled: false } },
      });
      updateWindow(windowId, {
        beforeClose: () => {
          later(BACK_MS);
          return true;
        },
      });
    };
    const alarm = () =>
      useBalloonStore.getState().show({ anchor: 'titan', title: i18n.t('Junk:titan.balloon.title'), text: i18n.t('Junk:titan.balloon.text'), icon: 'error', onClick: show });

    // Le fond d'écran rouge revient avec lui.
    if (useFsStore.getState().exists(ALERT_WALLPAPER)) useDisplayStore.getState().change({ wallpaper: ALERT_WALLPAPER, position: 'stretch' });
    useTaskbarStore.getState().addToolIcon(pid, <TrayIcon id="titan" icon={icon} title={i18n.t('Junk:titan.tray')} onOpen={show} />);
    later(FIRST_MS);
    const balloon = window.setInterval(alarm, BALLOON_MS);
    return {
      show,
      stop: () => {
        window.clearTimeout(timer);
        window.clearInterval(balloon);
        useBalloonStore.getState().dismiss('titan');
        useTaskbarStore.getState().removeToolIcon(pid);
      },
    };
  },
};

export default titan;
