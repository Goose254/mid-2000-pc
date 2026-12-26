/**
 * Quel ordinateur est cette page ? Un seul écran à la fois fait marcher chacun
 * d'eux, sans quoi leurs disques s'écraseraient ; un verrou du navigateur le
 * garantit. Une deuxième page ouverte est donc l'autre ordinateur de la maison.
 */
import { LINK, onLinkChange, readRemote, setRemoteSession } from './link';
import { currentMachine, MachineId, setMachine } from './machine';
import { removeStored, writeStored } from '../utils/storage';
import { readVisit } from '@/josette/visit';

/** Le temps qu'une page rechargée rende le verrou qu'elle tenait. */
const RELOAD_MS = 500;
/** Et celui que l'autre ordinateur finisse d'écrire sur le disque de SALON. */
const SALON_MS = 2000;
/** Le temps que l'écran de SALON lui laisse la place. */
const HAND_OVER_MS = 10_000;

/** Verrou tenu par la page qui fait marcher un ordinateur. */
export const lockName = (machine: MachineId) => `mid-2000-pc:${machine}`;

/** Prend l'ordinateur et le garde jusqu'à la fermeture de la page ; faux s'il est resté pris. */
const take = (machine: MachineId, timeout?: number): Promise<boolean> =>
  new Promise((resolve) => {
    // Sans verrous (navigateur ancien, page non sécurisée), on fait comme si l'on était seul.
    if (!navigator.locks) {
      resolve(true);
      return;
    }
    const signal = timeout === undefined || !AbortSignal.timeout ? undefined : AbortSignal.timeout(timeout);
    navigator.locks
      .request(lockName(machine), { signal }, () => {
        resolve(true);
        return new Promise<never>(() => undefined);
      })
      .catch(() => resolve(false));
  });

const isExpected = (): boolean => {
  const remote = readRemote();
  return remote !== null && !remote.isConnected && Date.now() - remote.since < HAND_OVER_MS;
};

/** Choisit l'ordinateur et le met en marche ; faux si un autre écran s'en sert déjà. */
export const settle = async (): Promise<boolean> => {
  const asked = new URLSearchParams(window.location.search).get('pc');
  if (asked === 'josette') {
    if (readVisit().isPrepared) {
      setMachine('josette');
      return take('josette', SALON_MS);
    }
    // Elle ne l'a pas encore apporté, ou l'a repris.
    window.history.replaceState(null, '', window.location.pathname);
  }
  if (asked !== 'salon') {
    if (await take('bureau', RELOAD_MS)) return true;
    setMachine('salon');
    const address = new URL(window.location.href);
    address.searchParams.set('pc', 'salon');
    window.history.replaceState(null, '', address.search);
  }
  setMachine('salon');

  if (window.parent !== window && isExpected()) {
    if (!(await take('salon', HAND_OVER_MS))) return false;
    setRemoteSession();
    writeStored(LINK.remote, { ...readRemote(), isConnected: true });
    return true;
  }
  // Le Bureau à distance arrive : on lui laisse la place.
  if (isExpected() || !(await take('salon', SALON_MS))) return false;
  removeStored(LINK.remote);
  return true;
};

/** Attend que l'écran qui se sert de l'ordinateur s'en aille. */
export const waitForMachine = async (): Promise<void> => {
  if (isExpected()) {
    await new Promise<void>((resolve) => {
      const stop = onLinkChange(LINK.remote, () => {
        if (!isExpected()) resolve();
      });
      setTimeout(() => {
        stop();
        resolve();
      }, HAND_OVER_MS);
    });
  }
  await take(currentMachine());
};
