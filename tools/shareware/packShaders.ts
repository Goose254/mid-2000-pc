/** Les effets de la Démo, sans commentaires ni espaces : son code tient alors dans les 65 536 octets dont elle se vante. */
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

const RAW = '.glsl?raw';

/** Une directive (`#define`, `//#include`) garde sa ligne ; tout le reste se suit. */
export const pack = (source: string): string =>
  source
    .split(/\r?\n/)
    .map((line) => (line.startsWith('//#') ? line : line.replace(/\/\/.*/, '')).trim())
    .filter(Boolean)
    .map((line) => (/^(\/\/)?#/.test(line) ? `\n${line}\n` : `${line} `))
    .join('')
    // `a - -b` garde son espace.
    .replace(/ *([{}()[\],;=*/<>?:&|]|(?<![+-] ?)[+-](?! ?[+-])) */g, '$1')
    .replace(/\n+/g, '\n')
    .trim();

export const packShaders = (): Plugin => ({
  name: 'pack-shaders',
  enforce: 'pre',
  apply: 'build',
  load: (id) => (id.endsWith(RAW) ? `export default ${JSON.stringify(pack(readFileSync(id.slice(0, -'?raw'.length), 'utf8')))};` : undefined),
});
