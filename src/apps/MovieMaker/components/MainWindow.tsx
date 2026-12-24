import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './movie.module.scss';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { formatDuration } from '@/apps/MediaPlayer/tracks';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { AUDIO_EXTENSIONS, fileKind, getBaseName, IMAGE_EXTENSIONS, useFsStore } from '@/common/fs';
import { fsErrorMessage } from '@/common/fs/operations';
import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { imageSource } from '@/common/wallpapers';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { MenuBar, MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { DocumentLaunchArgs, useFileDocument } from '@/components/organisms/FileDialog/useFileDocument';
import MovieIcon from '@/assets/icons/movie-maker.svg';
import {
  clampSeconds,
  Clip,
  clipStart,
  Effect,
  EFFECTS,
  EMPTY_MOVIE,
  insertClip,
  moveClip,
  Movie,
  MOVIE_EXTENSION,
  PICTURE_SECONDS,
  PROJECT_EXTENSION,
  readMovie,
  removeClip,
  Transition,
  TRANSITIONS,
  updateClip,
  writeMovie,
} from '../movie';
import { usePlayback } from '../usePlayback';
import { Controls } from './Controls';
import { ClipView, MovieScreen } from './MovieScreen';
import { TitleDialog } from './TitleDialog';

type Pane = 'collection' | 'effects' | 'transitions';
type Drag = { kind: 'picture'; path: string } | { kind: 'clip'; id: number } | { kind: 'effect'; effect: Effect } | { kind: 'transition'; transition: Transition };
type OpenDialog = 'pictures' | 'music' | 'title' | 'editTitle' | 'export' | 'about';

/** Largeur d'une seconde sur la chronologie. */
const SECOND_WIDTH = 22;
const picturesOfDisk = (): string[] => {
  const fs = useFsStore.getState();
  return fs.exists(SPECIAL_PATHS.myPictures)
    ? fs
        .readDir(SPECIAL_PATHS.myPictures)
        .filter(({ type, name }) => type === 'file' && fileKind(name) === 'image')
        .map(({ path }) => path)
    : [];
};
const withoutExtension = (path: string): string => getBaseName(path).replace(/\.[^.]+$/, '');

const readProject = (path: string | null): Movie => (path === null ? EMPTY_MOVIE : readMovie(useFsStore.getState().readFile(path)));
const readInitial = (path: string | null): { movie: Movie; path: string | null; error: unknown } => {
  try {
    return { movie: readProject(path), path, error: null };
  } catch (error) {
    return { movie: EMPTY_MOVIE, path: null, error };
  }
};

/** Windows Movie Maker : des images et des titres mis bout à bout, en musique. */
export const MovieMakerWindow: React.FC<SingleWindowProps<DocumentLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('MovieMaker');
  const { t: tCommon } = useTranslation();
  const [initial] = useState(() => readInitial(args?.path ?? null));
  const [movie, setMovie] = useState(initial.movie);
  const [saved, setSaved] = useState(initial.movie);
  const [past, setPast] = useState<Movie[]>([]);
  const [future, setFuture] = useState<Movie[]>([]);
  const [pictures, setPictures] = useState(() => [...new Set([...picturesOfDisk(), ...initial.movie.clips.flatMap(({ path }) => (path ? [path] : []))])]);
  const [pane, setPane] = useState<Pane>('collection');
  const [isTimeline, setIsTimeline] = useState(false);
  const [showsTasks, setShowsTasks] = useState(true);
  const [picture, setPicture] = useState<string | null>(null);
  const [clipId, setClipId] = useState<number | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [exported, setExported] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(() => (initial.error ? t('player.invalid') : null));
  const playback = usePlayback(movie);
  const program = 'Windows Movie Maker';
  const selected = movie.clips.find(({ id }) => id === clipId) ?? null;
  const selectedIndex = selected ? movie.clips.indexOf(selected) : -1;
  const sources = useMemo(() => new Map(pictures.map((path) => [path, imageSource(path)])), [pictures]);

  const edit = (next: Movie) => {
    if (next === movie) return;
    setPast([...past.slice(-49), movie]);
    setFuture([]);
    setMovie(next);
  };
  const undo = () => {
    const previous = past[past.length - 1];
    if (!previous) return;
    setPast(past.slice(0, -1));
    setFuture([movie, ...future]);
    setMovie(previous);
  };
  const redo = () => {
    if (future.length === 0) return;
    setPast([...past, movie]);
    setMovie(future[0]);
    setFuture(future.slice(1));
  };

  const { newDocument, openDocument, save, saveAs, dialogs } = useFileDocument({
    windowId,
    program,
    untitled: t('untitled'),
    extension: PROJECT_EXTENSION,
    filters: [{ label: t('projects'), extensions: [PROJECT_EXTENSION] }],
    initialPath: initial.path,
    isModified: movie !== saved,
    unsavedMessage: (name) => t('unsaved', { name }),
    load: (path) => {
      const next = readProject(path);
      playback.stop();
      setMovie(next);
      setSaved(next);
      setPast([]);
      setFuture([]);
      setClipId(null);
      setPictures([...new Set([...picturesOfDisk(), ...next.clips.flatMap((clip) => clip.path ?? [])])]);
    },
    write: (path) => {
      useFsStore.getState().writeFile(path, writeMovie(movie));
      setSaved(movie);
    },
  });

  const addPicture = (path: string, index?: number) => edit(insertClip(movie, { kind: 'picture', path, seconds: PICTURE_SECONDS, effect: 'none', transition: 'none' }, index));
  const select = (clip: Clip) => {
    setClipId(clip.id);
    playback.pause();
    playback.seek(clipStart(movie, movie.clips.indexOf(clip)) + (clip.transition === 'none' ? 0 : 1));
  };
  const remove = () => {
    if (!selected) return;
    edit(removeClip(movie, selected.id));
    setClipId(null);
  };
  const change = (changes: Partial<Clip>) => selected && edit(updateClip(movie, selected.id, changes));

  /** Dépose ce qui est glissé : un clip à une place, un effet ou une transition sur un clip. */
  const drop = (index: number) => {
    if (drag?.kind === 'picture') addPicture(drag.path, index);
    if (drag?.kind === 'clip') edit(moveClip(movie, drag.id, index));
    const target = movie.clips[Math.min(index, movie.clips.length - 1)];
    if (drag?.kind === 'effect' && target) edit(updateClip(movie, target.id, { effect: drag.effect }));
    if (drag?.kind === 'transition' && target) edit(updateClip(movie, target.id, { transition: drag.transition }));
    setDrag(null);
    setDropIndex(null);
  };
  const dropZone = (index: number) => ({
    onDragOver: (event: React.DragEvent) => {
      if (!drag) return;
      event.preventDefault();
      event.stopPropagation();
      setDropIndex(index);
    },
    onDrop: (event: React.DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      drop(index);
    },
  });
  const dragSource = (item: Drag) => ({
    draggable: true,
    onDragStart: (event: React.DragEvent) => {
      event.dataTransfer.setData('text/plain', '');
      setDrag(item);
    },
    onDragEnd: () => {
      setDrag(null);
      setDropIndex(null);
    },
  });

  /** Étire un clip par son bord droit. */
  const stretch = (clip: Clip) => (event: React.PointerEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const start = event.clientX;
    const before = movie;
    let next = movie;
    const move = ({ clientX }: PointerEvent) => {
      next = updateClip(before, clip.id, { seconds: clampSeconds(clip.seconds + (clientX - start) / SECOND_WIDTH) });
      setMovie(next);
    };
    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      if (next === before) return;
      tried('film-etirer-clip');
      setPast([...past.slice(-49), before]);
      setFuture([]);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
  };

  useWindowKeys(
    windowId,
    {
      'Ctrl+N': newDocument,
      'Ctrl+O': openDocument,
      'Ctrl+S': () => save(),
      'Ctrl+I': () => setDialog('pictures'),
      'Ctrl+D': () => picture && addPicture(picture),
      'Ctrl+T': () => setIsTimeline(!isTimeline),
      'Ctrl+Z': undo,
      'Ctrl+Y': redo,
      Delete: remove,
      ' ': playback.isPlaying ? playback.pause : playback.play,
    },
    dialog === null
  );

  const hasClips = movie.clips.length > 0;
  const clipMenu: (MenuEntry | null)[] = [
    ...(selected?.kind === 'title' ? [{ label: t('menu.editTitle'), onClick: () => setDialog('editTitle' as const) }, null] : []),
    { label: t('menu.effect'), disabled: !selected, items: EFFECTS.map((effect) => ({ label: t(`effect.${effect}`), mark: selected?.effect === effect && ('bullet' as const), onClick: () => void change({ effect }) })) },
    {
      label: t('menu.transition'),
      disabled: selectedIndex < 1,
      items: TRANSITIONS.map((transition) => ({ label: t(`transition.${transition}`), mark: selected?.transition === transition && ('bullet' as const), onClick: () => void change({ transition }) })),
    },
    null,
    { label: t('menu.longer'), disabled: !selected, onClick: () => selected && change({ seconds: clampSeconds(selected.seconds + 1) }) },
    { label: t('menu.shorter'), disabled: !selected, onClick: () => selected && change({ seconds: clampSeconds(selected.seconds - 1) }) },
    null,
    { label: t('menu.delete'), info: t('menu.deleteKey'), disabled: !selected, onClick: remove },
  ];

  const task = (label: string, onClick: () => void, isDisabled = false) => (
    <li>
      <button type="button" disabled={isDisabled} onClick={onClick}>
        {label}
      </button>
    </li>
  );

  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('menu.file'),
            items: [
              { label: t('menu.new'), info: 'Ctrl+N', onClick: newDocument },
              { label: t('menu.open'), info: 'Ctrl+O', onClick: openDocument },
              { label: t('menu.save'), info: 'Ctrl+S', onClick: () => save() },
              { label: t('menu.saveAs'), onClick: saveAs },
              null,
              { label: t('menu.export'), disabled: !hasClips, onClick: () => setDialog('export') },
              null,
              { label: t('menu.import'), info: 'Ctrl+I', onClick: () => setDialog('pictures') },
              { label: t('menu.importMusic'), onClick: () => setDialog('music') },
              null,
              { label: t('menu.exit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
            ],
          },
          { label: t('menu.edit'), items: [{ label: t('menu.undo'), info: 'Ctrl+Z', disabled: past.length === 0, onClick: undo }, { label: t('menu.redo'), info: 'Ctrl+Y', disabled: future.length === 0, onClick: redo }, null, { label: t('menu.delete'), disabled: !selected, onClick: remove }] },
          {
            label: t('menu.view'),
            items: [
              { label: t('menu.tasks'), mark: showsTasks && 'check', onClick: () => setShowsTasks(!showsTasks) },
              null,
              { label: t('menu.storyboard'), mark: !isTimeline && 'bullet', info: 'Ctrl+T', onClick: () => setIsTimeline(false) },
              { label: t('menu.timeline'), mark: isTimeline && 'bullet', info: 'Ctrl+T', onClick: () => setIsTimeline(true) },
            ],
          },
          {
            label: t('menu.tools'),
            items: [
              { label: t('tasks.title'), onClick: () => setDialog('title') },
              { label: t('tasks.effects'), onClick: () => setPane('effects') },
              { label: t('tasks.transitions'), onClick: () => setPane('transitions') },
            ],
          },
          { label: t('menu.clip'), items: [{ label: t('menu.add'), info: 'Ctrl+D', disabled: !picture, onClick: () => picture && addPicture(picture) }, null, ...clipMenu] },
          { label: tCommon('helpMenu'), items: [{ label: t('menu.help'), onClick: () => openHelp('movie') }, null, { label: t('menu.about'), onClick: () => setDialog('about') }] },
        ]}
      />

      <div className={styles.top}>
        {showsTasks && (
          <nav className={styles.tasks} aria-label={t('tasks.heading')}>
            <h2>{t('tasks.heading')}</h2>
            <h3>1. {t('tasks.import')}</h3>
            <ul>
              {task(t('tasks.pictures'), () => setDialog('pictures'))}
              {task(t('tasks.music'), () => setDialog('music'))}
            </ul>
            <h3>2. {t('tasks.edit')}</h3>
            <ul>
              {task(t('tasks.collection'), () => setPane('collection'))}
              {task(t('tasks.effects'), () => setPane('effects'))}
              {task(t('tasks.transitions'), () => setPane('transitions'))}
              {task(t('tasks.title'), () => setDialog('title'))}
            </ul>
            <h3>3. {t('tasks.finish')}</h3>
            <ul>{task(t('tasks.save'), () => setDialog('export'), !hasClips)}</ul>
          </nav>
        )}
        <section className={styles.collection}>
          <header>
            <strong>{t(`pane.${pane}.name`)}</strong>
            <span>{t(`pane.${pane}.note`)}</span>
          </header>
          <div className={styles.items} role="listbox" aria-label={t(`pane.${pane}.name`)}>
            {pane === 'collection' &&
              pictures.map((path) => (
                <button
                  key={path}
                  type="button"
                  role="option"
                  aria-selected={path === picture}
                  onClick={() => setPicture(path)}
                  onDoubleClick={() => addPicture(path)}
                  {...dragSource({ kind: 'picture', path })}
                >
                  <span className={styles.thumb}>{sources.get(path) ? <img src={sources.get(path)!} alt="" draggable={false} /> : '×'}</span>
                  {withoutExtension(path)}
                </button>
              ))}
            {pane === 'effects' &&
              EFFECTS.slice(1).map((effect) => (
                <button key={effect} type="button" role="option" aria-selected={selected?.effect === effect} disabled={!hasClips} onDoubleClick={() => change({ effect })} {...dragSource({ kind: 'effect', effect })}>
                  <span className={styles.thumb}>
                    <ClipView clip={{ id: 0, kind: 'picture', path: pictures[0], seconds: 1, effect, transition: 'none' }} progress={effect === 'fadeIn' ? 0.15 : effect === 'fadeOut' ? 0.85 : 0.6} />
                  </span>
                  {t(`effect.${effect}`)}
                </button>
              ))}
            {pane === 'transitions' &&
              TRANSITIONS.slice(1).map((transition) => (
                <button
                  key={transition}
                  type="button"
                  role="option"
                  aria-selected={selected?.transition === transition}
                  disabled={movie.clips.length < 2}
                  onDoubleClick={() => selectedIndex > 0 && change({ transition })}
                  {...dragSource({ kind: 'transition', transition })}
                >
                  <span className={`${styles.thumb} ${styles.sample}`} data-transition={transition}>
                    <i />
                  </span>
                  {t(`transition.${transition}`)}
                </button>
              ))}
          </div>
        </section>
        <section className={styles.monitor}>
          <MovieScreen movie={movie} time={playback.time} label={t('player.screen')} />
          <Controls playback={playback} />
        </section>
      </div>

      <div className={styles.stripBar}>
        <button type="button" onClick={() => setIsTimeline(!isTimeline)}>
          {t(isTimeline ? 'showStoryboard' : 'showTimeline')}
        </button>
        <span>
          {movie.music ? (
            <>
              ♪ {withoutExtension(movie.music)}{' '}
              <button type="button" onClick={() => edit({ ...movie, music: null })}>
                {t('removeMusic')}
              </button>
            </>
          ) : (
            t('noMusic')
          )}
        </span>
      </div>
      <div className={`${styles.strip} ${isTimeline ? styles.timeline : ''}`} role="listbox" aria-label={t(isTimeline ? 'menu.timeline' : 'menu.storyboard')} {...dropZone(movie.clips.length)}>
        {movie.clips.map((clip, index) => (
          <React.Fragment key={clip.id}>
            {!isTimeline && index > 0 && (
              <span className={styles.joint} data-on={clip.transition !== 'none' || undefined} title={t(`transition.${clip.transition}`)}>
                <i />
              </span>
            )}
            <div
              role="option"
              tabIndex={-1}
              aria-label={clip.kind === 'title' ? clip.text : withoutExtension(clip.path ?? '')}
              aria-selected={clip.id === clipId}
              data-drop={(dropIndex === index && drag?.kind) || undefined}
              className={styles.cell}
              style={isTimeline ? { width: clip.seconds * SECOND_WIDTH } : undefined}
              title={`${clip.kind === 'title' ? clip.text : withoutExtension(clip.path ?? '')} (${formatDuration(clip.seconds)})`}
              onClick={() => select(clip)}
              onDoubleClick={() => clip.kind === 'title' && setDialog('editTitle')}
              onContextMenu={(event) => {
                event.preventDefault();
                select(clip);
                setMenu({ x: event.clientX, y: event.clientY });
              }}
              {...dragSource({ kind: 'clip', id: clip.id })}
              {...dropZone(index)}
            >
              <span className={styles.thumb}>
                <ClipView clip={clip} />
                {clip.effect !== 'none' && <b title={t(`effect.${clip.effect}`)}>★</b>}
              </span>
              <span>{clip.kind === 'title' ? clip.text : withoutExtension(clip.path ?? '')}</span>
              {isTimeline && <i className={styles.edge} draggable={false} onPointerDown={stretch(clip)} onDragStart={(event) => event.preventDefault()} />}
            </div>
          </React.Fragment>
        ))}
        {!isTimeline && Array.from({ length: Math.max(1, 6 - movie.clips.length) }, (_, index) => <span key={index} className={styles.slot} data-drop={(index === 0 && dropIndex === movie.clips.length && drag?.kind === 'picture') || undefined} />)}
        {!hasClips && <p>{t('hint')}</p>}
        {isTimeline && hasClips && <i className={styles.playhead} style={{ left: 4 + playback.time * SECOND_WIDTH }} />}
      </div>

      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          {clipMenu
            .filter((entry) => !entry?.items)
            .map((entry, index) => (entry ? <MenuItem key={index} label={entry.label} disabled={entry.disabled} onClick={entry.onClick} /> : <MenuSeparator key={index} />))}
        </ContextMenu>
      )}
      {dialogs}
      {dialog === 'pictures' && (
        <FileDialog
          windowId={windowId}
          mode="open"
          initialDirectory={SPECIAL_PATHS.myPictures}
          filters={[{ label: t('pictureFiles'), extensions: [...IMAGE_EXTENSIONS] }]}
          onSelect={(path) => {
            setPictures([...new Set([...pictures, path])]);
            setPicture(path);
            setPane('collection');
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'music' && (
        <FileDialog
          windowId={windowId}
          mode="open"
          initialDirectory={SPECIAL_PATHS.myMusic}
          filters={[{ label: t('musicFiles'), extensions: [...AUDIO_EXTENSIONS] }]}
          onSelect={(music) => {
            edit({ ...movie, music });
            tried('film-voix-en-bande-son');
            setDialog(null);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'export' && (
        <FileDialog
          windowId={windowId}
          mode="save"
          initialName={`${t('movieName')}.${MOVIE_EXTENSION}`}
          filters={[{ label: t('player.movies'), extensions: [MOVIE_EXTENSION] }]}
          onSelect={(path) => {
            setDialog(null);
            try {
              useFsStore.getState().writeFile(path, writeMovie(movie));
              setExported(path);
            } catch (error) {
              setFailure(fsErrorMessage(error));
            }
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {(dialog === 'title' || (dialog === 'editTitle' && selected)) && (
        <TitleDialog
          windowId={windowId}
          clip={dialog === 'editTitle' ? (selected ?? undefined) : undefined}
          canInsertBefore={selectedIndex > 0}
          onSubmit={(clip, place) => {
            if (dialog === 'editTitle') change(clip);
            else edit(insertClip(movie, clip, { start: 0, before: selectedIndex, end: movie.clips.length }[place]));
            tried('film-diaporama-titre');
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('menu.about')} program={program} icon={MovieIcon} onClose={() => setDialog(null)} />}
      {exported && (
        <MessageBox
          windowId={windowId}
          title={program}
          icon="info"
          message={t('exported', { name: getBaseName(exported) })}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => {
            void useAppsStore.getState().launchApp('mplayer2.exe', { path: exported } satisfies DocumentLaunchArgs);
            setExported(null);
          }}
          cancelLabel={tCommon('dialog.no')}
          onCancel={() => setExported(null)}
        />
      )}
      {failure && <MessageBox windowId={windowId} title={program} icon="error" message={failure} confirmLabel={tCommon('dialog.ok')} onConfirm={() => setFailure(null)} />}
    </div>
  );
};
