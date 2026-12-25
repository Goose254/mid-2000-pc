import { logEvent } from './stores/eventLogStore';
import { startServices } from './stores/servicesStore';
import { useShellStore } from './stores/shellStore';
import { useSystemStore } from './stores/systemStore';
import { noteMoment, tried } from './tips/triedStore';
import { startVisualStyles } from './visualStyles/visualStyles';

/** Windows vient de se charger, avec les options de `boot.ini` ou du menu F8 : services, journal, mode sans échec. */
export const onWindowsStarted = (flags: string[] = []): void => {
  const safeBoot = flags.find((flag) => flag.startsWith('/SAFEBOOT'));
  const isPromptShell = safeBoot?.includes('ALTERNATESHELL') ?? false;
  useSystemStore.setState({ isSafeMode: safeBoot !== undefined, isPromptShell });
  useShellStore.setState({ isRunning: !isPromptShell });
  if (safeBoot) tried('f8-mode-sans-echec');
  startServices();
  startVisualStyles();
  noteMoment('start');
  logEvent('system', 'info', 'EventLog', 6009, 'version');
  logEvent('system', 'info', 'EventLog', 6005, 'started');
  logEvent('application', 'info', 'SecurityCenter', 1800, 'security');
};
