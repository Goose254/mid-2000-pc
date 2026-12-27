/**
 * L'ordinateur de Mamie Josette, tel que Kévin l'a laissé dimanche. On le fabrique
 * depuis le PC du bureau : d'abord un Windows en bonne santé, dont il reste un
 * point de restauration, puis tout ce que Kévin y a « optimisé ».
 */
import i18n from 'i18next';

import { ALERT_WALLPAPER, BARS, CHERCHE_TOUT_URL, JUNK, JunkId } from '@/apps/Junk/catalog';
import { packageOf } from '@/apps/Junk/packages';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import type { Message } from '@/apps/Mail/mailStore';
import { PREFIX, Settings, takeSnapshot } from '@/apps/SystemRestore/restore';
import { driverStamp } from '@/common/drivers/packages';
import { createInitialFs, findChild, FsFolderNode } from '@/common/fs';
import { changeDiskOf } from '@/common/fs/persistence';
import { machineStorage } from '@/common/network/machine';
import { lockName } from '@/common/network/presence';
import { FRIENDS } from '@/common/stores/contactsStore';
import { DEVICES } from '@/common/stores/deviceCatalog';
import type { InstalledProgram } from '@/common/stores/installedProgramsStore';
import { folderAt, putFile } from './disk';
import { photoName, PHOTOS, photoUrl } from './photos';
import { changeVisit, readVisit } from './visit';

const DAY = 86_400_000;
/** Le point de restauration est de l'avant-veille de la visite. */
const POINT_AGE = 9 * DAY;
const VISIT_AGE = 7 * DAY;

/** Là où Kévin a mis les photos « en lieu sûr ». */
export const HIDING_PLACE = 'C:\\KEVIN\\sauvegarde\\trucs de mamie';
const SYSTEM32 = 'C:\\WINDOWS\\system32';
const RUN = 'Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const BETA = '8.4.2.0';
const FORMER = '7.7.7.2';

const t = (key: string): string => i18n.t(`josette:${key}`);
const lines = (key: string): string => t(key).replace(/\n/g, '\r\n');
const key = (name: string): string => `${PREFIX}${name}-v1`;

/** Son Windows d'avant dimanche : lent, mais il marchait. */
const healthySettings = (): Record<string, unknown> => ({
  users: { users: [{ id: 'josette', name: i18n.t('contacts.josette'), avatar: 'cat', isAdmin: true }] },
  tour: true,
  // Les autres ordinateurs de la maison ne sont pas la sienne.
  components: ['homepcs.exe'],
  computer: { name: 'JOSETTE', description: t('computer'), workgroup: 'DUPUIS', dnsSuffix: '', owner: 'Josette Dupuis', organization: '' },
  display: { wallpaper: 'water-lilies', position: 'stretch', screensaver: 'pipes', desktopIcons: ['my-documents', 'my-computer', 'internet-explorer'] },
});

const mailbox = (now: number): unknown => {
  const letter = (id: string, from: string, days: number, isRead: boolean): Message => ({
    id: `josette-${id}`,
    folder: 'inbox',
    fromName: t(`mail.${id}.from`),
    from,
    to: FRIENDS.josette,
    cc: '',
    subject: t(`mail.${id}.subject`),
    body: t(`mail.${id}.body`),
    time: now - days * DAY,
    isRead,
    attachments: [],
  });
  return {
    messages: [
      letter('titan', 'securite@antivirus-titan.pc', 0.2, false),
      letter('irma', 'irma@voyance.pc', 1.4, false),
      letter('kevin', FRIENDS.kevin, 6.8, true),
      letter('welcome', 'aide@toile2000.pc', 41, true),
    ],
    coming: [],
    isSeeded: true,
    hasPageNews: true,
    hasFloppyNews: true,
  };
};

const putDocuments = (root: FsFolderNode, now: number): void => {
  const before = now - 40 * DAY;
  const documents = folderAt(root, SPECIAL_PATHS.myDocuments, before);
  // Rien de ce que le site met chez vous pour vous accueillir.
  documents.children = documents.children.filter(({ name }) => name !== 'Bienvenue.txt');
  for (const id of ['tart', 'codes', 'shopping'] as const)
    putFile(root, { path: `${SPECIAL_PATHS.myDocuments}\\${t(`document.${id}.name`)}`, content: lines(`document.${id}.text`) }, before);
  folderAt(root, `${SPECIAL_PATHS.myPictures}\\Minou`, before);
};

/** La beta de Kévin, et les fichiers qu'elle a remplacés : « Version précédente » les remettra. */
const breakDriver = (root: FsFolderNode, now: number): Record<string, unknown> => {
  const index = DEVICES.findIndex(({ id }) => id === 'gpu');
  const backup = `${SYSTEM32}\\ReinstallBackups\\${String(index).padStart(4, '0')}\\DriverFiles`;
  DEVICES[index].files.forEach((file) => {
    const name = file.replace('..\\', '');
    putFile(root, { path: `${SYSTEM32}\\${file === name ? 'drivers\\' : ''}${name}`, content: driverStamp(file, BETA) }, now);
    putFile(root, { path: `${backup}\\${name}`, content: driverStamp(file, FORMER) }, now);
  });
  return {
    drivers: { gpu: { provider: 'NVIDIA', date: '2006-02-22', version: BETA, isSigned: false } },
    previous: { gpu: { provider: 'NVIDIA', date: '2005-06-24', version: FORMER, isSigned: true } },
    // Kévin est reparti avant de redémarrer : la « dernière bonne configuration » est déjà la mauvaise.
    untested: [],
  };
};

const alertWallpaper = (): string => {
  const text = (name: string) => i18n.t(`Junk:alert.${name}`).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 768" width="1024" height="768"><rect width="1024" height="768" fill="#a80000"/><path d="M0 0h1024v96H0zM0 672h1024v96H0z" fill="#111"/><g fill="#ffd400">${Array.from({ length: 14 }, (_, index) => `<path d="M${index * 80 - 20} 96l48-96h36l-48 96zM${index * 80 - 20} 768l48-96h36l-48 96z"/>`).join('')}</g><path d="M512 160 640 390H384z" fill="#ffd400" stroke="#111" stroke-width="14" stroke-linejoin="round"/><path d="M500 236h24l-5 84h-14z" fill="#111"/><circle cx="512" cy="346" r="13" fill="#111"/><g fill="#fff" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900"><text x="512" y="478" font-size="66">${text('head')}</text><text x="512" y="550" font-size="42">${text('text')}</text><text x="512" y="622" font-family="Tahoma,Arial" font-weight="400" font-size="22">${text('small')}</text></g></svg>`
  )}`;
};

/** Kévin passe : il installe, il range, il s'en va. */
const kevinWasHere = (root: FsFolderNode, now: number): Record<string, unknown> => {
  const visit = now - VISIT_AGE;
  const programs: InstalledProgram[] = [];
  for (const id of [...BARS, 'promo', 'titan', 'service', 'oiseau'] as JunkId[]) {
    const { files, record } = packageOf(id, visit);
    files.forEach((file) => putFile(root, file, visit));
    if (record) programs.push(record);
  }
  const desktop = (name: string, content: string) => putFile(root, { path: `${SPECIAL_PATHS.desktop}\\${name}`, content }, visit);
  const titan = `${JUNK.titan.name}.lnk`;
  putFile(root, { path: `${SPECIAL_PATHS.startup}\\${titan}`, content: JUNK.titan.exe }, visit);
  desktop(titan, JUNK.titan.exe);
  for (const id of ['fridge', 'games', 'ringtones', 'love'] as const) desktop(t(`link.${id}`), `[InternetShortcut]\r\nURL=${CHERCHE_TOUT_URL}?q=${encodeURIComponent(t(`link.${id}`).replace(/\.url$/, ''))}\r\n`);
  desktop(t('note.name'), lines('note.text'));

  PHOTOS.forEach((id) => putFile(root, { path: `${HIDING_PLACE}\\${photoName(id)}`, content: '', dataUrl: photoUrl(id) }, visit));
  findChild(root, 'KEVIN')!.hidden = true;
  putFile(root, { path: ALERT_WALLPAPER, content: '', dataUrl: alertWallpaper() }, visit);

  const run = (hive: string, name: string, { exe }: { exe: string }) => ({ path: `${hive}\\${RUN}`, name, type: 'REG_SZ', data: `"${exe}"` });
  return {
    devices: breakDriver(root, visit),
    programs: { programs },
    registry: {
      keys: [],
      values: [
        run('HKEY_LOCAL_MACHINE', 'chtsrv', JUNK.service),
        run('HKEY_CURRENT_USER', 'ConfortWeb', JUNK.promo),
        run('HKEY_CURRENT_USER', 'Oiseau', JUNK.oiseau),
      ],
    },
    sound: { isMuted: true },
    services: { states: { Spooler: { startup: 'disabled', isRunning: false } } },
    input: { pointerTrails: 7 },
    display: { ...(healthySettings().display as object), wallpaper: ALERT_WALLPAPER },
    browser: { homePage: CHERCHE_TOUT_URL, visits: [], typed: [] },
    mail: mailbox(now),
  };
};

/** Le disque et les réglages, sans rien écrire. */
export const sickComputer = (now: number) => {
  const disk = createInitialFs('josette');
  putDocuments(disk.root, now);
  const asText = (settings: Record<string, unknown>): Settings => Object.fromEntries(Object.entries(settings).map(([name, value]) => [key(name), JSON.stringify(value)]));
  const healthy = asText(healthySettings());
  const point = { id: 1, time: now - POINT_AGE, kind: 'checkpoint' };
  const snapshot = takeSnapshot(healthy, structuredClone(disk.root));
  const settings: Settings = {
    ...healthy,
    ...asText(kevinWasHere(disk.root, now)),
    [`${PREFIX}restore-point-1`]: JSON.stringify(snapshot),
    [key('restore')]: JSON.stringify({ points: [point], lastId: 1, undo: null, result: null }),
  };
  return { disk, settings };
};

export type Preparation = 'ready' | 'inUse' | 'failed';

const build = async (): Promise<Preparation> => {
  try {
    const { disk, settings } = sickComputer(Date.now());
    Object.keys(machineStorage.entries('josette')).forEach((name) => machineStorage.removeItem(name, 'josette'));
    Object.entries(settings).forEach(([name, value]) => machineStorage.setItem(name, value, 'josette'));
    if (!(await changeDiskOf('josette', (former) => Object.assign(former, disk)))) return 'failed';
    changeVisit({ isPrepared: true });
    return 'ready';
  } catch (error) {
    console.error("L'ordinateur de Mamie Josette n'a pas pu être préparé", error);
    return 'failed';
  }
};

/** Le prépare s'il ne l'est pas déjà ; `inUse` si un autre onglet le montre. */
export const prepareComputer = async (): Promise<Preparation> => {
  if (!navigator.locks) return readVisit().isPrepared ? 'ready' : build();
  return navigator.locks.request(lockName('josette'), { ifAvailable: true }, (lock) => (!lock ? 'inUse' : readVisit().isPrepared ? 'ready' : build())) as Promise<Preparation>;
};
