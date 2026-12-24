// Compile les programmes Rust, puis colle dans chaque module ses ressources :
// fiche, icône et installation. Le résultat est versionné dans
// src/apps/Programs/wasm : ni la CI ni l'hébergeur n'ont besoin de Rust.
//
//   npm run programs            recompile
//   npm run programs -- --check compare avec les fichiers versionnés

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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

const programs = readdirSync(ROOT)
  .filter((folder) => existsSync(join(ROOT, folder, 'program.json')))
  .sort()
  .map((folder) => {
    const file = (name) => text(join(ROOT, folder, name)).trim();
    const both = (name) => ({ fr: file(`${name}.fr.txt`), en: file(`${name}.en.txt`) });
    const { setup, ...about } = JSON.parse(file('program.json'));
    const code = readFileSync(join(ROOT, 'target', 'wasm32-unknown-unknown', 'release', `${folder}.wasm`));
    const icon = file('icon.svg').replace(/>\s+</g, '><');
    const bytes = Buffer.concat([
      code,
      section('xp.about', JSON.stringify(about)),
      section('xp.icon', icon),
      section('xp.setup', JSON.stringify({ ...setup, licence: both('licence'), readme: both('lisezmoi') })),
    ]);
    if (!WebAssembly.validate(bytes)) throw new Error(`${folder} : module invalide`);
    return { bytes, entry: { id: about.id, name: about.name, version: about.version, file: setup.file, size: bytes.length } };
  });

const catalog = `${JSON.stringify({ rustc, programs: programs.map(({ entry }) => entry) }, null, 2)}\n`;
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
