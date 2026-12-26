import type { NativeProgram } from '@/apps/Shareware/native';
import { useAppsStore } from '@/common/stores/appsStore';

/** Le programme d'une barre d'outils : elle vit dans Internet Explorer, il ne fait que l'ouvrir. */
const barre: NativeProgram = {
  start: ({ quit }) => {
    useAppsStore.getState().launchApp('iexplore.exe');
    queueMicrotask(quit);
    return { stop: () => undefined };
  },
};

export default barre;
