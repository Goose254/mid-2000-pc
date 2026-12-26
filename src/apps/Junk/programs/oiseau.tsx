import type { NativeProgram } from '@/apps/Shareware/native';
import { useLayersStore } from '@/common/stores/layersStore';
import { Bird } from '../Bird';

/** Un rouge-gorge sur sa branche, qui chante tous les quarts d'heure. */
const oiseau: NativeProgram = {
  staysInTray: true,
  start: ({ pid, quit }) => {
    const layer = `${pid}-oiseau`;
    useLayersStore.getState().show(layer, <Bird onQuit={quit} />);
    return { stop: () => useLayersStore.getState().hide(layer) };
  },
};

export default oiseau;
