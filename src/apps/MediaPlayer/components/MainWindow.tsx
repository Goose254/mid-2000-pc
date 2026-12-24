import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './player.module.scss';

import WindowsFlag from '@/assets/start-button-logo.png';
import WMPIcon from '@/assets/icons/media-player.svg';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { extensionOf, fileKind, getBaseName, getParentPath, useFsStore } from '@/common/fs';
import { entryToItem, ExplorerItem } from '@/apps/Explorer/items';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { useFocusWhenActive } from '@/common/utils/useFocusWhenActive';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { Select } from '@/components/atoms/Select/Select';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { PropertiesDialog } from '@/components/organisms/PropertiesDialog/PropertiesDialog';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { getDuration, getPosition, usePlayerStore } from '../playerStore';
import { describeTrack, formatDuration, listLibrary, Track } from '../tracks';
import { VISUALIZATIONS } from '../visualizations';
import { PlayerFrame } from './PlayerFrame';
import { Visualization } from './Visualization';

type View = 'nowPlaying' | 'library';
type Menu = { x: number; y: number; kind: View; position: number };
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
  const [menu, setMenu] = useState<Menu | null>(null);
  const [marked, setMarked] = useState<number | null>(null);
  const [properties, setProperties] = useState<ExplorerItem | null>(null);
  const [dialog, setDialog] = useState<'open' | 'about' | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const menuTrack = menu && (menu.kind === 'library' ? library : tracks)[menu.position];
  /** Fiche d'un morceau du disque ; ceux de l'ordinateur réel n'en ont pas. */
  const itemOf = ({ path }: Track): ExplorerItem | null => {
    const fs = useFsStore.getState();
    const parent = fs.exists(path) ? getParentPath(path) : null;
    const entry = parent === null ? undefined : fs.readDir(parent).find((other) => other.path === path);
    return entry ? entryToItem(entry) : null;
  };
  const [dragged, setDragged] = useState<number | null>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ width: 0, height: 0 });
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

  // Sans ses menus, le lecteur n'a pas de cadre : sa coque est la fenêtre.
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { isFrameless: !settings.showsMenuBar });
  }, [windowId, settings.showsMenuBar]);

  // La coque est redessinée à chaque changement de taille.
  useLayoutEffect(() => {
    const element = frameRef.current;
    if (!element) return;
    const measure = () => setFrame({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Les raccourcis (Ctrl+P...) répondent dès que la fenêtre est active.
  useFocusWhenActive(windowId, playerRef);

  const playAll = (list: Track[], start = 0) => {
    player.setTracks(list);
    player.play(start);
    setView('nowPlaying');
  };

  const toggle = () => (isBusy ? player.pause() : player.play());

  const showVisualization = (visualization: number) => {
    player.change({ visualization });
    tried('lecteur-visualisations');
  };
  const nextVisualization = (offset: number) => showVisualization((settings.visualization + offset + VISUALIZATIONS.length) % VISUALIZATIONS.length);

  const openHostFiles = (files: FileList | null) => {
    const chosen = [...(files ?? [])].map((file) => describeTrack(URL.createObjectURL(file), file.name));
    if (chosen.length === 0) return;
    playAll(chosen);
    tried('lecteur-musique-du-vrai-ordinateur');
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

  const canSeek = isPlaying || status === 'paused';
  const endSeek = () => {
    if (dragged !== null) player.seek(dragged);
    setDragged(null);
  };

  // Pendant la lecture, le titre, l'artiste et l'album se relaient.
  const fact = Math.floor(position / 4) % 3;
  const statusText = (() => {
    if (status === 'stopped' || !current) return t('status.ready');
    if (isPlaying && fact === 1 && current.artist) return t('artist', { artist: current.artist });
    if (isPlaying && fact === 2 && current.album) return t('album', { album: current.album });
    return t(`status.${status}`, { title: current.title, track: caption(current) });
  })();
  const isNarrow = frame.width < 520;
  const hasPlaylist = settings.showsPlaylist && view === 'nowPlaying';
  const isWholeLibrary = tracks.length === library.length && tracks.every(({ path }, entry) => path === library[entry].path);
  const total = tracks.reduce((sum, track) => sum + (track.duration ?? 0), 0);

  return (
    <div ref={playerRef} className={`${styles.player} ${settings.showsMenuBar ? styles.framed : ''}`} onKeyDown={handleKeyDown} tabIndex={-1}>
      {settings.showsMenuBar && (
        <>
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
                    onClick={() => showVisualization(entry)}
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
        <WindowToolbarMenuButton label={tCommon('helpMenu')}>
          <FloatingMenu>
            <MenuItem label={t('menu.about')} onClick={() => setDialog('about')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
      </WindowToolbar>
        </>
      )}

      <div ref={frameRef} className={`${styles.frame} ${isNarrow ? styles.narrow : ''} ${hasPlaylist ? '' : styles.withoutPlaylist}`}>
        {frame.width > 0 && <PlayerFrame {...frame} className={styles.shell} />}

        <button
          type="button"
          className={`${styles.round} ${styles.active} ${styles.menuToggle}`}
          title={t('button.menuBar')}
          aria-label={t('button.menuBar')}
          onClick={() => player.change({ showsMenuBar: !settings.showsMenuBar })}
        >
          <TransportIcon path="M8 2l4 4H9.500L8 4.500 6.500 6H4zM8 14l4-4H9.500L8 11.500 6.500 10H4z" />
        </button>
        <div className={styles.toggles}>
          <button
            type="button"
            className={`${styles.round} ${settings.isShuffled ? styles.active : ''}`}
            title={t('control.shuffle')}
            aria-label={t('control.shuffle')}
            aria-pressed={settings.isShuffled}
            onClick={() => player.change({ isShuffled: !settings.isShuffled })}
          >
            <TransportIcon path="M4 3h2L4 13H2zM8 3h2L8 13H6zM12 3h2l-2 10h-2z" />
          </button>
          <button type="button" className={styles.round} title={t('button.equalizer')} aria-label={t('button.equalizer')} disabled>
            <TransportIcon path="M4 2h1v4h1v3H5v5H4V9H3V6h1zM8 2h1v7h1v3H9v2H8v-2H7V9h1zM12 2h1v2h1v3h-1v7h-1V7h-1V4h1z" />
          </button>
          <button
            type="button"
            className={`${styles.round} ${settings.showsPlaylist ? styles.active : ''}`}
            title={t('button.playlist')}
            aria-label={t('button.playlist')}
            aria-pressed={settings.showsPlaylist}
            onClick={() => player.change({ showsPlaylist: !settings.showsPlaylist })}
          >
            <TransportIcon path="M3 2h7l3 3v9H3zm1 1v10h8V6H9V3zM5 7h6v1H5zm0 2h6v1H5zm0 2h6v1H5z" />
          </button>
        </div>
        <Select
          className={styles.picker}
          aria-label={t('playlist')}
          value={isWholeLibrary ? 'all' : 'current'}
          onChange={(event) => event.target.value === 'all' && player.setTracks(library)}
        >
          <option value="current">{t('playlist')}</option>
          <option value="all">{t('allMusic')}</option>
        </Select>
        {!settings.showsMenuBar && (
          <div className={styles.windowButtons}>
            <button type="button" title={t('button.minimize')} aria-label={t('button.minimize')} onClick={() => useWindowsStore.getState().toggleMinimizeWindow(windowId)}>
              <svg viewBox="0 0 8 8" width="8" height="8" aria-hidden="true">
                <path d="M0 5h8v2H0z" />
              </svg>
            </button>
            <button type="button" title={t('button.close')} aria-label={t('button.close')} onClick={() => useWindowsStore.getState().requestCloseWindow(windowId)}>
              <svg viewBox="0 0 8 8" width="8" height="8" aria-hidden="true">
                <path d="M0 1l1-1 3 3 3-3 1 1-3 3 3 3-1 1-3-3-3 3-1-1 3-3z" />
              </svg>
            </button>
          </div>
        )}

        <nav className={styles.features} aria-label={program}>
          {FEATURES.map(({ id, view: target }) => (
            <button key={id} type="button" disabled={!target} aria-pressed={target === view} onClick={() => target && setView(target)}>
              <span>{t(`tab.${id}`)}</span>
            </button>
          ))}
        </nav>
        <img src={WindowsFlag} alt="" className={styles.flag} />

        {view === 'nowPlaying' ? (
          <>
            <section ref={stageRef} className={styles.stage}>
              <header>
                <span>{current?.artist}</span>
                <strong>{current?.title}</strong>
              </header>
              <Visualization key={visualization.id} index={VISUALIZATIONS.indexOf(visualization)} />
              <footer>
                <WindowToolbarButton className={`${styles.round} ${styles.star}`} title={t('button.visualizations')} aria-label={t('button.visualizations')}>
                  <FloatingMenu>
                    {VISUALIZATIONS.map(({ id }, entry) => (
                      <MenuItem
                        key={id}
                        label={t(`visualization.${id}`)}
                        mark={visualization.id === id && 'bullet'}
                        onClick={() => showVisualization(entry)}
                      />
                    ))}
                  </FloatingMenu>
                </WindowToolbarButton>
                <button type="button" className={styles.round} aria-label={t('visualization.previous')} onClick={() => nextVisualization(-1)}>
                  <TransportIcon path="M11 2v12L4 8z" />
                </button>
                <button type="button" className={styles.round} aria-label={t('visualization.next')} onClick={() => nextVisualization(1)}>
                  <TransportIcon path="M5 2v12l7-6z" />
                </button>
                <span>{t(`visualization.${visualization.id}`)}</span>
                <button
                  type="button"
                  className={styles.round}
                  title={t('button.fullScreen')}
                  aria-label={t('button.fullScreen')}
                  onClick={() => (document.fullscreenElement ? document.exitFullscreen() : stageRef.current?.requestFullscreen())}
                >
                  <TransportIcon path="M4 4h8v8H4zm1 1v6h6V5zM8 0l2 2H6zM8 16l2-2H6zM0 8l2-2v4zM16 8l-2-2v4z" />
                </button>
              </footer>
            </section>
            {hasPlaylist && (
              <section className={styles.playlist}>
                <strong>{current?.album || t('playlist')}</strong>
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
                    onContextMenu={(event) => {
                      event.preventDefault();
                      setSelected(position);
                      setMenu({ x: event.clientX, y: event.clientY, kind: 'nowPlaying', position });
                    }}
                    onKeyDown={(event) => event.key === 'Enter' && player.play(position)}
                  >
                    <span>{track.title}</span>
                    <span>{formatDuration(track.duration)}</span>
                  </li>
                ))}
                </ol>
                <footer>{t('total', { time: formatDuration(total) })}</footer>
              </section>
            )}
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
                  <tr key={track.path} title={track.path}
                    aria-selected={position === marked}
                    onMouseDown={() => setMarked(position)}
                    onDoubleClick={() => playAll(library, position)}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      setMenu({ x: event.clientX, y: event.clientY, kind: 'library', position });
                    }}
                  >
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

        <div className={styles.status} role="status" data-status={status}>
          <i />
          <span>{statusText}</span>
          <span>{status !== 'stopped' && formatDuration(dragged ?? position)}</span>
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            className={styles.playButton}
            disabled={!current}
            title={t(isBusy ? 'control.pause' : 'control.play')}
            aria-label={t(isBusy ? 'control.pause' : 'control.play')}
            onClick={toggle}
          >
            <TransportIcon path={isBusy ? 'M4 2h3v12H4zM9 2h3v12H9z' : 'M4 1.500v13L14 8z'} />
          </button>
          <button type="button" className={styles.stopButton} disabled={status === 'stopped'} title={t('control.stop')} aria-label={t('control.stop')} onClick={player.stop}>
            <TransportIcon path="M3 3h10v10H3z" />
          </button>
          <button type="button" className={styles.rewind} disabled={!canSeek} title={t('button.rewind')} aria-label={t('button.rewind')} onClick={() => player.seek(Math.max(0, getPosition() - 5))}>
            <TransportIcon path="M8 4v8L1 8zM15 4v8L8 8z" />
          </button>
          <input
            type="range"
            className={styles.seek}
            aria-label={t('control.seek')}
            min={0}
            max={Math.max(1, duration)}
            step={0.1}
            value={dragged ?? position}
            disabled={!canSeek}
            onChange={(event) => setDragged(Number(event.target.value))}
            onPointerUp={endSeek}
            onKeyUp={endSeek}
          />
          <button type="button" className={styles.fastForward} disabled={!canSeek} title={t('button.fastForward')} aria-label={t('button.fastForward')} onClick={() => player.seek(Math.min(duration - 0.5, getPosition() + 5))}>
            <TransportIcon path="M1 4v8l7-4zM8 4v8l7-4z" />
          </button>
          <button type="button" className={styles.previous} disabled={!current} title={t('control.previous')} aria-label={t('control.previous')} onClick={() => player.step(-1)}>
            <TransportIcon path="M3 3h2v10H3zM14 3v10L6 8z" />
          </button>
          <button type="button" className={styles.next} disabled={!current} title={t('control.next')} aria-label={t('control.next')} onClick={() => player.step(1)}>
            <TransportIcon path="M11 3h2v10h-2zM2 3v10l8-5z" />
          </button>
          <button
            type="button"
            className={styles.mute}
            title={t('control.mute')}
            aria-label={t('control.mute')}
            aria-pressed={settings.isMuted}
            onClick={() => player.change({ isMuted: !settings.isMuted })}
          >
            <TransportIcon path={settings.isMuted ? 'M0 6h3l4-4v12l-4-4H0zM9 5l1-1 5 7-1 1z' : 'M0 6h3l4-4v12l-4-4H0zM9 3l5-1v2L9 5zM9 7h5v2H9zM9 11l5 1v2l-5-1z'} />
          </button>
          <input
            type="range"
            className={styles.volume}
            style={{ '--level': `${Math.round(settings.volume * 100)}%` } as React.CSSProperties}
            aria-label={t('control.volume')}
            min={0}
            max={100}
            value={Math.round(settings.volume * 100)}
            onChange={(event) => player.change({ volume: Number(event.target.value) / 100, isMuted: false })}
          />
        </div>
        <button type="button" className={`${styles.round} ${styles.skinMode}`} title={t('button.skinMode')} aria-label={t('button.skinMode')} disabled>
          <TransportIcon path="M2 2h8v3h4v9H6v-3H2zm1 1v7h3V5h3V3zm4 3v7h6V6z" />
        </button>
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
      {menu && menuTrack && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          <MenuItem label={t('context.play')} primary onClick={() => (menu.kind === 'library' ? playAll(library, menu.position) : player.play(menu.position))} />
          {menu.kind === 'library' ? (
            <MenuItem label={t('context.add')} onClick={() => player.addTracks([menuTrack])} />
          ) : (
            <MenuItem label={t('context.remove')} onClick={() => player.removeTrack(menu.position)} />
          )}
          <MenuSeparator />
          <MenuItem label={t('context.properties')} disabled={!itemOf(menuTrack)} onClick={() => setProperties(itemOf(menuTrack))} />
        </ContextMenu>
      )}
      {properties && <PropertiesDialog windowId={windowId} target={properties} onClose={() => setProperties(null)} />}
      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.about')} program={program} icon={WMPIcon} onClose={() => setDialog(null)} />
      )}
    </div>
  );
};
