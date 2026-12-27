import React, { useMemo, useState } from 'react';
import { PaneHeader } from '@/components/atoms/PaneHeader/PaneHeader';
import { useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

import HtmlIcon from '@/assets/icons/html-file.svg';
import ClockIcon from '@/assets/icons/clock.svg';
import FolderIcon from '@/assets/icons/favorites.svg';
import { useFsStore } from '@/common/fs';
import { tried } from '@/common/tips/triedStore';
import { systemNow } from '@/common/utils/systemClock';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { Favorite, listFavorites } from '../favorites';
import { useWebStore } from '../webStore';

interface Entry {
  key: string;
  label: string;
  url?: string;
  children?: Entry[];
  icon: string;
}

interface BranchProps {
  entry: Entry;
  onNavigate: (url: string) => void;
  onContextMenu?: (event: React.MouseEvent, entry: Entry) => void;
}

const Branch: React.FC<BranchProps> = ({ entry, onNavigate, onContextMenu }) => {
  const [isOpen, setIsOpen] = useState(true);
  const { url, children } = entry;
  return (
    <li>
      <button type="button" title={url} aria-expanded={children && isOpen} onClick={() => (url ? onNavigate(url) : setIsOpen(!isOpen))} onContextMenu={(event) => onContextMenu?.(event, entry)}>
        <img src={entry.icon} alt="" />
        <span>{entry.label}</span>
      </button>
      {children && isOpen && (
        <ul>
          {children.map((child) => (
            <Branch key={child.key} entry={child} onNavigate={onNavigate} onContextMenu={onContextMenu} />
          ))}
        </ul>
      )}
    </li>
  );
};

const favoriteEntry = ({ path, name, url, children }: Favorite): Entry => ({
  key: path,
  label: name,
  url,
  icon: url ? HtmlIcon : FolderIcon,
  children: children?.map(favoriteEntry),
});

interface SidePanelProps {
  kind: 'favorites' | 'history';
  onNavigate: (url: string) => void;
  onAddFavorite: () => void;
  onClose: () => void;
}

/** Volet de gauche : Favoris, ou Historique rangé par jour. */
export const SidePanel: React.FC<SidePanelProps> = ({ kind, onNavigate, onAddFavorite, onClose }) => {
  const { t, i18n } = useTranslation('InternetExplorer');
  const root = useFsStore((state) => state.root);
  const visits = useWebStore((state) => state.visits);
  const [menu, setMenu] = useState<{ x: number; y: number; entry: Entry } | null>(null);

  const showMenu = (event: React.MouseEvent, entry: Entry) => {
    event.preventDefault();
    event.stopPropagation();
    setMenu({ x: event.clientX, y: event.clientY, entry });
  };
  /** Une page, ou toutes celles d'un jour. */
  const forget = ({ url, children = [] }: Entry) => {
    useWebStore.getState().removeVisits(url ? [url] : children.flatMap((child) => child.url ?? []));
    tried('historique-une-page');
  };

  const entries = useMemo((): Entry[] => {
    void root; // les favoris sont des fichiers : relus quand le disque change
    if (kind === 'favorites') return listFavorites().map(favoriteEntry);
    const dayOf = (time: number) => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'full' }).format(time);
    const today = dayOf(systemNow());
    const days = new Map<string, Entry[]>();
    visits.forEach(({ url, title, time }) => {
      const day = dayOf(time);
      days.set(day, [...(days.get(day) ?? []), { key: url, label: title, url, icon: HtmlIcon }]);
    });
    return [...days].map(([day, children]) => ({ key: day, label: day === today ? t('history.today') : day, icon: ClockIcon, children }));
  }, [root, kind, visits, t, i18n.language]);

  return (
    <aside className={styles.panel} aria-label={t(`toolbar.${kind}`)}>
      <PaneHeader title={t(`toolbar.${kind}`)} closeLabel={t('panel.close')} onClose={onClose} />
      {kind === 'favorites' && (
        <button type="button" className={styles.panelAction} onClick={onAddFavorite}>
          {t('favorites.addShort')}
        </button>
      )}
      <ul>
        {entries.map((entry) => (
          <Branch key={entry.key} entry={entry} onNavigate={onNavigate} onContextMenu={kind === 'history' ? showMenu : undefined} />
        ))}
      </ul>
      {entries.length === 0 && <p>{t(`panel.empty.${kind}`)}</p>}
      {menu && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          {menu.entry.url && <MenuItem label={t('history.open')} onClick={() => onNavigate(menu.entry.url!)} />}
          <MenuItem label={t('history.delete')} onClick={() => forget(menu.entry)} />
        </ContextMenu>
      )}
    </aside>
  );
};
