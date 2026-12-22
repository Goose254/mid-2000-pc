import { FIXED_WINDOW, SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { ActivationWindow } from './components/Activation';
import { TourWindow } from './components/Tour';

/** Activation de Windows (`msoobe.exe`) et visite guidée (`tourstart.exe`). */
export const ActivationApp = singleWindowApp(ActivationWindow, SHEET_WINDOW);
export const TourApp = singleWindowApp(TourWindow, FIXED_WINDOW);
