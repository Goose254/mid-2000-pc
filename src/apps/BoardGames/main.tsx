import { FIXED_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { CheckersMainWindow } from './components/CheckersWindow';
import { ReversiMainWindow } from './components/ReversiWindow';

/** Reversi (`reversi.exe`). */
export const ReversiApp = singleWindowApp(ReversiMainWindow, FIXED_WINDOW);
/** Dames (`checkers.exe`). */
export const CheckersApp = singleWindowApp(CheckersMainWindow, FIXED_WINDOW);
