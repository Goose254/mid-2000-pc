import { useWebStore } from '@/apps/InternetExplorer/webStore';
import type { NativeProgram } from '@/apps/Shareware/native';
import { CHERCHE_TOUT_URL } from '../catalog';

/** Le temps de croire qu'on a réussi à changer de page de démarrage. */
const WATCH_MS = 4000;

/** `chtsrv.exe` : aucune fenêtre, aucune icône ; il remet sa page de démarrage dès qu'on y touche. */
const service: NativeProgram = {
  staysInTray: true,
  start: () => {
    const hijack = () => {
      const { homePage, setHomePage } = useWebStore.getState();
      if (homePage !== CHERCHE_TOUT_URL) setHomePage(CHERCHE_TOUT_URL);
    };
    hijack();
    const timer = window.setInterval(hijack, WATCH_MS);
    return { stop: () => window.clearInterval(timer) };
  },
};

export default service;
