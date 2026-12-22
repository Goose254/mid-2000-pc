/** Rubriques d'aide : un fichier HTML par langue, une balise `<article>` par rubrique. */
import french from './topics/fr.html?raw';
import english from './topics/en.html?raw';

/** Thèmes de la page d'accueil, par paquets : chaque paquet a son image. */
export const HELP_AREAS = [
  ['whatsnew', 'media', 'basics'],
  ['web', 'remote', 'security'],
  ['customize', 'accessibility'],
  ['printing', 'performance', 'hardware', 'fix'],
] as const;
export const HELP_GROUPS = HELP_AREAS.flat();
export type HelpGroup = (typeof HELP_AREAS)[number][number];

export interface HelpTopic {
  id: string;
  group: HelpGroup;
  title: string;
  html: string;
}

const parse = (source: string): HelpTopic[] =>
  [...source.matchAll(/<article id="([^"]+)" data-group="([^"]+)" title="([^"]+)">([\s\S]*?)<\/article>/g)].map(
    ([, id, group, title, html]) => ({ id, group: group as HelpGroup, title, html })
  );

const topics = { fr: parse(french), en: parse(english) };

export const helpTopics = (language: string): HelpTopic[] => (language.startsWith('en') ? topics.en : topics.fr);

const fold = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Rubriques qui contiennent tous les mots ; celles dont le titre les contient passent devant. */
export const searchHelp = (query: string, language: string): HelpTopic[] => {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const has = (text: string) => words.every((word) => fold(text).includes(word));
  const found = helpTopics(language).filter(({ title, html }) => has(`${title} ${html.replace(/<[^>]*>/g, ' ')}`));
  return [...found.filter(({ title }) => has(title)), ...found.filter(({ title }) => !has(title))];
};
