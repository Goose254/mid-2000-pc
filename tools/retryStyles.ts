/** Vite note qu'il a demandé une feuille de style, même si elle n'arrive pas : le programme s'ouvrait ensuite sans elle. */
import type { Plugin } from 'vite';

const HELPER = '\0vite/preload-helper.js';
const FAILURE = /\(\) => rej\(new Error\(`Unable to preload CSS for \$\{dep\}`\)\)/;

/** Une feuille manquée est oubliée : l'essai suivant la redemande, et l'attend. */
export const retryStyles = (): Plugin => ({
  name: 'retry-styles',
  apply: 'build',
  transform(code, id) {
    if (id !== HELPER) return;
    if (!FAILURE.test(code)) this.error('Le chargement de Vite a changé : revoir tools/retryStyles.ts.');
    return { code: code.replace(FAILURE, (reject) => `() => { delete seen[dep]; link.remove(); (${reject})(); }`), map: null };
  },
});
