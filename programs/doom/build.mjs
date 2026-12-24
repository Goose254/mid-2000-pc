// Compile Doom avec Emscripten, sans son JavaScript : le module ne demande que
// les fonctions de Windows (`programs/sdk/xp.h`). Appelé par `programs/build.mjs`.

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const FOLDER = import.meta.dirname;
const OUTPUT = join(FOLDER, '..', 'target', 'doom');
/** Le moteur demande 16 Mo ; un WAD de 32 Mo au plus passe un moment en trois exemplaires. */
const MEMORY = ['-sINITIAL_MEMORY=33554432', '-sMAXIMUM_MEMORY=167772160', '-sALLOW_MEMORY_GROWTH=1'];

/** Dossier d'Emscripten : celui de `EMSDK`, sinon `~/emsdk`. */
const EMSDK = process.env.EMSDK ?? join(homedir(), 'emsdk');
const EMSCRIPTEN = join(EMSDK, 'upstream', 'emscripten');
const VERSION_FILE = join(EMSCRIPTEN, 'emscripten-version.txt');

/** Version d'Emscripten, ou `undefined` s'il n'est pas installé. */
export const version = () => (existsSync(VERSION_FILE) ? readFileSync(VERSION_FILE, 'utf8').replaceAll('"', '').trim() : undefined);

/** Les niveaux, livrés à part : le site les donne tels quels. */
export const data = () => readdirSync(join(FOLDER, 'wad')).filter((name) => name.endsWith('.wad')).map((name) => ({ name, size: statSync(join(FOLDER, 'wad', name)).size }));

/** Quatre compilations à la fois : assez pour aller vite, pas assez pour manquer de mémoire. */
const JOBS = 4;

export async function build() {
  const python = (existsSync(join(EMSDK, 'python')) ? readdirSync(join(EMSDK, 'python')) : []).map((name) => join(EMSDK, 'python', name, 'python.exe')).find(existsSync) ?? 'python3';
  const env = { ...process.env, EM_CONFIG: join(EMSDK, '.emscripten'), EM_FROZEN_CACHE: '1' };
  const emcc = (args) => promisify(execFile)(python, [join(EMSCRIPTEN, 'emcc.py'), ...args], { cwd: FOLDER, env });

  const common = [
    '-O2', '-std=gnu17', '-Iengine', '-Imusic', '-Iport', '-I../sdk',
    '-DFEATURE_SOUND', '-DDOOMGENERIC_RESX=320', '-DDOOMGENERIC_RESY=200',
    // Le moteur a trente ans : ses avertissements ne nous apprennent rien.
    '-w',
  ];
  const extras = (file) =>
    file.startsWith('music/') ? ['-include', 'music.h']
    // Sans ce mot, doomgeneric n'enregistre pas les réglages.
    : file === 'engine/m_config.c' ? ['-DORIGCODE=1']
    : [];
  const files = ['engine', 'music', 'port'].flatMap((folder) =>
    readdirSync(join(FOLDER, folder)).filter((name) => name.endsWith('.c')).sort().map((name) => `${folder}/${name}`)
  );
  const objectOf = (file) => join(OUTPUT, `${file.replace('/', '-')}.o`);

  mkdirSync(OUTPUT, { recursive: true });
  const waiting = [...files];
  await Promise.all(
    Array.from({ length: JOBS }, async () => {
      for (let file = waiting.shift(); file; file = waiting.shift()) await emcc([...common, ...extras(file), '-c', file, '-o', objectOf(file)]);
    })
  );
  const wasm = join(OUTPUT, 'doom.wasm');
  await emcc([...common, ...files.map(objectOf), '-sSTANDALONE_WASM', '--no-entry',
    // Le moteur appelle parfois une fonction sous un autre type que le sien : WebAssembly s'y oppose.
    '-sEMULATE_FUNCTION_POINTER_CASTS=1',
    '-sSTACK_SIZE=262144', ...MEMORY, '-o', wasm]);
  return readFileSync(wasm);
}
