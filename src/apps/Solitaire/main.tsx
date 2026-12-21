import { singleWindowApp } from '@/apps/singleWindowApp';
import { SolitaireMainWindow } from './components/MainWindow';

/** Solitaire (`sol.exe`). */
export const SolitaireApp = singleWindowApp(SolitaireMainWindow);
