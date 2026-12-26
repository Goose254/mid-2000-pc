import { useFsStore } from '@/common/fs';
import { useInstalledProgramsStore } from '@/common/stores/installedProgramsStore';
import { BarId, BARS, nativeId } from './catalog';

/** Barres installées, et dont le programme est toujours sur le disque. */
export const installedBars = (): BarId[] => {
  const { programs } = useInstalledProgramsStore.getState().settings;
  return BARS.filter((bar) => programs.some(({ id, exe }) => id === nativeId(bar) && useFsStore.getState().exists(exe)));
};
