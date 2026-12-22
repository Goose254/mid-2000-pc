import { singleWindowApp } from '@/apps/singleWindowApp';
import { ClipBookMainWindow } from './components/MainWindow';

/** Gestionnaire de l'Album (`clipbrd.exe`). */
export const ClipBookApp = singleWindowApp(ClipBookMainWindow);
