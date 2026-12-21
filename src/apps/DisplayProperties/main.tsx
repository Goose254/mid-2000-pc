import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { DisplayMainWindow, DisplayLaunchArgs } from './components/MainWindow';

export type { DisplayLaunchArgs };

/** « Propriétés de Affichage » (`desk.cpl`). */
export const DisplayApp = singleWindowApp<DisplayLaunchArgs>(DisplayMainWindow, SHEET_WINDOW);
