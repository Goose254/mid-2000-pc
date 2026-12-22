import { FIXED_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { HeavyWeatherMainWindow } from './components/MainWindow';

/** « Gros Temps » (`grostemps.exe`), un flipper original. */
export const HeavyWeatherApp = singleWindowApp(HeavyWeatherMainWindow, FIXED_WINDOW);
