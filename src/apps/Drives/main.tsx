import { FIXED_WINDOW, SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { AutoPlayWindow } from './components/AutoPlayWindow';
import { BurnWindow } from './components/BurnWindow';
import { FormatWindow } from './components/FormatWindow';
import { InsertWindow } from './components/InsertWindow';
import { SafeRemovalWindow } from './components/SafeRemovalWindow';
import { WindowsSetupWindow } from './components/WindowsSetupWindow';
import type { BurnLaunchArgs, DriveLaunchArgs } from './launchArgs';

export type { BurnLaunchArgs, DriveLaunchArgs } from './launchArgs';

/** Programmes des lecteurs amovibles : disquette, CD et clé USB. */
export const FormatApp = singleWindowApp<DriveLaunchArgs>(FormatWindow, SHEET_WINDOW);
export const InsertApp = singleWindowApp<DriveLaunchArgs>(InsertWindow, SHEET_WINDOW);
export const AutoPlayApp = singleWindowApp<DriveLaunchArgs>(AutoPlayWindow, SHEET_WINDOW);
export const BurnApp = singleWindowApp<BurnLaunchArgs>(BurnWindow, SHEET_WINDOW);
export const SafeRemovalApp = singleWindowApp(SafeRemovalWindow, SHEET_WINDOW);
export const WindowsSetupApp = singleWindowApp(WindowsSetupWindow, FIXED_WINDOW);
