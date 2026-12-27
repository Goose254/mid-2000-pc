/** L'ordinateur de Kévin après trois jours de DOOM, vingt minutes avant que son père ne rentre. */
import i18n from 'i18next';

import { JUNK } from '@/apps/Junk/catalog';
import { packageOf } from '@/apps/Junk/packages';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import type { Message } from '@/apps/Mail/mailStore';
import { programDownload } from '@/apps/Programs/downloads';
import { bytesOf } from '@/apps/Programs/exe/binary';
import { parseProgram } from '@/apps/Programs/exe/format';
import { PROGRAM_FILES } from '@/apps/Programs/setup/folders';
import { plannedFiles } from '@/apps/Programs/setup/install';
import { createInitialFs, createFileNode, FsFolderNode, getBaseName, TrashItem } from '@/common/fs';
import { folderAt, putFile } from '@/common/guests/disk';
import { asSettings, createPreparation, GuestComputer } from '@/common/guests/prepare';
import { FRIENDS } from '@/common/stores/contactsStore';
import type { InstalledProgram } from '@/common/stores/installedProgramsStore';
import { styleContent, VISUAL_STYLES } from '@/common/visualStyles/catalog';
import { bulletinUrl, essayFile, ESSAYS, NOTE, SITE_FOLDER, WALLPAPER, wallpaperUrl } from './papers';
import { ACCOUNT, onlineFile } from './site';
import { changeVisit, readVisit } from './visit';

const HOUR = 3_600_000;
const NOIR = 'C:\\WINDOWS\\Resources\\Themes\\Royale Noir\\Royale Noir.msstyles';
const { myDocuments, myPictures, startup } = SPECIAL_PATHS;

const t = (key: string): string => i18n.t(`kevin:${key}`);
const lines = (key: string): string => t(key).replace(/\n/g, '\r\n');

/** Le vrai DOOM de la simulation, installé comme il l'a fait : tout par défaut. */
const installDoom = async (root: FsFolderNode, now: number): Promise<InstalledProgram> => {
  const download = programDownload('www.essayez-moi.pc', '/fichiers/doom19s.exe');
  const bytes = bytesOf(await download!.load!());
  const file = parseProgram(bytes)!;
  const { about } = file;
  const { files, exe, uninstaller, menuFolder } = plannedFiles(bytes, file, { folder: `${PROGRAM_FILES}\\${file.setup!.folder}`, hasDesktopIcon: true, hasStartMenu: true });
  const nodes = files.map((planned) => putFile(root, planned, now));
  const folder = exe.slice(0, exe.lastIndexOf('\\'));
  return {
    id: about.id,
    name: about.name,
    version: about.version,
    publisher: about.publisher,
    folder,
    exe,
    uninstaller,
    files: files.map(({ path }) => path),
    folders: [folder, menuFolder],
    size: nodes.reduce((total, { size }) => total + size, 0),
    installedAt: now,
    ...(about.opens && { opens: about.opens }),
  };
};

const putSite = async (root: FsFolderNode, now: number): Promise<void> => {
  const folder = SITE_FOLDER();
  const put = (name: string, content: string) => putFile(root, { path: `${folder}\\${name}`, content }, now);
  const script = t('site.script');
  put('index.html', await onlineFile());
  put(t('site.batch'), ['@echo off', 'cd /d "' + folder + '"', `ftp -s:${script} ${ACCOUNT.host}`, 'pause'].join('\r\n'));
  put(script, [ACCOUNT.user, ACCOUNT.password, 'cd kevin', 'put index.html', 'bye'].join('\r\n'));
};

const inTrash = (path: string, content: string, deletedAt: number, dataUrl?: string): TrashItem => ({
  id: `kevin-${getBaseName(path)}`,
  node: createFileNode(getBaseName(path), content, deletedAt - 24 * HOUR, dataUrl),
  originalPath: path,
  originalParent: path.slice(0, path.lastIndexOf('\\')),
  deletedAt,
});

const mailbox = (now: number): unknown => {
  const letter = (id: string, from: string, hours: number, isRead: boolean): Message => ({
    id: `kevin-${id}`,
    folder: 'inbox',
    fromName: t(`mail.${id}.from`),
    from,
    to: FRIENDS.kevin,
    cc: '',
    subject: t(`mail.${id}.subject`),
    body: t(`mail.${id}.body`),
    time: now - hours * HOUR,
    isRead,
    attachments: [],
  });
  return {
    messages: [letter('teacher', 'ferrand@college.pc', 5, false), letter('julien', FRIENDS.julien, 21, true), letter('josette', FRIENDS.josette, 70, true)],
    coming: [],
    isSeeded: true,
    hasPageNews: true,
    hasFloppyNews: true,
  };
};

const visits = (now: number): unknown => {
  const search = (words: string) => `http://www.toile2000.pc/recherche?q=${encodeURIComponent(words)}`;
  const wordsOf = (key: string) => t(`history.${key}`).split(': ').pop()!;
  const visit = (key: string, url: string, hours: number) => ({ url, title: t(`history.${key}`), time: now - hours * HOUR });
  return [
    visit('codes', search(wordsOf('codes')), 2),
    visit('page', 'http://membres.toile2000.pc/kevin/', 3),
    visit('signature', search(wordsOf('signature')), 20),
    visit('forum', 'http://www.bidouille.pc/', 22),
    visit('doom', 'http://www.essayez-moi.pc/doom', 69),
    visit('essay', search(wordsOf('essay')), 70),
  ];
};

/** Le disque et les réglages, sans rien écrire. */
export const guiltyComputer = async (now: number): Promise<GuestComputer> => {
  const disk = createInitialFs('kevin');
  const { root } = disk;
  const before = now - 3 * 24 * HOUR;
  const documents = folderAt(root, myDocuments, before);
  documents.children = documents.children.filter(({ name }) => name !== 'Bienvenue.txt');
  const doom = await installDoom(root, before);
  await putSite(root, before);

  const essays = ESSAYS.map(essayFile);
  essays.forEach(({ name, content }, index) => putFile(root, { path: `${myDocuments}\\${name}`, content }, before + index * HOUR));
  putFile(root, { path: `${myDocuments}\\${t('codes.name')}`, content: lines('codes.text') }, now - 2 * HOUR);
  putFile(root, { path: `${myPictures}\\${t('bulletin.fake')}`, content: '', dataUrl: bulletinUrl('fake') }, now - 20 * HOUR);
  putFile(root, { path: NOTE(), content: lines('note.text') }, now);
  putFile(root, { path: WALLPAPER, content: '', dataUrl: wallpaperUrl() }, before);
  putFile(root, { path: NOIR, content: styleContent(VISUAL_STYLES.find(({ id }) => id === 'noir')!) }, before);
  packageOf('papa', now).files.forEach((file) => putFile(root, file, now));
  putFile(root, { path: `${startup}\\PAPA.lnk`, content: JUNK.papa.exe }, now);
  disk.trash.push(
    inTrash(`${myPictures}\\${t('bulletin.real')}`, '', now - 20 * HOUR, bulletinUrl('real')),
    inTrash(`${myDocuments}\\${t('excuse.name')}`, lines('excuse.text'), now - 19 * HOUR)
  );

  return {
    disk,
    settings: asSettings({
      users: { users: [{ id: 'kevin', name: i18n.t('contacts.kevin'), avatar: 'skater', isAdmin: true }] },
      tour: true,
      // Il n'a que le sien, et il n'attend plus que vous.
      components: ['homepcs.exe'],
      computer: { name: 'KEVIN', description: t('computer'), workgroup: 'MAISON', dnsSuffix: '', owner: i18n.t('contacts.kevin'), organization: '' },
      display: { wallpaper: WALLPAPER, position: 'stretch', color: '#101a26', scheme: 'noir', styleFile: NOIR, screensaver: null, desktopIcons: ['my-documents', 'my-computer', 'internet-explorer'] },
      programs: { programs: [doom] },
      services: { states: { Messenger: { startup: 'auto', isRunning: true } } },
      recent: [NOTE(), `${myDocuments}\\${t('codes.name')}`, `${myPictures}\\${t('bulletin.fake')}`, `${myDocuments}\\${essays[1].name}`],
      browser: { homePage: 'http://www.toile2000.pc/', visits: visits(now), typed: [] },
      mail: mailbox(now),
    }),
  };
};

export const prepareComputer = createPreparation('kevin', { readVisit, changeVisit, make: guiltyComputer });
