/** Met en marche un programme indésirable (ou l'oiseau) : un seul exemplaire de chacun, et son fichier est retenu. */
import type { ProgramFile } from '@/apps/Programs/exe/format';
import type { ProgramLaunchArgs } from '@/apps/Programs/launch';
import type { NativeControl, NativeProgram } from '@/apps/Shareware/native';
import { lockFile, useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import type { AppInstanceControl } from '@/common/types/appTemplate';
import { junkOf, JunkId } from './catalog';

const programs = import.meta.glob<NativeProgram>('./programs/*.{ts,tsx}', { import: 'default' });
const running = new Map<JunkId, NativeControl>();

const load = (id: JunkId): Promise<NativeProgram> | undefined => {
  // Une barre d'outils n'est rien toute seule : la lancer ouvre Internet Explorer, où elle est.
  const name = ['cherche', 'smiley', 'astro'].includes(id) ? 'barre' : id;
  return (programs[`./programs/${name}.ts`] ?? programs[`./programs/${name}.tsx`])?.();
};

export const loadJunk = async (native: string): Promise<((pid: string, file: ProgramFile, args: ProgramLaunchArgs) => AppInstanceControl) | null> => {
  const id = junkOf(native);
  const loading = id && load(id);
  if (!id || !loading) throw new Error(`Programme inconnu : ${native}`);
  const program = await loading;
  if (running.has(id)) {
    running.get(id)?.show?.();
    return null;
  }
  return (pid, file, { path }) => {
    const node = useFsStore.getState().node(path);
    const unlock = node ? lockFile(node.id) : () => undefined;
    running.set(id, program.start({ pid, path, name: file.about.name, icon: file.icon, quit: () => useAppsStore.getState().killInstance(pid), begins: () => undefined }));
    return {
      killInstance: () => {
        unlock();
        running.get(id)?.stop();
        running.delete(id);
      },
      reopen: () => running.get(id)?.show?.(),
      staysInTray: program.staysInTray,
    };
  };
};
