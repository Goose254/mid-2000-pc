import { useCallback, useEffect, useRef, useState } from 'react';

import { playSound } from '@/common/sound/playSound';
import { blocksPopup, isAllowedSite, siteOf } from './popupBlocker';
import { useWebOptions } from './webOptions';

/** Endroit d'où s'ouvre le menu du bloqueur. */
interface BlockerMenu {
  x: number;
  y: number;
  from: 'bar' | 'icon';
}

/** Fenêtres intempestives de la page affichée : les ouvrir, ou les retenir et le dire. */
export const usePopups = (url: string) => {
  const site = siteOf(url);
  const { settings: options, change } = useWebOptions();
  /** Sites autorisés jusqu'à la fermeture de cette fenêtre. */
  const [temporary, setTemporary] = useState<string[]>([]);
  const [notice, setNotice] = useState<'blocked' | 'allowed' | null>(null);
  const [isBarOpen, setIsBarOpen] = useState(false);
  const [menu, setMenu] = useState<BlockerMenu | null>(null);
  const [dialog, setDialog] = useState<'allow' | 'settings' | null>(null);
  /** Ouvre la dernière fenêtre retenue. */
  const heldRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    heldRef.current = null;
    setNotice(null);
  }, [site]);

  const request = useCallback(
    (open: () => void) => {
      const { settings } = useWebOptions.getState();
      if (!blocksPopup(settings, url, temporary)) {
        open();
        return;
      }
      const isFirst = heldRef.current === null;
      heldRef.current = open;
      setNotice('blocked');
      // Une page qui insiste ne rouvre pas la barre à chaque fois.
      if (!isFirst) return;
      setIsBarOpen(settings.showsPopupBar);
      if (settings.playsPopupSound) playSound('popupBlocked');
    },
    [url, temporary]
  );

  // Dès que plus rien ne la retient, la fenêtre bloquée s'ouvre.
  useEffect(() => {
    const open = heldRef.current;
    if (!open || blocksPopup(options, url, temporary)) return;
    heldRef.current = null;
    setNotice(isAllowedSite(site, temporary) && !isAllowedSite(site, options.popupSites) ? 'allowed' : null);
    open();
  }, [options, url, site, temporary]);

  return {
    site,
    notice,
    isBarOpen,
    menu,
    setMenu,
    dialog,
    setDialog,
    request,
    /** Ctrl et un clic, dans la page ou sur « Actualiser » : la fenêtre retenue s'ouvre, pour cette fois. */
    override: ({ ctrlKey }: { ctrlKey: boolean }) => {
      const open = heldRef.current;
      if (!open || !ctrlKey) return;
      heldRef.current = null;
      setNotice(null);
      open();
    },
    closeBar: () => setIsBarOpen(false),
    allowOnce: () => setTemporary([...temporary, site]),
    allowSite: () => {
      change({ popupSites: [...options.popupSites, site] });
      setNotice(null);
    },
    blockSite: () => {
      setTemporary(temporary.filter((allowed) => !isAllowedSite(site, [allowed])));
      setNotice(null);
    },
  };
};

export type Popups = ReturnType<typeof usePopups>;
