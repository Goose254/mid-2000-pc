// Compile les programmes Rust, et Doom s'il y a Emscripten, puis colle dans chaque module ses ressources :
// fiche, icône et installation. Le résultat est versionné dans
// src/apps/Programs/wasm : ni la CI ni l'hébergeur n'ont besoin de Rust.
//
//   npm run programs            recompile
//   npm run programs -- --check compare avec les fichiers versionnés

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as doom from './doom/build.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT = join(ROOT, '..', 'src', 'apps', 'Programs', 'wasm');
const CATALOG = join(OUTPUT, 'catalog.json');
const isCheck = process.argv.includes('--check');

const text = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');

function leb(value) {
  const bytes = [];
  do {
    bytes.push((value & 127) | (value > 127 ? 128 : 0));
    value >>>= 7;
  } while (value);
  return Buffer.from(bytes);
}

function section(name, content) {
  const label = Buffer.from(name);
  const body = Buffer.concat([leb(label.length), label, Buffer.from(content)]);
  return Buffer.concat([Buffer.from([0]), leb(body.length), body]);
}

const rustc = execFileSync('rustc', ['--version'], { encoding: 'utf8' }).split(' ')[1];
const previous = existsSync(CATALOG) ? JSON.parse(text(CATALOG)) : undefined;
if (previous && previous.rustc !== rustc) {
  console.warn(`rustc ${rustc} ; fichiers versionnés faits avec ${previous.rustc} : les octets peuvent changer.`);
}

const env = { ...process.env };
for (const name of ['RUSTFLAGS', 'CARGO_ENCODED_RUSTFLAGS', 'CARGO_TARGET_DIR']) delete env[name];
execFileSync('cargo', ['build', '--release', '--locked', '--offline'], { cwd: ROOT, env, stdio: 'inherit' });

// Doom est en C : sans Emscripten, sa version versionnée reste en place.
const emscripten = doom.version();
const doomCode = emscripten && (await doom.build());
if (!emscripten) console.warn('Emscripten absent : Doom n’est pas recompilé.');
else if (previous?.emscripten && previous.emscripten !== emscripten) {
  console.warn(`Emscripten ${emscripten} ; Doom versionné fait avec ${previous.emscripten} : les octets peuvent changer.`);
}

const programs = readdirSync(ROOT)
  .filter((folder) => existsSync(join(ROOT, folder, 'program.json')) && (folder !== 'doom' || doomCode))
  .sort()
  .map((folder) => {
    const file = (name) => text(join(ROOT, folder, name)).trim();
    const both = (name) => ({ fr: file(`${name}.fr.txt`), en: file(`${name}.en.txt`) });
    const isDoom = folder === 'doom';
    // La licence libre se donne en entier, avec celle des niveaux.
    const terms = isDoom ? ['COPYING', 'wad/copyright.txt'].map((name) => `\n\n${'='.repeat(70)}\n\n${file(name)}`).join('') : '';
    const licence = both('licence');
    const data = isDoom ? doom.data() : [];
    const { setup, ...about } = JSON.parse(file('program.json'));
    const code = isDoom ? doomCode : readFileSync(join(ROOT, 'target', 'wasm32-unknown-unknown', 'release', `${folder}.wasm`));
    const icon = file('icon.svg').replace(/>\s+</g, '><');
    const bytes = Buffer.concat([
      code,
      section('xp.about', JSON.stringify(about)),
      section('xp.icon', icon),
      section('xp.setup', JSON.stringify({ ...setup, licence: { fr: licence.fr + terms, en: licence.en + terms }, readme: both('lisezmoi'), ...(isDoom && { data }) })),
    ]);
    if (!WebAssembly.validate(bytes)) throw new Error(`${folder} : module invalide`);
    const size = data.reduce((total, part) => total + part.size, bytes.length);
    return { bytes, entry: { id: about.id, name: about.name, version: about.version, file: setup.file, size, ...(isDoom && { data }) } };
  });

const kept = doomCode ? [] : (previous?.programs.filter(({ id }) => id === 'doom') ?? []);
const entries = [...kept, ...programs.map(({ entry }) => entry)].sort((a, b) => (a.id < b.id ? -1 : 1));
const catalog = `${JSON.stringify({ rustc, emscripten: emscripten ?? previous?.emscripten, programs: entries }, null, 2)}\n`;
const files = [
  ...programs.map(({ bytes, entry }) => [join(OUTPUT, `${entry.id}.wasm`), bytes]),
  [CATALOG, Buffer.from(catalog)],
];

if (isCheck) {
  const stale = files.filter(([path, bytes]) => {
    if (!existsSync(path)) return true;
    const known = path === CATALOG ? Buffer.from(text(path)) : readFileSync(path);
    return !known.equals(bytes);
  });
  stale.forEach(([path]) => console.error(`À recompiler : ${path}`));
  process.exitCode = stale.length > 0 ? 1 : 0;
} else {
  mkdirSync(OUTPUT, { recursive: true });
  files.forEach(([path, bytes]) => writeFileSync(path, bytes));
}
for (const { entry } of programs) console.log(`${entry.file.padEnd(20)} ${entry.size} octets`);
