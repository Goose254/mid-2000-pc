import { FIXED_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { StylePatcherWindow } from './components/MainWindow';

/** « UXTheme Multi-Patcher », tel qu'on le passait pour installer des thèmes d'amateurs. */
export const StylePatcherApp = singleWindowApp(StylePatcherWindow, FIXED_WINDOW);
