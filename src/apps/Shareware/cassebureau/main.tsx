import { useLayersStore } from '@/common/stores/layersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import type { NativeProgram } from '../native';
import { sharewareText } from '../texts';
import { centered, endsWith } from '../windows';
import { Overlay } from './Overlay';
import { Quote } from './Quote';
import type { Damage } from './wreck';

const QUOTE_SIZE = { width: 440, height: 372 };

/** Casse-bureau (`casse.exe`) : l'écran entier, une caisse à outils, puis le devis. */
const cassebureau: NativeProgram = {
  staysInTray: true,
  start: ({ pid, icon, quit }) => {
    const layerId = `${pid}-chantier`;
    const quoteId = `${pid}_devis`;
    const { show, hide } = useLayersStore.getState();
    const { openWindow, closeWindow, bringToFront } = useWindowsStore.getState();

    const begin = () => {
      closeWindow(quoteId);
      show(layerId, <Overlay onQuit={leave} />);
    };
    const leave = (damage: Damage | null) => {
      hide(layerId);
      if (!damage) {
        quit();
        return;
      }
      openWindow(quoteId, pid, sharewareText('cassebureau.quote.title'), <Quote damage={damage} onAgain={begin} onClose={quit} />, <img src={icon} alt="" />, {
        ...centered(QUOTE_SIZE),
        buttons: { minimize: { visible: true, enabled: true }, maximize: { visible: true, enabled: false } },
      });
      endsWith(quoteId, quit);
    };
    begin();

    return {
      stop: () => {
        hide(layerId);
        closeWindow(quoteId);
      },
      show: () => bringToFront(quoteId),
    };
  },
};

export default cassebureau;
