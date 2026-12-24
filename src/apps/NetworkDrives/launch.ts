/** Ce que lancent les menus de l'Explorateur et du Bureau. */
import { useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import type { MapDriveLaunchArgs } from './launchArgs';

export const mapNetworkDrive = (path?: string): void => void useAppsStore.getState().launchApp('netdrive.exe', { path } satisfies MapDriveLaunchArgs);

export const noDriveToUnmap = (): boolean => Object.keys(useFsStore.getState().network.drives).length === 0;

export const unmapNetworkDrive = (): void => void useAppsStore.getState().launchApp('netunmap.exe');
