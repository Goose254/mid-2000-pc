import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './zicamp.module.scss';

import { useFileDrop } from '@/common/utils/useFileDrop';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { fileKind } from '@/common/fs';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { addFiles, captionOf, play, removeTrack, useZicamp, useZicampSetting, wholeDisk } from './player';
import { soundFilters } from './look';
import { clock } from './text';
import { themeOf } from './themes';

/** La liste des morceaux ; on y lâche des fichiers. */
export const ListWindow: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'skins' });
  const { tracks, index, status } = useZicamp();
  const look = useZicampSetting((setting) => setting.look);
  const [marked, setMarked] = useState(-1);
  const [isAdding, setIsAdding] = useState(false);
  const windowRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLOListElement>(null);
  useFileDrop(windowRef, (paths) => addFiles(paths.filter((path) => fileKind(path) === 'audio')));

  // Le morceau qui joue reste en vue.
  useEffect(() => {
    rowsRef.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  const mark = (row: number) => {
    const target = Math.min(tracks.length - 1, Math.max(0, row));
    setMarked(target);
    rowsRef.current?.children[target]?.scrollIntoView({ block: 'nearest' });
  };
  const remove = () => {
    if (marked < 0 || marked >= tracks.length) return;
    removeTrack(marked);
    setMarked(Math.min(marked, tracks.length - 2));
  };
  const press = (event: React.KeyboardEvent) => {
    const actions: Record<string, () => void> = { ArrowUp: () => mark(marked - 1), ArrowDown: () => mark(marked + 1), Home: () => mark(0), End: () => mark(tracks.length - 1), Enter: () => marked >= 0 && play(marked), Delete: remove };
    if (!actions[event.key]) return;
    event.preventDefault();
    event.stopPropagation();
    actions[event.key]();
  };

  return (
    <div ref={windowRef} className={styles.side} style={{ ...themeOf(look), pointerEvents: 'auto' }} data-drop-files="">
      <header data-drag-window="">
        {t('list')}
        <button type="button" aria-label={t('close')} onClick={onClose}>×</button>
      </header>
      <ol ref={rowsRef} className={styles.rows} role="listbox" tabIndex={0} aria-label={t('list')} aria-activedescendant={marked >= 0 ? `${windowId}-${marked}` : undefined} onKeyDown={press}>
        {tracks.map((track, row) => (
          <li key={track.path} id={`${windowId}-${row}`} role="option" aria-selected={row === marked} aria-current={row === index && status !== 'stopped' ? 'true' : undefined} onPointerDown={() => setMarked(row)} onDoubleClick={() => play(row)}>
            <span>{row + 1}. {captionOf(track)}</span>
            {track.duration !== undefined && clock(track.duration)}
          </li>
        ))}
      </ol>
      <div className={styles.foot}>
        <button type="button" onClick={() => setIsAdding(true)}>{t('add')}</button>
        <button type="button" onClick={remove}>{t('remove')}</button>
        <button type="button" onClick={() => addFiles(wholeDisk())}>{t('disk')}</button>
        <span title={t('total', { count: tracks.length })}>{clock(tracks.reduce((sum, track) => sum + (track.duration ?? 0), 0))}</span>
      </div>
      {isAdding && (
        <FileDialog
          windowId={windowId}
          mode="open"
          initialDirectory={SPECIAL_PATHS.myMusic}
          filters={soundFilters(t)}
          onSelect={(path) => {
            setIsAdding(false);
            addFiles([path]);
          }}
          onClose={() => setIsAdding(false)}
        />
      )}
    </div>
  );
};
