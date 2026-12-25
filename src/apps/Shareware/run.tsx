/** Met en marche un programme d'Essayez-Moi : une minute sans licence, puis on demande ce qu'on fait. */
import type { ProgramLaunchArgs } from '@/apps/Programs/launch';
import type { ProgramFile } from '@/apps/Programs/exe/format';
import { useAppsStore } from '@/common/stores/appsStore';
import { useLayersStore } from '@/common/stores/layersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import type { AppInstanceControl } from '@/common/types/appTemplate';
import { isShareware, SharewareId } from './catalog';
import { hasLicence, useLicencesStore } from './licences';
import type { NativeControl, NativeHost, NativeProgram } from './native';
import { sharewareText } from './texts';
import { TrialBar } from './TrialBar';
import { TrialOver } from './TrialOver';
import { centered, endsWith } from './windows';

/** Durée d'un essai. */
export const TRIAL_MS = 60_000;
const OVER_SIZE = { width: 420, height: 246 };

const programs = import.meta.glob<NativeProgram>('./*/main.tsx', { import: 'default' });

/** Programmes en marche : un seul exemplaire de chacun, quel que soit le nom du fichier. */
const running = new Map<SharewareId, NativeControl | null>();

const control = (program: NativeProgram, id: SharewareId, pid: string, file: ProgramFile, path: string): AppInstanceControl => {
  const { name } = file.about;
  const overId = `${pid}_over`;
  const layerId = `${pid}-trial`;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const host: NativeHost = {
    pid,
    path,
    name,
    icon: file.icon,
    quit: () => useAppsStore.getState().killInstance(pid),
    begins: () => timer !== undefined && startTrial(),
  };

  const stopTrial = () => {
    clearTimeout(timer);
    timer = undefined;
    useLayersStore.getState().hide(layerId);
  };
  const startTrial = () => {
    clearTimeout(timer);
    timer = setTimeout(end, TRIAL_MS);
    tried('essai-une-minute');
    useLayersStore.getState().show(layerId, <TrialBar name={name} icon={file.icon} endsAt={Date.now() + TRIAL_MS} onQuit={host.quit} />);
  };
  const end = () => {
    // Sa boîte s'ouvre avant : un programme dont la dernière fenêtre se ferme se termine.
    useWindowsStore.getState().openWindow(overId, pid, sharewareText('trial.title', { name }), <TrialOver id={id} name={name} icon={file.icon} onAgain={begin} onQuit={host.quit} />, <img src={file.icon} alt="" />, {
      ...centered(OVER_SIZE),
      fixedSize: true,
      buttons: { minimize: { visible: true, enabled: true }, maximize: { visible: true, enabled: false } },
    });
    endsWith(overId, host.quit);
    stopTrial();
    running.get(id)?.stop();
    running.set(id, null);
  };
  const begin = () => {
    stopTrial();
    if (!running.get(id)) running.set(id, program.start(host));
    useWindowsStore.getState().closeWindow(overId);
    if (!program.isUnlimited && !hasLicence(id)) startTrial();
  };

  // La licence arrive pendant l'essai, ou juste après : le programme repart, pour de bon.
  let hadLicence = hasLicence(id);
  const forgetLicence = useLicencesStore.subscribe(() => {
    const has = hasLicence(id);
    if (has !== hadLicence) {
      hadLicence = has;
      begin();
    }
  });
  begin();

  return {
    killInstance: () => {
      forgetLicence();
      stopTrial();
      running.get(id)?.stop();
      running.delete(id);
    },
    reopen: () => running.get(id)?.show?.(),
    staysInTray: program.staysInTray,
  };
};

/** De quoi le mettre en marche ; `null` s'il l'est déjà, et il se montre. */
export const loadNative = async (id: string): Promise<((pid: string, file: ProgramFile, args: ProgramLaunchArgs) => AppInstanceControl) | null> => {
  const load = isShareware(id) ? programs[`./${id}/main.tsx`] : undefined;
  if (!load || !isShareware(id)) throw new Error(`Programme inconnu : ${id}`);
  if (running.has(id)) {
    running.get(id)?.show?.();
    return null;
  }
  const program = await load();
  return (pid, file, { path }) => control(program, id, pid, file, path);
};
