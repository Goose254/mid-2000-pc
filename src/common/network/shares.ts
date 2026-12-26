/**
 * Les dossiers partagés de l'autre ordinateur : leur reflet dans `fsStore`, et
 * le chemin que prend ce qu'on y change.
 *
 * L'ordinateur ouvert dans une page est maître de son disque : on lui envoie les
 * changements, il les applique et répond. Si aucune page ne le montre, on prend
 * sa place le temps d'écrire, sous le même verrou que lui (`presence.ts`).
 */
import { flushFs, shareRoot, splitPath, useFsStore } from '../fs';
import { onNetworkWrite } from '../fs/fsStore';
import { changeDiskOf, onDiskSaved } from '../fs/persistence';
import { readShares } from '../fs/diskStorage';
import { applyChanges, findShares, FsChange, sameName } from '../fs/shares';
import type { FsFolderNode, NetworkLetter } from '../fs';
import { useComputerStore } from '../stores/computerStore';
import { useNetworkStore } from '../stores/networkStore';
import { useServicesStore } from '../stores/servicesStore';
import { createSettingsStore } from '../stores/settingsStore';
import { onSessionReset } from '../session';
import { tried } from '../tips/triedStore';
import { hostInfo, sharesFiles } from './hosts';
import { LINK } from './link';
import { currentMachine, localKey, neighbours, otherMachine } from './machine';
import { lockName } from './presence';
import { receive, send } from './wire';

/** Le temps que plusieurs changements rapprochés n'en fassent qu'un. */
const SETTLE_MS = 80;
/** Rappel si l'autre ordinateur n'a pas répondu : il s'ouvrait, ou se fermait. */
const RETRY_MS = 1000;
/** Il s'allume et s'éteint sans toujours prévenir. */
const WATCH_MS = 2000;

/** Réglages de l'autre ordinateur qui décident de ce qu'on en voit. */
const WATCHED = [LINK.power, LINK.shutdown, 'mid-2000-pc-computer-v1', 'mid-2000-pc-network-v1', 'mid-2000-pc-services-v1', 'mid-2000-pc-security-v1'];

/** Lecteurs réseau à retrouver à la prochaine ouverture de session. */
const useNetworkDrivesStore = createSettingsStore<{ drives: Partial<Record<NetworkLetter, string>> }>('mid-2000-pc-network-drives-v1', { drives: {} });

interface PendingWrite {
  id: string;
  share: string;
  changes: FsChange[];
}

/** Changements que l'autre ordinateur n'a pas encore confirmés, du plus ancien au plus récent. */
let pending: PendingWrite[] = [];

const applyWrites = (shares: FsFolderNode[], writes: PendingWrite[]): void =>
  writes.forEach(({ share, changes }) => {
    const folder = shares.find((candidate) => candidate.share && sameName(candidate.share.name, share));
    if (folder?.share?.isWritable) applyChanges(folder, changes);
  });

let isReading = false;
let mustReadAgain = false;
/** Ce que montre le reflet, pour ne pas redessiner sans raison. */
let shown = '';

/** Relit ce que l'autre ordinateur partage. */
export const refreshShares = async (): Promise<void> => {
  if (isReading) {
    mustReadAgain = true;
    return;
  }
  isReading = true;
  const host = hostInfo(otherMachine());
  const own = hostInfo(currentMachine());
  const names = { selfNames: [own.name, own.address], names: [host.name, host.address] };
  let shares: FsFolderNode[] = [];
  let state = '';
  if (sharesFiles(host)) {
    try {
      ({ shares, state } = await readShares(host.id));
    } catch {
      // Son disque ne se lit pas : il ne partage rien.
    }
  }
  const next = JSON.stringify([names, state]);
  if (next !== shown) {
    shown = next;
    applyWrites(shares, pending);
    useFsStore.getState().setNetwork({ ...names, shares });
  }
  isReading = false;
  if (mustReadAgain) {
    mustReadAgain = false;
    void refreshShares();
  }
};

let refreshTimer = 0;
const refreshSoon = (): void => {
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => void refreshShares(), SETTLE_MS);
};

let deliveryTimer = 0;

/** Remet à l'autre ordinateur les changements en attente. */
const deliver = async (): Promise<void> => {
  window.clearTimeout(deliveryTimer);
  if (pending.length === 0) return;
  deliveryTimer = window.setTimeout(() => void deliver(), RETRY_MS);
  const other = otherMachine();
  await navigator.locks.request(lockName(other), { ifAvailable: true }, async (lock) => {
    const writes = [...pending];
    if (!lock) {
      writes.forEach((write) => send({ kind: 'write', ...write }));
      return;
    }
    const isWritten = await changeDiskOf(other, ({ root }) => applyWrites(findShares(root).map(({ folder }) => folder), writes)).catch(() => false);
    if (isWritten) confirmWrites(writes.map(({ id }) => id));
  });
};

const confirmWrites = (ids: string[]): void => {
  pending = pending.filter(({ id }) => !ids.includes(id));
  refreshSoon();
};

/** Changements déjà appliqués ici : l'autre les a renvoyés, faute de réponse à temps. */
const applied = new Set<string>();

/** Partage les dossiers de cet ordinateur, et montre ceux de l'autre. */
export const startSharing = (): void => {
  const reconnect = () => useFsStore.getState().setNetwork({ drives: { ...useNetworkDrivesStore.getState().settings.drives } });
  reconnect();
  onSessionReset(reconnect);
  // Sans verrous, rien ne dit si l'autre ordinateur est ouvert : son disque pourrait en pâtir.
  if (!navigator.locks || neighbours().length === 1) return;

  receive('write', async ({ id, share, changes }) => {
    if (!applied.has(id)) {
      applied.add(id);
      useFsStore.getState().receiveChanges(share, changes);
    }
    if (await flushFs()) send({ kind: 'written', id });
  });
  receive('written', ({ id }) => confirmWrites([id]));
  receive('saved', refreshSoon);
  onDiskSaved(() => send({ kind: 'saved' }));
  onNetworkWrite((share, changes) => {
    pending.push({ id: crypto.randomUUID(), share, changes });
    tried('liste-de-courses');
    void deliver();
  });

  // Il s'éteint, change de nom, arrête son service, ferme son pare-feu...
  window.addEventListener('storage', ({ key }) => {
    const name = key === null ? null : localKey(key, otherMachine());
    if (name !== null && WATCHED.includes(name)) refreshSoon();
  });
  [useNetworkStore, useServicesStore, useComputerStore].forEach((store) => store.subscribe(refreshSoon));
  let wasThere = sharesFiles(hostInfo(otherMachine()));
  window.setInterval(() => {
    const isThere = sharesFiles(hostInfo(otherMachine()));
    if (isThere !== wasThere) refreshSoon();
    wasThere = isThere;
  }, WATCH_MS);

  // SALON n'a peut-être jamais été ouvert : il lui faut un disque à partager.
  const prepare = otherMachine() === 'salon'
    ? navigator.locks.request(lockName('salon'), { ifAvailable: true }, (lock) => (lock ? changeDiskOf('salon') : false)).catch(() => false)
    : Promise.resolve(true);
  void prepare.then(refreshShares);
};

/** « Connecter un lecteur réseau » ; `isKept` : « Se reconnecter à l'ouverture de session ». */
export const mapDrive = (letter: NetworkLetter, wanted: string, isKept: boolean): void => {
  const { network, setNetwork, root, media } = useFsStore.getState();
  // Le nom du partage s'écrit comme chez son propriétaire.
  const [host, name] = splitPath(wanted).drive.slice(2).split('\\');
  const path = `\\\\${[host, shareRoot({ root, media, network }, wanted)?.share?.name ?? name, ...splitPath(wanted).segments].join('\\')}`;
  setNetwork({ drives: { ...network.drives, [letter]: path } });
  tried('lecteur-reseau');
  if (isKept) useNetworkDrivesStore.getState().change({ drives: { ...useNetworkDrivesStore.getState().settings.drives, [letter]: path } });
};

export const unmapDrive = (letter: NetworkLetter): void => {
  const without = (drives: Partial<Record<NetworkLetter, string>>) => {
    const others = { ...drives };
    delete others[letter];
    return others;
  };
  const { network, setNetwork } = useFsStore.getState();
  setNetwork({ drives: without(network.drives) });
  useNetworkDrivesStore.getState().change({ drives: without(useNetworkDrivesStore.getState().settings.drives) });
};
