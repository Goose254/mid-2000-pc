import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { SoundsMainWindow } from './components/MainWindow';

/** « Sons et périphériques audio » (`mmsys.cpl`). */
export const SoundsApp = singleWindowApp(SoundsMainWindow, SHEET_WINDOW);
