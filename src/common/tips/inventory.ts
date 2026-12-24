/**
 * Inventaire de ce qu'il y a à essayer : `A-ESSAYER.md`, à la racine du projet,
 * lu tel quel par le site « Astuces XP » et par la page perso du jeu.
 */
import i18n from 'i18next';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export interface Tip {
  id: string;
  /** Programmes et pages que l'astuce montre. */
  shows: string[];
  /** Rubrique du fichier, `pannes` par exemple. */
  category: string;
  title: string;
  where: string;
  how: string;
  what: string;
}

export interface Inventory {
  categories: { id: string; title: string }[];
  tips: Tip[];
}

/** `<!-- id : programmes -->`, puis un titre de niveau 2 (rubrique) ou 3 (astuce) ; une astuce tient en trois lignes de liste. */
export const parseInventory = (markdown: string): Inventory => {
  const inventory: Inventory = { categories: [], tips: [] };
  for (const [, id, shows = '', level, title, body] of markdown.replace(/\r/g, '').matchAll(/^<!-- ([\w-]+)(?: : (.+?))? -->\n(#{2,3}) (.+)\n([\s\S]*?)(?=^<!-- |$(?![\s\S]))/gm)) {
    if (level === '##') {
      inventory.categories.push({ id, title });
      continue;
    }
    const [where = '', how = '', what = ''] = [...body.matchAll(/^- \*\*[^*]+\*\*\s?: (.+)$/gm)].map((line) => line[1].trim());
    inventory.tips.push({ id, shows: shows.split(', ').filter(Boolean), category: inventory.categories[inventory.categories.length - 1]?.id ?? '', title, where, how, what });
  }
  return inventory;
};

const EMPTY: Inventory = { categories: [], tips: [] };
const SOURCES = {
  fr: () => import('../../../A-ESSAYER.md?raw'),
  en: () => import('../../../A-ESSAYER.en.md?raw'),
};
const loaded: Partial<Record<keyof typeof SOURCES, Inventory>> = {};

const languageOf = (language: string): keyof typeof SOURCES => (language.startsWith('en') ? 'en' : 'fr');

export const loadInventory = async (language = i18n.language): Promise<Inventory> => {
  const key = languageOf(language);
  loaded[key] ??= parseInventory((await SOURCES[key]()).default);
  return loaded[key];
};

/** Astuce déjà chargée, dans la langue de Windows. */
export const findTip = (id: string): Tip | undefined => loaded[languageOf(i18n.language)]?.tips.find((tip) => tip.id === id);

export const useInventory = (): Inventory => {
  const { i18n: translation } = useTranslation();
  const [inventory, setInventory] = useState(EMPTY);
  useEffect(() => {
    let isCurrent = true;
    void loadInventory(translation.language).then((next) => isCurrent && setInventory(next));
    return () => {
      isCurrent = false;
    };
  }, [translation.language]);
  return inventory;
};
