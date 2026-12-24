/** Textes des programmes d'Essayez-Moi, chargés avec le premier que l'on lance. */
import i18n from 'i18next';

import en from './texts/en.json';
import fr from './texts/fr.json';

Object.entries({ en, fr }).forEach(([language, texts]) => i18n.addResourceBundle(language, 'Shareware', texts, true, true));

export const sharewareText = (key: string, values?: Record<string, string | number>): string => i18n.t(`Shareware:${key}`, values ?? {});
