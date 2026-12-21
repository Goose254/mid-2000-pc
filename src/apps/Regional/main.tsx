import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { RegionalMainWindow } from './components/MainWindow';

/** « Options régionales et linguistiques » (`intl.cpl`). */
export const RegionalApp = singleWindowApp(RegionalMainWindow, SHEET_WINDOW);
