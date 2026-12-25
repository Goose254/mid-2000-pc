/**
 * Programmes d'Essayez-Moi dont la page perso fait gagner la licence. Aucun ne
 * fait partie de Windows, qui marche sans eux, et chacun s'essaie une minute.
 */
import i18n from 'i18next';

export const SHAREWARE = [
  { id: 'pixel', file: 'pixel13.exe', version: '1.3', size: 421_888, price: 1_500, fr: 'Pixel, la chatte de Kévin', en: "Pixel, Kevin's cat" },
  { id: 'cassebureau', file: 'casse20.exe', version: '2.0', size: 688_128, price: 25_000, fr: 'Casse-bureau', en: 'Desk Smasher' },
  { id: 'aquarium', file: 'aquarium11.exe', version: '1.1', size: 1_204_224, price: 400_000, fr: 'Aquarium', en: 'Fish Tank' },
  { id: 'apesanteur', file: 'apesanteur09.exe', version: '0.9', size: 262_144, price: 15e6, fr: 'Apesanteur', en: 'Zero Gravity' },
  { id: 'cube', file: 'cube10.exe', version: '1.0', size: 913_408, price: 1e9, fr: 'Bureau en cube', en: 'Cube Desktop' },
  { id: 'demo', file: 'demo64k.exe', version: '64k', size: 65_536, price: 60e9, fr: 'Gratin, la démo', en: 'Gratin, the demo' },
  { id: 'skins', file: 'skins50.exe', version: '5.0', size: 1_540_096, price: 5e12, fr: 'Zicamp, le lecteur à skins', en: 'Zicamp, the skinned player' },
  { id: 'disquette', file: 'disquette.exe', version: '1.44', size: 1_622_016, price: 400e12, fr: 'La disquette de Julien', en: "Julien's floppy" },
] as const;
export type SharewareId = (typeof SHAREWARE)[number]['id'];

export const isShareware = (id: string): id is SharewareId => SHAREWARE.some((program) => program.id === id);
export const sharewareOf = (id: SharewareId): (typeof SHAREWARE)[number] => SHAREWARE.find((program) => program.id === id)!;
export const sharewareName = (id: SharewareId): string => sharewareOf(id)[i18n.language.startsWith('en') ? 'en' : 'fr'];

export const LICENCES_URL = 'http://www.essayez-moi.pc/licences';
