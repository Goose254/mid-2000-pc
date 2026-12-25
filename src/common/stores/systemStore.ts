import { create } from 'zustand';
import { tried } from '../tips/triedStore';
import type { ScreensaverId } from './displayStore';
import { logEvent } from './eventLogStore';
import { useWindowsStore } from './windowsStore';

/**
 * Store du cycle de session / alimentation.
 *
 * Les déclencheurs (overlay d'arrêt, menu Démarrer, Gestionnaire des tâches)
 * sont profondément imbriqués dans l'arbre du Bureau. Plutôt que de remonter des
 * callbacks jusqu'à `App`, ils publient ici une « demande » de session.
 * `App.tsx` observe `sessionRequest` (et `bsodProcessName` pour l'écran bleu) et
 * pilote les transitions de `BootStage` en conséquence, puis appelle
 * `clearSessionRequest()` / `clearBsod()` une fois la transition consommée.
 */
export type SessionRequest = 'logoff' | 'shutdown' | 'restart' | null;

export interface SystemState {
  sessionRequest: SessionRequest;
  /** Processus ou pilote (`.sys`) fatal ayant déclenché l'écran bleu (null si aucun). */
  bsodProcessName: string | null;
  /** Écran de veille montré en plein écran par « Aperçu ». */
  screensaverPreview: ScreensaverId | null;
  /** Un écran de veille couvre l'écran, en aperçu ou après l'attente. */
  isScreensaverRunning: boolean;
  /** L'écran d'accueil couvre la session, qui reste ouverte derrière. */
  isLocked: boolean;
  /** L'ordinateur est en veille : écran noir jusqu'à la première action. */
  isStandby: boolean;
  /** Veille prolongée : Windows se recharge au réveil. */
  isHibernating: boolean;
  /** Démarrage avec `/SAFEBOOT` : Bureau noir, « Mode sans échec » dans les coins. */
  isSafeMode: boolean;
  /** « Invite de commandes en mode sans échec » : elle s'ouvre à la place du Bureau. */
  isPromptShell: boolean;
  /** Un fichier n'est plus sur le site : le prochain redémarrage recharge la page. */
  needsReload: boolean;
  previewScreensaver: (id: ScreensaverId | null) => void;
  lock: () => void;
  unlock: () => void;
  setStandby: (isStandby: boolean, isHibernating?: boolean) => void;
  /** Ferme la session courante et revient à l'écran de logon. */
  requestLogoff: () => void;
  /** Éteint l'ordinateur (écran d'extinction). */
  requestShutdown: () => void;
  /** Redémarre l'ordinateur (retour au BIOS, sans recharger la page, sauf `needsReload`). */
  requestRestart: () => void;
  /** Réinitialise la demande une fois la transition prise en compte. */
  clearSessionRequest: () => void;
  /**
   * Déclenche un écran bleu (BSOD) provoqué par la terminaison d'un processus
   * système critique, puis un redémarrage. Observé par `App.tsx`.
   */
  triggerBsod: (processName: string) => void;
  /** Réinitialise l'état BSOD une fois l'écran bleu consommé (au redémarrage). */
  clearBsod: () => void;
}

/**
 * Une fin de session demandée par l'utilisateur attend l'accord des applications
 * qui ont un document non enregistré ; une seule annulation l'abandonne.
 */
export const isDriverFile = (name: string): boolean => /\.sys$/i.test(name);

const afterConfirmation = (request: () => void): void =>
  useWindowsStore.getState().confirmCloseAll(request);

export const useSystemStore = create<SystemState>((set) => ({
  sessionRequest: null,
  bsodProcessName: null,
  screensaverPreview: null,
  isScreensaverRunning: false,
  isLocked: false,
  isStandby: false,
  isHibernating: false,
  isSafeMode: false,
  isPromptShell: false,
  needsReload: false,
  previewScreensaver: (screensaverPreview) => set({ screensaverPreview }),
  lock: () => set({ isLocked: true }),
  unlock: () => set({ isLocked: false }),
  setStandby: (isStandby, isHibernating = false) => set({ isStandby, isHibernating }),
  requestLogoff: () => afterConfirmation(() => set({ sessionRequest: 'logoff' })),
  requestShutdown: () => afterConfirmation(() => set({ sessionRequest: 'shutdown' })),
  requestRestart: () => afterConfirmation(() => set({ sessionRequest: 'restart' })),
  clearSessionRequest: () => set({ sessionRequest: null }),
  triggerBsod: (processName) => {
    logEvent('system', 'error', 'System Error', 1003, isDriverFile(processName) ? 'bsodDriver' : 'bsod', { process: processName });
    set({ bsodProcessName: processName });
    if (processName === 'csrss.exe') tried('ecran-bleu-csrss');
  },
  clearBsod: () => set({ bsodProcessName: null }),
}));
