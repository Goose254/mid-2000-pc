import { singleWindowApp } from '@/apps/singleWindowApp';
import { MovieMakerWindow } from './components/MainWindow';
import { PlayerWindow } from './components/PlayerWindow';

/** Windows Movie Maker (`moviemk.exe`). */
export const MovieMakerApp = singleWindowApp(MovieMakerWindow);

/** Le petit Lecteur Windows Media (`mplayer2.exe`), pour les films. */
export const MoviePlayerApp = singleWindowApp(PlayerWindow);
