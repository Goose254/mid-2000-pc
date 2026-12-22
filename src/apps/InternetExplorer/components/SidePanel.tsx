import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

import HtmlIcon from '@/assets/program-icons/IEXPLORE.EXE_14_32529-8.png';
import ClockIcon from '@/assets/icons/clock.svg';
import FolderIcon from '@/assets/windows-icons/favoris-16.png';
import { useFsStore } from '@/common/fs';
import { systemNow } from '@/common/utils/systemClock';
import { Favorite, listFavorites } from '../favorites';
import { useWebStore } from '../webStore';

interface Entry {
  key: string;
  label: string;
  url?: string;
  children?: Entry[];
  icon: string;
}

const Branch: React.FC<{ entry: Entry; onNavigate: (url: string) => void }> = ({ entry, onNavigate }) => {
  const [isOpen, setIsOpen] = useState(true);
  const { url, children } = entry;
  return (
    <li>
      <button type="button" title={url} aria-expanded={children && isOpen} onClick={() => (url ? onNavigate(url) : setIsOpen(!isOpen))}>
        <img src={entry.icon} alt="" />
        <span>{entry.label}</span>
      </button>
      {children && isOpen && (
        <ul>
          {children.map((child) => (
            <Branch key={child.key} entry={child} onNavigate={onNavigate} />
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
      <header>
        <strong>{t(`toolbar.${kind}`)}</strong>
        <button type="button" aria-label={t('panel.close')} onClick={onClose}>
          ×
        </button>
      </header>
      {kind === 'favorites' && (
        <button type="button" className={styles.panelAction} onClick={onAddFavorite}>
          {t('favorites.addShort')}
        </button>
      )}
      <ul>
        {entries.map((entry) => (
          <Branch key={entry.key} entry={entry} onNavigate={onNavigate} />
        ))}
      </ul>
      {entries.length === 0 && <p>{t(`panel.empty.${kind}`)}</p>}
    </aside>
  );
};
