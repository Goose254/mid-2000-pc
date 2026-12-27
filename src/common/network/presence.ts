/**
 * Quel ordinateur est cette page ? Un seul écran à la fois fait marcher chacun
 * d'eux, sans quoi leurs disques s'écraseraient ; un verrou du navigateur le
 * garantit. Une deuxième page ouverte est donc l'autre ordinateur de la maison.
 */
import { LINK, onLinkChange, readRemote, setRemoteSession } from './link';
import { currentMachine, GUEST_IDS, MachineId, MACHINES, setMachine } from './machine';
import { removeStored, writeStored } from '../utils/storage';
import { GUESTS } from '../guests/guests';

/** Le temps qu'une page rechargée rende le verrou qu'elle tenait. */
const RELOAD_MS = 500;
/** Et celui que l'autre ordinateur finisse d'écrire sur le disque de SALON. */
const SALON_MS = 2000;
/** Le temps que l'écran de SALON lui laisse la place. */
const HAND_OVER_MS = 10_000;

/** Entre deux essais. */
const RETRY_MS = 50;

/** Verrou tenu par la page qui fait marcher un ordinateur. */
export const lockName = (machine: MachineId) => `mid-2000-pc:${machine}`;

/** Ordinateurs qu'une page fait marcher en ce moment. */
export const openMachines = async (): Promise<MachineId[]> => {
  const { held = [] } = (await navigator.locks?.query().catch(() => undefined)) ?? {};
  return (Object.keys(MACHINES) as MachineId[]).filter((id) => held.some(({ name }) => name === lockName(id)));
};

/** Prend l'ordinateur et le garde jusqu'à la fermeture de la page ; faux s'il est resté pris, ou si le navigateur refuse. */
const request = (machine: MachineId, options: LockOptions): Promise<boolean> =>
  new Promise((resolve) => {
    navigator.locks
      .request(lockName(machine), options, (lock) => {
        resolve(lock !== null);
        return lock && new Promise<never>(() => undefined);
      })
      .catch(() => resolve(false));
  });

/**
 * Sans `timeout`, attend son tour. Sinon, essaie jusque-là : abandonner une demande
 * en attente peut croiser son acceptation, et un navigateur débordé tarde à répondre
 * même pour un ordinateur libre.
 */
const take = async (machine: MachineId, timeout?: number): Promise<boolean> => {
  // Sans verrous (navigateur ancien, page non sécurisée), on fait comme si l'on était seul.
  if (!navigator.locks) return true;
  if (timeout === undefined) return request(machine, {});
  for (let left = timeout; ; left -= RETRY_MS) {
    if (await request(machine, { ifAvailable: true })) return true;
    if (left <= 0) return false;
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
  }
};

const isExpected = (): boolean => {
  const remote = readRemote();
  return remote !== null && !remote.isConnected && Date.now() - remote.since < HAND_OVER_MS;
};

/** Choisit l'ordinateur et le met en marche ; faux si un autre écran s'en sert déjà. */
export const settle = async (): Promise<boolean> => {
  const asked = new URLSearchParams(window.location.search).get('pc');
  const guest = GUEST_IDS.find((id) => id === asked);
  if (guest) {
    if (GUESTS[guest].readVisit().isPrepared) {
      setMachine(guest);
      return take(guest, SALON_MS);
    }
    // On ne l'a pas encore confié, ou on l'a repris.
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
