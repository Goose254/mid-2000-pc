import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { DriverSetupWindow } from './components/MainWindow';
import type { DriverSetupLaunchArgs } from './launchArgs';

/** Programme d'installation d'un pilote : ce que contient un `.exe` de fabricant. */
export const DriverSetupApp = singleWindowApp<DriverSetupLaunchArgs>(DriverSetupWindow, SHEET_WINDOW);
