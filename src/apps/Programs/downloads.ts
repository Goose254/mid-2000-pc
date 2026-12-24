/** Programmes à télécharger sur le Web de la simulation. */
import type { DownloadFile } from '@/apps/InternetExplorer/sites';
import { programContent } from './exe/binary';
import catalog from './wasm/catalog.json';

const HOST = 'www.essayez-moi.pc';
const FOLDER = '/fichiers/';

const modules = import.meta.glob<string>('./wasm/*.wasm', { eager: true, query: '?url', import: 'default' });
const shots = import.meta.glob<string>('./shots/*.png', { eager: true, query: '?url', import: 'default' });

const load = async (id: string): Promise<{ content: string; dataUrl: string }> => {
  const response = await fetch(modules[`./wasm/${id}.wasm`]);
  if (!response.ok) throw new Error(`Programme introuvable : ${id}`);
  return programContent(new Uint8Array(await response.arrayBuffer()));
};

/** Fichier que propose cette adresse, si c'est un programme. */
export const programDownload = (host: string, pathname: string): DownloadFile | undefined => {
  const program = host === HOST && catalog.programs.find(({ file }) => pathname === FOLDER + file);
  return program ? { name: program.file, content: '', size: program.size, host, load: () => load(program.id) } : undefined;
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
