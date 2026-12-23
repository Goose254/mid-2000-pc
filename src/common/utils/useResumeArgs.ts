import { useEffect, useRef } from 'react';
import { useWindowsStore } from '../stores/windowsStore';

/** Dit comment rouvrir la fenêtre où elle en est, si la session change d'écran. */
export const useResumeArgs = (windowId: string, getArgs: () => unknown): void => {
  const latest = useRef(getArgs);
  latest.current = getArgs;
  useEffect(() => useWindowsStore.getState().updateWindow(windowId, { resumeArgs: () => latest.current() }), [windowId]);
};
