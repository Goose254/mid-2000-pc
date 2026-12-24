/** « Source » : le HTML de la page à cet instant, avec le mot de son auteur. */
import { counterPath } from './counterFile';
import { windowTitle } from './page';
import { useHomePageStore } from './store';
import { gameText } from './texts';

const BLOCKS = 'div|header|footer|h1|h2|p|table|tbody|tr|figure|svg|label';

export const pageSource = (page: HTMLElement): string => {
  const copy = page.cloneNode(true) as HTMLElement;
  const style = copy.querySelector('style')?.textContent ?? '';
  // Ce qui passe sur la page n'en fait pas partie.
  copy.querySelectorAll('style, canvas, .bump, .spark, .intro').forEach((element) => element.remove());
  const title = document.createElement('title');
  title.textContent = windowTitle(useHomePageStore.getState().game);
  return [
    '<html>',
    '<head>',
    title.outerHTML,
    `<!--\n${gameText('page.sourceNote', { path: counterPath() })}\n-->`,
    `<style>\n${style.trim().replace(/}(?=[^\n])/g, '}\n')}\n</style>`,
    '</head>',
    `<body>${copy.innerHTML.replace(new RegExp(`<(?:${BLOCKS})\\b|</(?:div|table|header|footer)>`, 'g'), '\n$&')}`,
    '</body>',
    '</html>',
  ].join('\n');
};
