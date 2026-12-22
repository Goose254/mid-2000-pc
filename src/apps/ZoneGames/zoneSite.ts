import type { InternetExplorerLaunchArgs } from '@/apps/InternetExplorer/main';
import { useAppsStore } from '@/common/stores/appsStore';

/** Le site de la Zone s'ouvre dans l'Internet Explorer du bureau. */
export const openZoneSite = (): void => void useAppsStore.getState().launchApp('iexplore.exe', { url: 'http://zone.msn.com/' } satisfies InternetExplorerLaunchArgs);
