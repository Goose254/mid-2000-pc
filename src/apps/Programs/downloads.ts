/** Programmes à télécharger sur le Web de la simulation. */
import type { DownloadFile } from '@/apps/InternetExplorer/sites';
import { programContent } from './exe/binary';
import { loadProgramData, programData } from './exe/data';
import catalog from './wasm/catalog.json';

const HOST = 'www.essayez-moi.pc';
const FOLDER = '/fichiers/';

const modules = import.meta.glob<string>('./wasm/*.wasm', { eager: true, query: '?url', import: 'default' });
const shots = import.meta.glob<string>('./shots/*.png', { eager: true, query: '?url', import: 'default' });

type Program = (typeof catalog.programs)[number] & { data?: { name: string; size: number }[] };

/** Les données arrivent avec le programme, mais restent dans le cache du navigateur. */
const load = async ({ id, size, data = [] }: Program): Promise<{ content: string; dataUrl: string }> => {
  const [response] = await Promise.all([fetch(modules[`./wasm/${id}.wasm`]), ...data.map((file) => loadProgramData(programData(file.name, file.size)))]);
  if (!response.ok) throw new Error(`Programme introuvable : ${id}`);
  return programContent(new Uint8Array(await response.arrayBuffer()), data.length > 0 ? size : undefined);
};

/** Fichier que propose cette adresse, si c'est un programme. */
export const programDownload = (host: string, pathname: string): DownloadFile | undefined => {
  const program = host === HOST && catalog.programs.find(({ file }) => pathname === FOLDER + file);
  return program ? { name: program.file, content: '', size: program.size, host, load: () => load(program) } : undefined;
};

/** `{{rondepiSize}}` et `{{rondepiShot}}` dans les pages du site. */
export const programValues = (): Record<string, string> =>
  Object.fromEntries(
    catalog.programs.flatMap(({ id, size, version }) => [
      [`${id}Size`, String(Math.ceil(size / 1024))],
      [`${id}Version`, version],
      [`${id}Shot`, shots[`./shots/${id}.png`] ?? ''],
    ])
  );
