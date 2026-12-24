import React from 'react';

import HtmlIcon from '@/assets/icons/html-file.svg';
import type { WindowInfo } from '@/common/types/window';
import { useWindowsStore } from '@/common/stores/windowsStore';

/** Repère, dans l'identifiant d'une fenêtre, de celles qu'une page a ouvertes sans qu'on les demande. */
export const POPUP_WINDOW = '_popup-';

interface PopupWindow {
  /** Instance d'Internet Explorer dont la page l'ouvre. */
  pid: string;
  title: string;
  content: (windowId: string) => React.ReactNode;
  position: WindowInfo['position'];
  size: WindowInfo['size'];
  /** Appelé quand on ferme la fenêtre par sa croix ou par la barre des tâches. */
  onDismiss?: () => void;
}

let count = 0;

/** Petite fenêtre sans barre d'outils. Elle passe devant sans prendre la main à ce qu'on fait. */
export const openPopupWindow = ({ pid, title, content, position, size, onDismiss }: PopupWindow): string => {
  const id = `${pid}${POPUP_WINDOW}${++count}`;
  const { windows, openWindow, updateWindow } = useWindowsStore.getState();
  const active = windows.find(({ isActive }) => isActive);
  openWindow(id, pid, `${title} - Microsoft Internet Explorer`, content(id), <img src={HtmlIcon} alt="" />, {
    position,
    size,
    fixedSize: true,
    buttons: { maximize: { visible: true, enabled: false } },
  });
  updateWindow(id, {
    position,
    size,
    isActive: !active,
    beforeClose: () => {
      onDismiss?.();
      return true;
    },
  });
  if (active) updateWindow(active.id, { isActive: true });
  return id;
};
