import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWorkArea } from '@/common/utils/workArea';
import type { NativeProgram } from '../native';
import { sharewareText } from '../texts';
import { endsWith } from '../windows';
import { holdTogether } from './cluster';
import { EqualizerWindow } from './EqualizerWindow';
import { ListWindow } from './ListWindow';
import type { LookId } from './look';
import { changeZicamp, fillList, play, stop, zicampSetting } from './player';
import { middle, SIDE_SIZE, sidePlaces, sizeOf } from './size';
import { Zicamp } from './Zicamp';

type Side = 'list' | 'equalizer';
const SHOWN_KEYS = { equalizer: 'showsEqualizer', list: 'showsList' } as const;
const NO_BUTTONS = { minimize: { visible: false, enabled: false }, maximize: { visible: false, enabled: false } };

/** Zicamp (`zicamp.exe`) : un lecteur, sa liste et son égaliseur, trois fenêtres qui se tiennent. */
const zicamp: NativeProgram = {
  staysInTray: true,
  start: ({ pid, icon, quit }) => {
    const mainId = `${pid}_lecteur`;
    const sideIds: Record<Side, string> = { equalizer: `${pid}_egaliseur`, list: `${pid}_liste` };
    const { openWindow, closeWindow, setWindowSize, setWindowPosition, bringToFront } = useWindowsStore.getState();
    const picture = <img src={icon} alt="" />;
    const free = { isFrameless: true, fixedSize: true };
    const windowOf = (id: string) => useWindowsStore.getState().windows.find((window) => window.id === id);
    /** Les fenêtres montrées, dans l'ordre où elles se rangent. */
    const shown = (): Side[] => (['equalizer', 'list'] as const).filter((side) => zicampSetting()[SHOWN_KEYS[side]]);

    /** Range les fenêtres montrées contre le lecteur. */
    const line = (sides: Side[]): void => {
      const main = windowOf(mainId);
      if (!main) return;
      const places = sidePlaces({ ...main.position, ...main.size }, shown().length, getWorkArea());
      sides.forEach((side) => setWindowPosition(sideIds[side], places[shown().indexOf(side)]));
    };
    const openSide = (side: Side): void => {
      const id = sideIds[side];
      const close = () => toggleSide(side);
      openWindow(id, pid, sharewareText(`skins.${side}`), side === 'list' ? <ListWindow windowId={id} onClose={close} /> : <EqualizerWindow onClose={close} />, picture, { ...free, size: SIDE_SIZE, buttons: NO_BUTTONS });
      setWindowSize(id, SIDE_SIZE);
    };
    const toggleSide = (side: Side): void => {
      const isShown = zicampSetting()[SHOWN_KEYS[side]];
      changeZicamp({ [SHOWN_KEYS[side]]: !isShown });
      if (isShown) closeWindow(sideIds[side]);
      else {
        openSide(side);
        line([side]);
      }
    };

    /** L'habillage change de taille : rien ne doit sortir de l'écran. */
    const resize = (look: LookId): void => {
      const [size, area] = [sizeOf(look), getWorkArea()];
      setWindowSize(mainId, size);
      const isOut = [mainId, ...shown().map((side) => sideIds[side])].some((id) => {
        const window = windowOf(id);
        return window && (window.position.x < 0 || window.position.y < 0 || window.position.x + window.size.width > area.width || window.position.y + window.size.height > area.height);
      });
      if (!isOut) return;
      setWindowPosition(mainId, middle(size, shown().length, area));
      line(shown());
    };

    fillList();
    const size = sizeOf(zicampSetting().look);
    const position = middle(size, shown().length, getWorkArea());
    openWindow(mainId, pid, 'Zicamp', <Zicamp windowId={mainId} sideIds={Object.values(sideIds)} onToggleSide={toggleSide} onWear={resize} onQuit={quit} />, picture, { ...free, size, position });
    endsWith(mainId, quit);
    setWindowSize(mainId, size);
    setWindowPosition(mainId, position);
    shown().forEach(openSide);
    line(shown());
    bringToFront(mainId);
    const letGo = holdTogether(mainId, Object.values(sideIds));
    play();

    return {
      stop: () => {
        letGo();
        stop();
        [...Object.values(sideIds), mainId].forEach(closeWindow);
      },
      show: () => useWindowsStore.getState().restoreWindow(mainId),
    };
  },
};

export default zicamp;
