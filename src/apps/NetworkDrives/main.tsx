import { SHEET_WINDOW, singleWindowApp } from '@/apps/singleWindowApp';
import { MapWindow } from './components/MapWindow';
import { UnmapWindow } from './components/UnmapWindow';
import type { MapDriveLaunchArgs } from './launchArgs';

export type { MapDriveLaunchArgs } from './launchArgs';

/** Boîtes des lecteurs réseau (`netplwiz.dll`), ouvertes depuis le menu Outils de l'Explorateur. */
export const MapDriveApp = singleWindowApp<MapDriveLaunchArgs>(MapWindow, SHEET_WINDOW);
export const UnmapDriveApp = singleWindowApp(UnmapWindow, SHEET_WINDOW);
