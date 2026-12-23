import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { RemoteShutdownMainWindow } from './components/MainWindow';

/** « Arrêt à distance » : la fenêtre de `shutdown -i`. */
export const RemoteShutdownApp = singleWindowApp(RemoteShutdownMainWindow, SHEET_WINDOW);
