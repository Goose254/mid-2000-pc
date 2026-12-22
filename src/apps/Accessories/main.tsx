import { FIXED_WINDOW, SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { NarratorMainWindow } from './components/Narrator';
import { OnScreenKeyboardMainWindow } from './components/OnScreenKeyboard';

/** Accessoires du dossier « Accessibilité ». */
export const NarratorApp = singleWindowApp(NarratorMainWindow, SHEET_WINDOW);
export const OnScreenKeyboardApp = singleWindowApp(OnScreenKeyboardMainWindow, { ...FIXED_WINDOW, alwaysOnTop: true });
