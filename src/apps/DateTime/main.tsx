import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { DateTimeMainWindow } from './components/MainWindow';

/** « Date et heure » (`timedate.cpl`). */
export const DateTimeApp = singleWindowApp(DateTimeMainWindow, SHEET_WINDOW);
