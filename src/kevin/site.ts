/**
 * La page perso de Kévin : sur son disque, et en ligne. Ce qui y change tout
 * seul (compteur, livre d'or) s'écrit entre `<!--#echo ... -->` dans son
 * fichier ; le serveur de Toile 2000 le remplace en l'envoyant.
 */
import i18n from 'i18next';

import { readStored, writeStored } from '@/common/utils/storage';
import { changeVisit, withLetter } from './visit';

const KEY = 'mid-2000-pc-kevin-site-v1';
const sources = import.meta.glob<string>('../apps/InternetExplorer/pages/*/kevin.html', { query: '?raw', import: 'default' });

/** Son compte chez Toile 2000. */
export const ACCOUNT = { host: 'membres.toile2000.pc', user: 'kevin', password: 'pixel' };

const toFile = (html: string): string => html.replace(/\{\{(\w+)\}\}/g, "<!--#echo var='$1' -->").replace(/\r?\n/g, '\r\n');
const toPage = (file: string): string => file.replace(/<!--#echo var='(\w+)' -->/g, '{{$1}}');

const published = (): string | null => {
  const html = readStored(KEY, 'bureau');
  return typeof html === 'string' ? html : null;
};

/** Ce qui est en ligne, tel qu'il est écrit dans son fichier. */
export const onlineFile = async (): Promise<string> => published() ?? toFile(await sources[`../apps/InternetExplorer/pages/${i18n.language.startsWith('en') ? 'en' : 'fr'}/kevin.html`]());

/** Page mise en ligne à la place de celle d'origine. */
export const publishedPage = (): string | null => {
  const html = published();
  return html === null ? null : toPage(html);
};

/** Met un fichier en ligne ; si la page a changé, son cousin l'appelle, et il vous écrit. */
export const publish = async (html: string): Promise<boolean> => {
  if (html === (await onlineFile())) return false;
  writeStored(KEY, html, 'bureau');
  changeVisit({ letters: withLetter({ kind: 'site', time: Date.now() }) });
  return true;
};
