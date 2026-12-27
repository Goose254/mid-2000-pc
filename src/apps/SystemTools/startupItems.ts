/** Ce que Windows lance à l'ouverture de la session : le dossier « Démarrage », puis les clés `Run` du Registre. */
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { openPath } from '@/apps/openPath';
import { useFsStore } from '@/common/fs';
import { currentMachine, isGuest } from '@/common/network/machine';
import { useStartupStore } from '@/common/stores/startupStore';
import { tried } from '@/common/tips/triedStore';
import { runCommand } from '@/components/organisms/RunDialog/runCommand';
import { allValues, isCustomValue } from './registry';

export interface StartupItem {
  /** Nom sous lequel l'Utilitaire de configuration système le retient, une fois désactivé. */
  id: string;
  name: string;
  /** Fichier du dossier « Démarrage » ; absent pour une valeur du Registre. */
  path?: string;
  command: string;
  location: string;
  /** Valeur du Registre qui n'y était pas à l'installation de Windows. */
  isAdded?: boolean;
}

const RUN = '\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const RUN_KEYS = Object.entries({ HKLM: 'HKEY_LOCAL_MACHINE', HKCU: 'HKEY_CURRENT_USER' }).map(([short, hive]) => ({ location: short + RUN, key: (hive + RUN).toLowerCase() }));

export const startupItems = (): StartupItem[] => {
  const fs = useFsStore.getState();
  const files = fs.exists(SPECIAL_PATHS.startup) ? fs.readDir(SPECIAL_PATHS.startup) : [];
  return [
    ...files.map(({ name, path }): StartupItem => ({
      id: name,
      name: name.replace(/\.lnk$/i, ''),
      path,
      command: /\.lnk$/i.test(name) ? fs.readFile(path) : path,
      location: 'Startup',
    })),
    ...RUN_KEYS.flatMap(({ location, key }) =>
      allValues()
        .filter(({ path, name, data }) => path.toLowerCase() === key && name !== '' && data !== '')
        .map((value): StartupItem => ({ id: `${location}\\${value.name}`, name: value.name.replace(/\.exe$/i, ''), command: String(value.data), location, isAdded: isCustomValue(value) }))
    ),
  ];
};

/** Ceux que l'Utilitaire de configuration système n'a pas décochés. */
export const enabledStartupItems = (): StartupItem[] => {
  const { disabled } = useStartupStore.getState().settings;
  return startupItems().filter(({ id }) => !disabled.includes(id));
};

/** Lance tout ; un fichier disparu est passé sous silence, comme le fait Windows. */
export const runStartupItems = (): void =>
  enabledStartupItems().forEach(({ path, command, isAdded }) => {
    if (path) openPath(path);
    // `ctfmon.exe` et `rundll32.exe` tournent déjà avec Windows.
    else if (isAdded && runCommand(command) === 'opened' && !isGuest(currentMachine())) tried('registre-run');
  });
