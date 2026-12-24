/** Les publicités de la page : des fenêtres d'Internet Explorer comme les autres. */
import { createElement } from 'react';

import { openPopupWindow } from '@/apps/InternetExplorer/popupWindow';
import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWorkArea } from '@/common/utils/workArea';
import { continuesChain, POPUP_KINDS, PopupKind, STORM } from '../../engine/popups';
import { answerAd, dismissAlert, useHomePageStore } from '../../store';
import { gameText } from '../../texts';
import { Ad } from './Ad';

const SIZES: Record<PopupKind, [width: number, height: number]> = {
  million: [430, 330], frontpage: [460, 290], buzz: [380, 330], duck: [480, 240], chain: [270, 220], storm: [230, 180], alert: [440, 280],
};
/** Le temps que la fermeture d'un maillon en ouvre un autre. */
const CHAIN_DELAY = 350;

const isOpen = (pid: string): boolean => useAppsStore.getState().instances.some((instance) => instance.pid === pid);

const anywhere = (width: number, height: number): { x: number; y: number } => {
  const area = getWorkArea();
  return { x: Math.round(Math.random() * Math.max(0, area.width - width)), y: Math.round(Math.random() * Math.max(0, area.height - height)) };
};

const openAd = (pid: string, kind: PopupKind, link: number): void => {
  if (!isOpen(pid)) return;
  const [width, height] = SIZES[kind];
  const followChain = () => {
    if (!continuesChain(useHomePageStore.getState().rates, link, Math.random())) return;
    window.setTimeout(() => openAd(pid, kind, link + 1), CHAIN_DELAY);
  };
  const take = () => {
    answerAd(kind, link);
    if (kind === 'chain') followChain();
  };
  openPopupWindow({
    pid,
    title: gameText(`popup.${kind}.title`),
    position: anywhere(width, height),
    size: { width, height },
    content: (windowId) =>
      createElement(Ad, {
        windowId,
        kind,
        link,
        onTake: () => {
          take();
          useWindowsStore.getState().closeWindow(windowId);
        },
      }),
    // Fermer un maillon, c'est le prendre ; fermer la fausse alerte, c'est ne pas la croire.
    onDismiss: kind === 'chain' ? take : kind === 'alert' ? dismissAlert : undefined,
  });
};

export const openAds = (pid: string, kind: PopupKind): void => {
  if (!POPUP_KINDS.includes(kind)) return;
  if (kind !== 'storm') openAd(pid, kind, 0);
  else for (let rank = 0; rank < STORM.count; rank += 1) window.setTimeout(() => openAd(pid, kind, rank), rank * STORM.gap * 1000);
};
