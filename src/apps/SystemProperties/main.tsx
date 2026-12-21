import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { SystemPropertiesMainWindow } from './components/MainWindow';

/** « Propriétés système » (`sysdm.cpl`). */
export const SystemPropertiesApp = singleWindowApp(SystemPropertiesMainWindow, SHEET_WINDOW);
