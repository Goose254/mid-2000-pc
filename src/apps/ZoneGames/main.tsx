import { singleWindowApp } from '@/apps/singleWindowApp';
import { BackgammonMainWindow } from './components/BackgammonWindow';
import { SpadesMainWindow } from './components/SpadesWindow';

/** Atout Pique sur Internet (`shvlzm.exe`). */
export const SpadesApp = singleWindowApp(SpadesMainWindow);
/** Backgammon sur Internet (`bckgzm.exe`). */
export const BackgammonApp = singleWindowApp(BackgammonMainWindow);
