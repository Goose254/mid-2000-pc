import { FIXED_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { MagnifierMainWindow } from './components/MainWindow';

/** Loupe (`magnify.exe`). */
export const MagnifierApp = singleWindowApp(MagnifierMainWindow, FIXED_WINDOW);
