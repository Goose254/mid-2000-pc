import { FIXED_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { SystemRestoreMainWindow } from './components/MainWindow';

/** Restauration du système (`rstrui.exe`). */
export const SystemRestoreApp = singleWindowApp(SystemRestoreMainWindow, FIXED_WINDOW);
