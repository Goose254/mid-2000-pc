import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './player.module.scss';

import WMPIcon from '@/assets/program-icons/wmplayer.exe_14_IDR_MAINFRAME-6.png';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { extensionOf, fileKind, getBaseName, useFsStore } from '@/common/fs';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { getDuration, getPosition, usePlayerStore } from '../playerStore';
import { describeTrack, formatDuration, listLibrary, Track } from '../tracks';
import { VISUALIZATIONS } from '../visualizations';
import { Visualization } from './Visualization';

type View = 'nowPlaying' | 'library';
/** Rubriques de la colonne de gauche ; celles sans vue sont hors de portée de la simulation. */
const FEATURES: { id: string; view?: View }[] = [
  { id: 'nowPlaying', view: 'nowPlaying' },
  { id: 'guide' },
  { id: 'rip' },
  { id: 'library', view: 'library' },
  { id: 'radio' },
  { id: 'burn' },
  { id: 'skins' },
];

const caption = ({ artist, title }: Track): string => (artist ? `${artist} - ${title}` : title);

/** Position de lecture, relue quatre fois par seconde pendant la lecture. */
const usePosition = (status: string): number => {
  const [position, setPosition] = useState(getPosition);
  useEffect(() => {
    setPosition(getPosition());
    if (status !== 'playing') return;
    const timer = window.setInterval(() => setPosition(getPosition()), 250);
    return () => window.clearInterval(timer);
  }, [status]);
  return position;
};

const TransportIcon: React.FC<{ path: string }> = ({ path }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d={path} fill="currentColor" />
  </svg>
);

/** Fenêtre du Lecteur Windows Media, en mode complet. */
export const MediaPlayerMainWindow: React.FC<Pick<SingleWindowProps, 'windowId'>> = ({ windowId }) => {
  const { t } = useTranslation('MediaPlayer');
  const { t: tCommon } = useTranslation();
  const player = usePlayerStore();
  const { tracks, index, status, settings } = player;
  const root = useFsStore((state) => state.root);
  const library = useMemo(() => listLibrary(root).map((path) => describeTrack(path)), [root]);

  const [view, setView] = useState<View>('nowPlaying');
  const [dialog, setDialog] = useState<'open' | 'about' | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const position = usePosition(status);

  const program = tCommon('apps.mediaPlayer');
  const current: Track | undefined = tracks[index];
  const isPlaying = status === 'playing';
  const isBusy = isPlaying || status === 'loading';
  const duration = getDuration();
  const visualization = VISUALIZATIONS[settings.visualization % VISUALIZATIONS.length];

  // Ouvert seul, le lecteur propose les morceaux de Ma musique.
  useEffect(() => {
    if (usePlayerStore.getState().tracks.length > 0) return;
    const music = library.filter(({ path }) => path.startsWith(SPECIAL_PATHS.myMusic));
    usePlayerStore.getState().setTracks(music);
  }, [library]);

  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { title: isPlaying && current ? `${current.title} - ${program}` : program });
  }, [windowId, isPlaying, current, program]);

  // Les raccourcis (Ctrl+P...) répondent dès que la fenêtre est active.
  const isActive = useWindowsStore((state) => state.windows.some((window) => window.id === windowId && window.isActive));
  useEffect(() => {
    const element = playerRef.current;
    if (isActive && !element?.contains(document.activeElement)) element?.focus({ preventScroll: true });
  }, [isActive]);

  const playAll = (list: Track[], start = 0) => {
    player.setTracks(list);
    player.play(start);
    setView('nowPlaying');
  };

  const toggle = () => (isBusy ? player.pause() : player.play());

  const nextVisualization = (offset: number) =>
    player.change({ visualization: (settings.visualization + offset + VISUALIZATIONS.length) % VISUALIZATIONS.length });

  const openHostFiles = (files: FileList | null) => {
    const chosen = [...(files ?? [])].map((file) => describeTrack(URL.createObjectURL(file), file.name));
    if (chosen.length > 0) playAll(chosen);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.target as HTMLElement).closest('[role="dialog"]')) return;
    const isControl = event.ctrlKey || event.metaKey;
    const action = {
      'ctrl+p': toggle,
      'ctrl+s': player.stop,
      'ctrl+b': () => player.step(-1),
      'ctrl+f': () => player.step(1),
      'ctrl+h': () => player.change({ isShuffled: !settings.isShuffled }),
      'ctrl+t': () => player.change({ isRepeated: !settings.isRepeated }),
      'ctrl+o': () => setDialog('open'),
      f7: () => player.change({ isMuted: !settings.isMuted }),
      f8: () => player.change({ volume: Math.max(0, settings.volume - 0.1) }),
      f9: () => player.change({ volume: Math.min(1, settings.volume + 0.1) }),
      delete: () => {
        if (selected !== null) player.removeTrack(selected);
        setSelected(null);
      },
    }[`${isControl ? 'ctrl+' : ''}${event.key.toLowerCase()}`];
    if (!action) return;
    event.preventDefault();
    action();
  };

  const statusText = status === 'stopped' || !current ? t('status.ready') : t(`status.${status}`, { track: caption(current) });
  const total = tracks.reduce((sum, track) => sum + (track.duration ?? 0), 0);

  return (
    <div ref={playerRef} className={styles.player} onKeyDown={handleKeyDown} tabIndex={-1}>
      <WindowToolbar variant="plain" lastToolbar>
        <WindowToolbarMenuButton label={t('menu.file')}>
          <FloatingMenu>
            <MenuItem label={t('menu.open')} info="Ctrl+O" onClick={() => setDialog('open')} />
            <MenuItem label={t('menu.openHost')} onClick={() => fileInputRef.current?.click()} />
            <MenuItem label={t('menu.openUrl')} info="Ctrl+U" disabled />
            <MenuSeparator />
            <MenuItem label={t('menu.exit')} onClick={() => useWindowsStore.getState().requestCloseWindow(windowId)} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.view')}>
          <FloatingMenu>
            <MenuItem label={t('feature.nowPlaying')} mark={view === 'nowPlaying' && 'bullet'} onClick={() => setView('nowPlaying')} />
            <MenuItem label={t('feature.library')} mark={view === 'library' && 'bullet'} onClick={() => setView('library')} />
            <MenuSeparator />
            <MenuItem label={t('menu.visualizations')}>
              <FloatingMenu>
                {VISUALIZATIONS.map(({ id }, entry) => (
                  <MenuItem
                    key={id}
                    label={t(`visualization.${id}`)}
                    mark={visualization.id === id && 'bullet'}
                    onClick={() => player.change({ visualization: entry })}
                  />
                ))}
              </FloatingMenu>
            </MenuItem>
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.play')}>
          <FloatingMenu>
            <MenuItem label={t(isBusy ? 'control.pause' : 'control.play')} info="Ctrl+P" disabled={!current} onClick={toggle} />
            <MenuItem label={t('control.stop')} info="Ctrl+S" disabled={status === 'stopped'} onClick={player.stop} />
            <MenuSeparator />
            <MenuItem label={t('control.previous')} info="Ctrl+B" disabled={!current} onClick={() => player.step(-1)} />
            <MenuItem label={t('control.next')} info="Ctrl+F" disabled={!current} onClick={() => player.step(1)} />
            <MenuSeparator />
            <MenuItem
              label={t('control.shuffle')}
              info="Ctrl+H"
              mark={settings.isShuffled && 'check'}
              onClick={() => player.change({ isShuffled: !settings.isShuffled })}
            />
            <MenuItem
              label={t('control.repeat')}
              info="Ctrl+T"
              mark={settings.isRepeated && 'check'}
              onClick={() => player.change({ isRepeated: !settings.isRepeated })}
            />
            <MenuSeparator />
            <MenuItem label={t('control.mute')} info="F7" mark={settings.isMuted && 'check'} onClick={() => player.change({ isMuted: !settings.isMuted })} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label="?">
          <FloatingMenu>
            <MenuItem label={t('menu.about')} onClick={() => setDialog('about')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
      </WindowToolbar>

      <div className={styles.body}>
        <nav className={styles.features} aria-label={program}>
          {FEATURES.map(({ id, view: target }) => (
            <button key={id} type="button" disabled={!target} aria-pressed={target === view} onClick={() => target && setView(target)}>
              {t(`feature.${id}`)}
            </button>
          ))}
        </nav>

        {view === 'nowPlaying' ? (
          <>
            <section className={styles.stage}>
              <header>
                <strong>{current?.artist || ' '}</strong>
                <span>{current?.title ?? ''}</span>
              </header>
              <Visualization key={visualization.id} index={VISUALIZATIONS.indexOf(visualization)} />
              <footer>
                <button type="button" aria-label={t('visualization.previous')} onClick={() => nextVisualization(-1)}>
                  ◄
                </button>
                <button type="button" aria-label={t('visualization.next')} onClick={() => nextVisualization(1)}>
                  ►
                </button>
                <span>{t(`visualization.${visualization.id}`)}</span>
              </footer>
            </section>
            <section className={styles.playlist}>
              <ol aria-label={t('playlist')}>
                {tracks.map((track, position) => (
                  <li
                    key={`${track.path}-${position}`}
                    className={position === index ? styles.current : ''}
                    aria-current={position === index}
                    aria-selected={position === selected}
                    tabIndex={0}
                    onClick={() => setSelected(position)}
                    onFocus={() => setSelected(position)}
                    onDoubleClick={() => player.play(position)}
                    onKeyDown={(event) => event.key === 'Enter' && player.play(position)}
                  >
                    <span>{track.title}</span>
                    <span>{formatDuration(track.duration)}</span>
                  </li>
                ))}
              </ol>
              <footer>{t('total', { time: formatDuration(total) })}</footer>
            </section>
          </>
        ) : (
          <section className={styles.library}>
            <table>
              <thead>
                <tr>
                  {['title', 'artist', 'album', 'type', 'length'].map((column) => (
                    <th key={column}>{t(`column.${column}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {library.map((track, position) => (
                  <tr key={track.path} title={track.path} onDoubleClick={() => playAll(library, position)}>
                    <td>{track.title}</td>
                    <td>{track.artist || t('unknown')}</td>
                    <td>{track.album || t('unknown')}</td>
                    <td>{extensionOf(track.path)}</td>
                    <td>{formatDuration(track.duration)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {library.length === 0 && <p>{t('emptyLibrary')}</p>}
          </section>
        )}
      </div>

      <div className={styles.status} role="status">
        <span>{statusText}</span>
        <span>{status !== 'stopped' && `${formatDuration(dragged ?? position)} / ${formatDuration(duration)}`}</span>
      </div>
      <input
        type="range"
        className={styles.seek}
        aria-label={t('control.seek')}
        min={0}
        max={Math.max(1, duration)}
        step={0.1}
        value={dragged ?? position}
        disabled={!isPlaying && status !== 'paused'}
        onChange={(event) => setDragged(Number(event.target.value))}
        onPointerUp={() => {
          if (dragged !== null) player.seek(dragged);
          setDragged(null);
        }}
        onKeyUp={() => {
          if (dragged !== null) player.seek(dragged);
          setDragged(null);
        }}
      />
      <div className={styles.controls}>
        <button type="button" className={styles.playButton} disabled={!current} aria-label={t(isBusy ? 'control.pause' : 'control.play')} onClick={toggle}>
          <TransportIcon path={isBusy ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M4 1.5v13L14 8z'} />
        </button>
        <button type="button" disabled={status === 'stopped'} aria-label={t('control.stop')} onClick={player.stop}>
          <TransportIcon path="M3 3h10v10H3z" />
        </button>
        <button type="button" disabled={!current} aria-label={t('control.previous')} onClick={() => player.step(-1)}>
          <TransportIcon path="M2 3h2v10H2zM14 3v10L5 8z" />
        </button>
        <button type="button" disabled={!current} aria-label={t('control.next')} onClick={() => player.step(1)}>
          <TransportIcon path="M12 3h2v10h-2zM2 3v10l9-5z" />
        </button>
        <button type="button" aria-label={t('control.mute')} aria-pressed={settings.isMuted} onClick={() => player.change({ isMuted: !settings.isMuted })}>
          <TransportIcon
            path={settings.isMuted ? 'M2 6h3l4-4v12L5 10H2zM10.5 6L15 10.5l-1 1L9.5 7zM14 5l1 1-4.5 5-1-1z' : 'M2 6h3l4-4v12L5 10H2zM10.5 5q3 3 0 6l1 1q4.5-4 0-8z'}
          />
        </button>
        <input
          type="range"
          className={styles.volume}
          aria-label={t('control.volume')}
          min={0}
          max={100}
          value={Math.round(settings.volume * 100)}
          onChange={(event) => player.change({ volume: Number(event.target.value) / 100, isMuted: false })}
        />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        multiple
        hidden
        onChange={(event) => {
          openHostFiles(event.target.files);
          event.target.value = '';
        }}
      />
      {dialog === 'open' && (
        <FileDialog
          windowId={windowId}
          mode="open"
          initialDirectory={SPECIAL_PATHS.myMusic}
          filters={[{ label: t('filter.audio'), extensions: ['mp3', 'wav', 'wma', 'mid', 'midi'] }, { label: t('filter.all') }]}
          onSelect={(path) => {
            setDialog(null);
            if (fileKind(getBaseName(path)) === 'audio') playAll([describeTrack(path)]);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.about')} program={program} icon={WMPIcon} onClose={() => setDialog(null)} />
      )}
    </div>
  );
};
