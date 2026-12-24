import { useBalloonStore } from '@/common/stores/balloonStore';
import { useTaskbarStore } from '@/common/stores/taskbarStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import type { NativeProgram } from '../native';
import { sharewareText } from '../texts';
import { centered } from '../windows';
import { Cube } from './cube';
import { CubeTray } from './CubeTray';
import { DESKS } from './motion';
import { Terminal } from './Terminal';
import terminalIcon from './terminal.svg';

const TERMINAL_SIZE = { width: 640, height: 380 };
/** Le temps du tour de présentation. */
const BALLOON_MS = 4400;

/** Cube (`cube.exe`) : quatre bureaux sur les côtés d'un carton. */
const cube: NativeProgram = {
  staysInTray: true,
  start: ({ pid, quit }) => {
    const terminal = `${pid}_terminal`;
    const { openWindow, closeWindow } = useWindowsStore.getState();
    const program = new Cube();
    openWindow(terminal, pid, 'root66@cube: ~', <Terminal windowId={terminal} cube={program} onExit={() => closeWindow(terminal)} />, <img src={terminalIcon} alt="" />, centered(TERMINAL_SIZE));
    program.desks.move(terminal, DESKS - 1);
    program.desks.show(0);
    useTaskbarStore.getState().addToolIcon(pid, <CubeTray cube={program} onQuit={quit} />);
    program.introduce();
    const timer = setTimeout(
      () => useBalloonStore.getState().show({ anchor: 'cube', title: sharewareText('cube.balloonTitle'), text: sharewareText('cube.balloon'), icon: 'info', onClick: () => program.look() }),
      BALLOON_MS
    );
    return {
      stop: () => {
        clearTimeout(timer);
        useBalloonStore.getState().dismiss('cube');
        useTaskbarStore.getState().removeToolIcon(pid);
        program.stop();
        closeWindow(terminal);
      },
      show: () => program.look(),
    };
  },
};

export default cube;
