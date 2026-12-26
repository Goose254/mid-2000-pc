/** Astuces de l'inventaire qu'il suffit d'ouvrir ; les autres appellent `tried` là où elles ont lieu. */
import { tried } from './triedStore';

/** Par identifiant de programme. */
export const BY_PROGRAM: Record<string, string> = {
  'compmgmt.msc': 'gerer-le-poste-de-travail',
  'stormgmt.msc': 'stockage-du-faux-pc',
  'winver.exe': 'winver-proprietaire',
  'msoobe.exe': 'deja-active',
  'setup.exe': 'cd-windows-autorun',
  'fontview.exe': 'apercu-de-police',
  'narrator.exe': 'narrateur',
  'helpctr.exe': 'aide-f1',
  'tourstart.exe': 'visite-guidee',
  'rondepi': 'rondepi-nuit',
  'doom': 'doom-shareware',
  'shutdown.exe': 'boite-arret-distance',
  'mplayer2.exe': 'film-regarder-wmv',
  'clipbrd.exe': 'album-voir-presse-papiers',
};

/** Par adresse de page, sans `http://`. */
export const BY_PAGE: Record<string, string> = {
  'www.catalogue-windows.pc/': 'portail-msn',
  'www.astuces-xp.pc/': 'astuces-xp',
  'www.bidouille.pc/sujet/2': 'forum-bidouille',
  'www.cherche-tout.pc/': 'cherche-tout',
  'vincent.douay.pc/contact': 'portfolio-vincent',
  'www.windowsupdate.pc/historique': 'windows-update-historique',
};

export const programOpened = (appId: string): void => {
  if (BY_PROGRAM[appId]) tried(BY_PROGRAM[appId]);
};

export const pageOpened = (url: string): void => {
  const id = BY_PAGE[url.replace(/^https?:\/\//, '').replace(/[?#].*$/, '')];
  if (id) tried(id);
};
