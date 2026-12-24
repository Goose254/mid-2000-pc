import { useLayersStore } from '@/common/stores/layersStore';
import { useTaskbarStore } from '@/common/stores/taskbarStore';
import type { NativeProgram } from '../native';
import { PixelTray } from './PixelTray';
import { give, usePixelStore } from './pixelStore';
import { Scene } from './Scene';

/** Pixel (`pixel.exe`) : la chatte de Kévin, en visite sur le Bureau. */
const pixel: NativeProgram = {
  staysInTray: true,
  start: ({ pid, icon, quit }) => {
    const layer = `${pid}-scene`;
    usePixelStore.setState({ order: null, isAsleep: false, isHere: true });
    useLayersStore.getState().show(layer, <Scene onQuit={quit} />);
    useTaskbarStore.getState().addToolIcon(pid, <PixelTray icon={icon} onQuit={quit} />);
    return {
      stop: () => {
        usePixelStore.setState({ isHere: false });
        useLayersStore.getState().hide(layer);
        useTaskbarStore.getState().removeToolIcon(pid);
      },
      show: () => give('call'),
    };
  },
};

export default pixel;
