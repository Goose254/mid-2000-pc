import { useAppsStore } from '@/common/stores/appsStore';
import type { ExtractLaunchArgs } from './launchArgs';

/** « Extraire tout... » d'un dossier compressé. */
export const extractAll = (path: string): void => void useAppsStore.getState().launchApp('zipfldr.dll', { path } satisfies ExtractLaunchArgs);
