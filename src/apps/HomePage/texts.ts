/** Textes du jeu, chargés avec lui : le paquet principal n'a pas à les porter. */
import i18n from 'i18next';

import en from './texts/en.json';
import fr from './texts/fr.json';
import { formatNumber, linkAfter } from './engine/numbers';

Object.entries({ en, fr }).forEach(([language, texts]) => i18n.addResourceBundle(language, 'HomePage', texts, true, true));

export const gameText = (key: string, values?: Record<string, string | number>): string => i18n.t(`HomePage:${key}`, values ?? {});

/** Nombre de visites ou de points, dans la langue de Windows. */
export const amount = (value: number, digits = 0): string => formatNumber(value, i18n.language, digits);

export const linkOf = (number: string): string => linkAfter(number, i18n.language);
export const quantity = (value: number, digits = 0): string => {
  const number = amount(value, digits);
  return number + linkOf(number);
};
