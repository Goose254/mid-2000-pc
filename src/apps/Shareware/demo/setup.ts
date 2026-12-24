import type { NativeSetup } from '../native';

/** Pas d'installation : une démo tient dans son fichier, et n'en laisse aucun autre. */
const demo: NativeSetup = {
  name: { fr: 'Gratin', en: 'Gratin' },
  publisher: 'Les Noyaux',
  description: { fr: 'Une recette en 65 536 octets', en: 'A recipe in 65,536 bytes' },
  exe: 'demo64k.exe',
};

export default demo;
