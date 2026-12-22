import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { AccessibilityMainWindow } from './components/Accessibility';
import { AddPrinterMainWindow } from './components/AddPrinter';
import { FirewallMainWindow } from './components/Firewall';
import { FontViewerMainWindow } from './components/FontViewer';
import { GameControllersMainWindow } from './components/GameControllers';
import { KeyboardMainWindow } from './components/Keyboard';
import { MouseMainWindow } from './components/Mouse';
import { NetworkStatusMainWindow } from './components/NetworkStatus';
import { PowerMainWindow } from './components/Power';
import { PrintQueueMainWindow } from './components/PrintQueue';
import { SecurityCenterMainWindow } from './components/SecurityCenter';
import { SpeechMainWindow } from './components/Speech';
import { UpdatesMainWindow } from './components/Updates';

export type { FontViewerLaunchArgs } from './components/FontViewer';
export type { NetworkStatusLaunchArgs } from './components/NetworkStatus';
export type { PrintQueueLaunchArgs } from './components/PrintQueue';

/** Panneaux du Panneau de configuration et fenêtres de ses dossiers. */
export const MouseApp = singleWindowApp(MouseMainWindow, SHEET_WINDOW);
export const KeyboardApp = singleWindowApp(KeyboardMainWindow, SHEET_WINDOW);
export const AccessibilityApp = singleWindowApp(AccessibilityMainWindow, SHEET_WINDOW);
export const PowerApp = singleWindowApp(PowerMainWindow, SHEET_WINDOW);
export const SpeechApp = singleWindowApp(SpeechMainWindow, SHEET_WINDOW);
export const GameControllersApp = singleWindowApp(GameControllersMainWindow, SHEET_WINDOW);
export const FirewallApp = singleWindowApp(FirewallMainWindow, SHEET_WINDOW);
export const UpdatesApp = singleWindowApp(UpdatesMainWindow, SHEET_WINDOW);
export const NetworkStatusApp = singleWindowApp(NetworkStatusMainWindow, SHEET_WINDOW);
export const SecurityCenterApp = singleWindowApp(SecurityCenterMainWindow);
export const AddPrinterApp = singleWindowApp(AddPrinterMainWindow, SHEET_WINDOW);
export const PrintQueueApp = singleWindowApp(PrintQueueMainWindow);
export const FontViewerApp = singleWindowApp(FontViewerMainWindow);
