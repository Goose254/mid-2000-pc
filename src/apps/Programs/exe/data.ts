/**
 * Gros fichiers de données d'un programme, versionnés dans `programs/`. Le
 * disque virtuel n'en garde que le nom et la taille (`builtin:doom1.wad/4196020`) :
 * les octets viennent du site au téléchargement, puis du cache du navigateur.
 */
const FILES = Object.fromEntries(
  Object.entries(import.meta.glob<string>('/programs/*/wad/*.wad', { eager: true, query: '?url', import: 'default' })).map(([path, url]) => [path.replace(/^.*\//, ''), url])
);

const nameOf = (content: string): string => /^builtin:([^/]+)\/\d+$/.exec(content)?.[1] ?? '';

export const isProgramData = (content: string): boolean => nameOf(content) in FILES;

export const programData = (name: string, size: number): string => `builtin:${name}/${size}`;

export const loadProgramData = async (content: string): Promise<Uint8Array> => {
  const response = await fetch(FILES[nameOf(content)]);
  if (!response.ok) throw new Error(`Données introuvables : ${nameOf(content)}`);
  return new Uint8Array(await response.arrayBuffer());
};
