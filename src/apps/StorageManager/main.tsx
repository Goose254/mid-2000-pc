import { singleWindowApp } from '@/apps/singleWindowApp';
import { StorageManagerMainWindow } from './components/MainWindow';

/** Gestion du stockage local (`stormgmt.msc`). */
export const StorageManagerApp = singleWindowApp(StorageManagerMainWindow);
