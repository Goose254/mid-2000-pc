import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './movie.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { getBaseName, useFsStore } from '@/common/fs';
import { fsErrorMessage } from '@/common/fs/operations';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import PlayerIcon from '@/assets/program-icons/WMM2RES.dll_14_128-7.png';
import { EMPTY_MOVIE, Movie, MOVIE_EXTENSION, readMovie } from '../movie';
import { usePlayback } from '../usePlayback';
import { Controls } from './Controls';
import { MovieScreen } from './MovieScreen';

/** Le petit lecteur (`mplayer2.exe`) : il passe les films enregistrés par Movie Maker. */
export const PlayerWindow: React.FC<SingleWindowProps<DocumentLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('MovieMaker', { keyPrefix: 'player' });
  const { t: tCommon } = useTranslation();
  const [path, setPath] = useState(args?.path ?? null);
  const [movie, setMovie] = useState<Movie>(EMPTY_MOVIE);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'open' | 'about' | null>(null);
  const playback = usePlayback(movie);
  const program = tCommon('apps.moviePlayer');
  const { play, pause, isPlaying } = playback;

  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { title: path ? `${getBaseName(path)} - ${program}` : program });
  }, [windowId, path, program]);

  useEffect(() => {
    if (!path) return;
    try {
      const content = useFsStore.getState().readFile(path);
      setMovie(readMovie(content));
    } catch (reason) {
      setMovie(EMPTY_MOVIE);
      setError(reason instanceof Error && reason.message === 'invalid' ? t('invalid') : fsErrorMessage(reason));
    }
  }, [path, t]);

  // Un film ouvert commence tout seul.
  useEffect(() => {
    if (movie.clips.length > 0) play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movie]);

  const toggle = isPlaying ? pause : play;
  useWindowKeys(windowId, { ' ': toggle, 'Ctrl+O': () => setDialog('open') }, dialog === null && error === null);

  return (
    <div className={styles.player}>
      <MenuBar
        menus={[
          {
            label: t('file'),
            items: [
              { label: t('open'), info: 'Ctrl+O', onClick: () => setDialog('open') },
              null,
              { label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
            ],
          },
          {
            label: t('play'),
            items: [
              { label: t(isPlaying ? 'pause' : 'playPause'), info: t('space'), disabled: playback.duration === 0, onClick: toggle },
              { label: t('stop'), disabled: playback.duration === 0, onClick: playback.stop },
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <MovieScreen movie={movie} time={playback.time} label={t('screen')} />
      <Controls playback={playback} />
      {dialog === 'open' && (
        <FileDialog
          windowId={windowId}
          mode="open"
          filters={[{ label: t('movies'), extensions: [MOVIE_EXTENSION] }]}
          onSelect={(next) => {
            setDialog(null);
            setPath(next);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('about')} program={program} icon={PlayerIcon} onClose={() => setDialog(null)} />}
      {error && <MessageBox windowId={windowId} title={program} icon="error" message={error} confirmLabel={tCommon('dialog.ok')} onConfirm={() => setError(null)} />}
    </div>
  );
};
