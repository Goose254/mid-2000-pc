import { singleWindowApp } from '@/apps/singleWindowApp';
import { MediaPlayerMainWindow } from './components/MainWindow';
import { usePlayerStore } from './playerStore';
import { describeTrack } from './tracks';

export interface MediaPlayerLaunchArgs {
  /** Morceau à lire. */
  path?: string;
  /** Liste à lire (« Lire tout »). */
  paths?: string[];
}

const open = (args?: MediaPlayerLaunchArgs): void => {
  const paths = args?.paths ?? (args?.path === undefined ? [] : [args.path]);
  if (paths.length === 0) return;
  usePlayerStore.getState().setTracks(paths.map((path) => describeTrack(path)));
  usePlayerStore.getState().play(0);
};

const app = singleWindowApp<MediaPlayerLaunchArgs>(MediaPlayerMainWindow, { isFrameless: !usePlayerStore.getState().settings.showsMenuBar });

/** Lecteur Windows Media (`wmplayer.exe`). */
export const MediaPlayerApp: typeof app = {
  ...app,
  init: function (pid, args) {
    app.init.call(this, pid, args);
    open(args);
    // Une seule fenêtre : ouvrir un autre morceau change la liste en cours.
    return { killInstance: () => usePlayerStore.getState().setTracks([]), reopen: (next) => open(next as MediaPlayerLaunchArgs) };
  },
};
