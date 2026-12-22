import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './clipbook.module.scss';

import NextIcon from '@/assets/clipbook/next.png';
import NextOffIcon from '@/assets/clipbook/next-off.png';
import PageIcon from '@/assets/clipbook/page.png';
import SharedPageIcon from '@/assets/clipbook/page-shared.png';
import PreviousIcon from '@/assets/clipbook/previous.png';
import PreviousOffIcon from '@/assets/clipbook/previous-off.png';
import type { Page } from '../album';
import type { View } from '../settings';
import { ContentView } from './ContentView';

interface AlbumViewProps {
  pages: Page[];
  view: View;
  selected: string | null;
  onSelect: (name: string) => void;
  onOpen: () => void;
}

/** « Album local » : table des matières, miniatures ou pleine page. */
export const AlbumView: React.FC<AlbumViewProps> = ({ pages, view, selected, onSelect, onOpen }) => {
  const { t } = useTranslation('ClipBook');
  const listRef = useRef<HTMLDivElement>(null);
  const index = pages.findIndex(({ name }) => name === selected);
  const page = pages[index];

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [selected, view]);

  const go = (target: number) => {
    const next = pages[Math.max(0, Math.min(pages.length - 1, target))];
    if (next) onSelect(next.name);
  };

  if (view === 'page') {
    return (
      <div
        className={styles.fullPage}
        tabIndex={0}
        aria-label={page?.name}
        onKeyDown={({ key }) => {
          if (key === 'PageDown') go(index + 1);
          else if (key === 'PageUp') go(index - 1);
        }}
      >
        <div className={styles.content}>{page && <ContentView content={page.content} label={page.name} />}</div>
        <div className={styles.pager}>
          <button type="button" tabIndex={-1} aria-label={t('previousPage')} disabled={index <= 0} onClick={() => go(index - 1)}>
            <img src={PreviousIcon} alt="" />
            <img src={PreviousOffIcon} alt="" />
          </button>
          <button type="button" tabIndex={-1} aria-label={t('nextPage')} disabled={index < 0 || index === pages.length - 1} onClick={() => go(index + 1)}>
            <img src={NextIcon} alt="" />
            <img src={NextOffIcon} alt="" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label={t('album')}
      tabIndex={0}
      className={view === 'thumbnails' ? styles.thumbnails : styles.contents}
      onKeyDown={(event) => {
        const steps: Record<string, number> = { ArrowDown: index + 1, ArrowRight: index + 1, ArrowUp: index - 1, ArrowLeft: index - 1, Home: 0, End: pages.length - 1 };
        if (event.key === 'Enter' && page) onOpen();
        else if (event.key in steps) go(steps[event.key]);
        else return;
        event.preventDefault();
      }}
    >
      {pages.map(({ name, content, isShared }) => (
        <div key={name} role="option" aria-selected={name === selected} onPointerDown={() => onSelect(name)} onDoubleClick={onOpen}>
          {view === 'thumbnails' && (
            <div className={styles.thumbnail} aria-hidden="true">
              <ContentView content={content} />
            </div>
          )}
          <div className={styles.pageName}>
            <img src={isShared ? SharedPageIcon : PageIcon} alt="" />
            <span>{name}</span>
          </div>
        </div>
      ))}
    </div>
  );
};
