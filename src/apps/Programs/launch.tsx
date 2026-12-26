/** Lancement d'un programme du disque virtuel ; chargé à la demande par `openPath`. */
import { getBaseName, normalizePath, useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import { recordUse } from '@/common/stores/programUseStore';
import { useRecentDocumentsStore } from '@/common/stores/recentDocumentsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import type { AppInstanceControl, AppTemplate } from '@/common/types/appTemplate';
import { junkOf } from '../Junk/catalog';
import { FIXED_WINDOW, SingleWindowProps } from '../singleWindowApp';
import { ProgramWindow } from './components/ProgramWindow';
import type { ProgramFile } from './exe/format';
import { programAt } from './exe/programFile';
import { useProgramNoticesStore } from './runtime/noticesStore';
import { runningPrograms } from './runtime/processes';
import { ProgramProcess } from './runtime/ProgramProcess';
import { SetupWindow } from './setup/SetupWindow';
import { UninstallWindow } from './setup/UninstallWindow';

export interface ProgramLaunchArgs {
  path: string;
  /** Document à ouvrir. */
  document?: string;
}

/** Curseur « flèche + sablier » ; rend de quoi l'enlever, une seule fois. */
const showHourglass = (): (() => void) => {
  const change = (by: number) => useAppsStore.setState((state) => ({ pendingLaunches: state.pendingLaunches + by }));
  change(1);
  let isShown = true;
  return () => {
    if (isShown) change(-1);
    isShown = false;
  };
};

const runProgram = (pid: string, file: ProgramFile, { path, document = '' }: ProgramLaunchArgs): AppInstanceControl => {
  const openWindow = (process: ProgramProcess) =>
    useWindowsStore.getState().openWindow(
      process.windowId,
      pid,
      process.view.getState().title,
      <ProgramWindow process={process} pid={pid} />,
      <img src={file.icon} alt="" />,
      { size: { width: (process.view.getState().size?.[0] ?? 0) + 6, height: (process.view.getState().size?.[1] ?? 0) + 74 }, ...FIXED_WINDOW }
    );
  const process: ProgramProcess = new ProgramProcess({ pid, path, file, document, onWindow: () => openWindow(process), onReady: showHourglass(), onRestart: () => void start(file, { path }) });
  runningPrograms.set(pid, process);
  return {
    killInstance: () => {
      runningPrograms.delete(pid);
      process.dispose();
    },
  };
};

/** Installation et désinstallation : des assistants de Windows, sans code du programme. */
const openAssistant = (pid: string, file: ProgramFile, { path }: ProgramLaunchArgs): AppInstanceControl => {
  const windowId = `${pid}_main`;
  const isSetup = file.kind === 'setup';
  const Assistant = isSetup ? SetupWindow : UninstallWindow;
  useWindowsStore.getState().openWindow(windowId, pid, file.about.name, <Assistant windowId={windowId} path={path} file={file} />, <img src={file.icon} alt="" />, {
    size: isSetup ? { width: 503, height: 389 } : { width: 420, height: 190 },
    ...FIXED_WINDOW,
  });
  return { killInstance: () => undefined };
};

type Run = (pid: string, file: ProgramFile, args: ProgramLaunchArgs) => AppInstanceControl;

/** Le code d'un programme d'Essayez-Moi est celui de la simulation, chargé à part ; `null` s'il tourne déjà. */
const loadNative = async (id: string): Promise<Run | null> => {
  const hideHourglass = showHourglass();
  try {
    // Les programmes que Kévin a laissés chez Mamie Josette ne se louent pas à la minute.
    if (junkOf(id)) return await (await import('../Junk/run')).loadJunk(id);
    return await (await import('../Shareware/run')).loadNative(id);
  } finally {
    hideHourglass();
  }
};

const start = async (file: ProgramFile, args: ProgramLaunchArgs): Promise<void> => {
  // Le nom du fichier est celui du processus, même renommé.
  const id = getBaseName(args.path).toLowerCase();
  const { icon, native } = file;
  if (file.kind === 'program') recordUse(file.about.id);
  const run: Run | null = file.kind !== 'program' ? openAssistant : native ? await loadNative(native.id) : runProgram;
  if (!run) return;
  const template: AppTemplate<SingleWindowProps<ProgramLaunchArgs>, ProgramLaunchArgs> = {
    id,
    nameKey: id,
    icons: { large: icon, medium: icon, small: icon, xsmall: icon },
    multiInstance: !native || file.kind !== 'program',
    MainWindow: () => null,
    init: (pid) => run(pid, file, args),
  };
  useAppsStore.getState().startApp(template as AppTemplate<never, ProgramLaunchArgs>, args);
};

/** Lance le programme que contient ce fichier ; `openPath` a déjà vérifié qu'il est valide. */
export const launchProgram = ({ path, document }: ProgramLaunchArgs): void => {
  const file = programAt(path);
  const node = useFsStore.getState().node(path);
  if (!file || node?.type !== 'file') return;
  if (document) useRecentDocumentsStore.getState().add(document);
  const args = { path: normalizePath(path), ...(document && { document }) };
  if (node.fromInternet) useProgramNoticesStore.getState().show({ type: 'untrusted', path: args.path, file, run: () => void start(file, args) });
  else void start(file, args);
};
