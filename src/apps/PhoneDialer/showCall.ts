import { createElement } from 'react';

import i18n from '@/i18n';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';
import { getWorkArea } from '@/common/utils/workArea';
import TrayActive from '@/assets/phone-dialer/tray-active.png';
import { CallWindow } from './components/CallWindow';
import { CALL_SIZE } from './callSize';
import { useDialerStore } from './settings';

const MARGIN = 8;

export const callWindowId = (pid: string): string => getWindowIdForInstance(pid, 'call');

/** Ouvre la fenêtre de l'appel en haut de l'écran, du côté choisi dans le menu Fenêtre. */
export const showCall = (pid: string): void => {
  const id = callWindowId(pid);
  const { openWindow, updateWindow } = useWindowsStore.getState();
  const { callOnTop, callSide } = useDialerStore.getState().settings;
  openWindow(id, pid, i18n.t('tray.active', { ns: 'PhoneDialer' }), createElement(CallWindow, { windowId: id }), createElement('img', { src: TrayActive, alt: '' }), {
    size: CALL_SIZE,
    fixedSize: true,
    taskbarButton: false,
    buttons: { minimize: { visible: false, enabled: false }, maximize: { visible: false, enabled: false } },
  });
  updateWindow(id, {
    alwaysOnTop: callOnTop,
    position: { x: callSide === 'left' ? MARGIN : Math.max(0, getWorkArea().width - CALL_SIZE.width - MARGIN), y: MARGIN },
  });
};
