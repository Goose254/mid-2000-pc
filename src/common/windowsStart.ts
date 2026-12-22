import { useFsStore } from './fs';
import { BOOT_INI_PATH, hasBootFlag } from './bootIni';
import { logEvent } from './stores/eventLogStore';
import { startServices } from './stores/servicesStore';
import { useSystemStore } from './stores/systemStore';

/** Windows vient de se charger : services, journal, et mode sans échec si `boot.ini` le demande. */
export const onWindowsStarted = (): void => {
  const fs = useFsStore.getState();
  const boot = fs.exists(BOOT_INI_PATH) ? fs.readFile(BOOT_INI_PATH) : '';
  useSystemStore.setState({ isSafeMode: hasBootFlag(boot, '/SAFEBOOT') });
  startServices();
  logEvent('system', 'info', 'EventLog', 6009, 'version');
  logEvent('system', 'info', 'EventLog', 6005, 'started');
  logEvent('application', 'info', 'SecurityCenter', 1800, 'security');
};
