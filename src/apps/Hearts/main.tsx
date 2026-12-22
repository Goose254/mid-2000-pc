import { FIXED_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { HeartsMainWindow } from './components/MainWindow';

/** La Dame de Pique (`mshearts.exe`). */
export const HeartsApp = singleWindowApp(HeartsMainWindow, FIXED_WINDOW);
