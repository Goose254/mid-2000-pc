/**
 * `compteur.txt`, où la page range ses visites. Un compteur d'époque croyait
 * son fichier sur parole : le changer au Bloc-notes change le compteur.
 */
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { childPath, useFsStore } from '@/common/fs';
import i18n from 'i18next';

const PLACES = { fr: ['Ma page perso', 'compteur.txt'], en: ['My home page', 'counter.txt'] } as const;
/** La case du compteur n'a que quinze chiffres. */
const MAX_VISITS = 999_999_999_999_999;

const pathIn = ([folder, file]: readonly [string, string]): string => childPath(childPath(SPECIAL_PATHS.myDocuments, folder), file);

/** Fichier déjà là, dans une langue ou dans l'autre, sinon celui à créer. */
export const counterPath = (): string => {
  const { exists } = useFsStore.getState();
  const own = pathIn(i18n.language.startsWith('en') ? PLACES.en : PLACES.fr);
  return [own, pathIn(PLACES.fr), pathIn(PLACES.en)].find((path) => exists(path)) ?? own;
};

const digitsOf = (visits: number): string => BigInt(Math.floor(visits)).toString();

/** Dernier nombre écrit par la page elle-même. */
let written: string | null = null;

export const writeCounter = (visits: number): void => {
  const text = digitsOf(visits);
  const fs = useFsStore.getState();
  const path = counterPath();
  try {
    if (fs.exists(path) && fs.readFile(path) === text) written = text;
    if (written === text && fs.exists(path)) return;
    const folder = path.slice(0, path.lastIndexOf('\\'));
    if (!fs.exists(folder)) fs.mkdir(folder, { recursive: true });
    written = text;
    fs.writeFile(path, text);
  } catch {
    // Dossier déplacé, disque plein ou fichier en lecture seule : le compteur vit sans son fichier.
  }
};

/** Visites que le fichier annonce en plus de `visits`, si quelqu'un d'autre que la page y a écrit. */
export const addedByHand = (visits: number): number => {
  const fs = useFsStore.getState();
  const path = counterPath();
  if (written === null || !fs.exists(path)) return 0;
  const text = fs.readFile(path);
  if (text === written) return 0;
  written = text;
  const claimed = Math.min(MAX_VISITS, Number(text.replace(/\D/g, '')));
  return claimed > visits ? claimed - Math.floor(visits) : 0;
};

/** À l'ouverture de la page : le fichier a-t-il changé pendant qu'elle était fermée ? */
export const resumeCounter = (saved: number): void => {
  written = digitsOf(saved);
};
