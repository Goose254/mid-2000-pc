import { createElement } from 'react';

import { openPopupWindow } from '@/apps/InternetExplorer/popupWindow';
import type { NativeProgram } from '@/apps/Shareware/native';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWorkArea } from '@/common/utils/workArea';
import i18n from '@/i18n';
import { Ad } from '../Ad';
import { ADS } from '../ads';

const FIRST_MS = 5000;
const EVERY_MS = 22_000;
/** Au-delà, elles attendent qu'on en ferme une. */
const MOST = 4;

/** « Confort Web » : une fenêtre publicitaire, puis une autre, sans qu'aucun site soit ouvert. */
const promo: NativeProgram = {
  staysInTray: true,
  start: ({ pid }) => {
    let count = 0;
    let timer = 0;
    const open = () => {
      const { windows } = useWindowsStore.getState();
      if (windows.filter(({ appPid }) => appPid === pid).length < MOST) {
        const { id, width, height } = ADS[count % ADS.length];
        const area = getWorkArea();
        // Elles se décalent, comme lancées à la volée : jamais deux au même endroit.
        const place = (room: number, step: number) => Math.round(Math.max(0, room) * ((count * step + 0.15) % 1));
        openPopupWindow({
          pid,
          title: i18n.t(`Junk:ad.${id}.title`),
          position: { x: place(area.width - width, 0.381), y: place(area.height - height, 0.618) },
          size: { width, height },
          content: (windowId) => createElement(Ad, { windowId, kind: id }),
        });
        count += 1;
      }
      timer = window.setTimeout(open, EVERY_MS);
    };
    timer = window.setTimeout(open, FIRST_MS);
    return { stop: () => window.clearTimeout(timer) };
  },
};

export default promo;
