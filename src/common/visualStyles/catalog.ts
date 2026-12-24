/** Styles visuels (`.msstyles`) que l'on trouve hors de Windows, et leurs archives à télécharger. */
import { createFileNode, createFolderNode } from '../fs/tree';
import type { FsNode } from '../fs/types';
import type { ColorScheme } from '../stores/displayStore';

export interface VisualStyle {
  id: string;
  /** Nom que le fichier donne au style, dans « Fenêtres et boutons ». */
  name: string;
  file: string;
  size: number;
  /** Signé par Microsoft : Windows l'accepte tel quel. */
  isSigned: boolean;
  /** Modèles de couleurs, sous le nom que leur donne le fichier. */
  schemes: { id: ColorScheme; name: string }[];
}

const INSPIRAT = { name: 'LunaInsp', file: 'LunaInsp.msstyles', isSigned: false };

export const VISUAL_STYLES: VisualStyle[] = [
  { id: 'royale', name: 'Media Center style', file: 'Royale.msstyles', size: 1_347_728, isSigned: true, schemes: [{ id: 'royale', name: 'Royale' }] },
  { id: 'noir', name: 'Royale', file: 'Royale Noir.msstyles', size: 2_703_504, isSigned: true, schemes: [{ id: 'noir', name: 'Royale Noir' }, { id: 'royale', name: 'Royale' }] },
  { id: 'zune', name: 'Zune Style', file: 'Zune.msstyles', size: 1_343_632, isSigned: true, schemes: [{ id: 'zune', name: 'Default' }] },
  { id: 'embedded', name: 'Embedded Style', file: 'Embedded.msstyles', size: 1_347_728, isSigned: true, schemes: [{ id: 'embedded', name: 'Default' }] },
  { ...INSPIRAT, id: 'inspirat-aqua', size: 3_624_960, schemes: [{ id: 'inspirat-aqua', name: 'Normal' }] },
  { ...INSPIRAT, id: 'inspirat-graphite', size: 3_624_960, schemes: [{ id: 'inspirat-graphite', name: 'Normal' }] },
  { ...INSPIRAT, id: 'inspirat-typha', size: 3_612_672, schemes: [{ id: 'inspirat-typha', name: 'Normal' }] },
];

/** Contenu d'un `.msstyles` du disque virtuel : le nom du style, dessiné par le site, et sa taille. */
const PREFIX = 'builtin:style/';
export const styleContent = ({ id, size }: VisualStyle): string => `${PREFIX}${id}/${size}`;
export const styleOfContent = (content: string): VisualStyle | undefined =>
  content.startsWith(PREFIX) ? VISUAL_STYLES.find(({ id }) => id === content.slice(PREFIX.length).split('/')[0]) : undefined;

/** Une archive à télécharger : ses dossiers, un style chacun, et sa taille. */
export interface StyleArchive {
  size: number;
  folders: Record<string, string>;
  /** Un `Lisezmoi.txt` l'accompagne. */
  hasReadme?: boolean;
}

export const STYLE_ARCHIVES: Record<string, StyleArchive> = {
  'Royale.zip': { size: 640_212, folders: { Royale: 'royale' } },
  'RoyaleNoir.zip': { size: 1_204_224, folders: { 'Royale Noir': 'noir' } },
  'Zune.zip': { size: 655_360, folders: { Zune: 'zune' } },
  'Embedded.zip': { size: 648_192, folders: { Embedded: 'embedded' } },
  'LunaInspirat.zip': { size: 4_812_800, folders: { Aqua: 'inspirat-aqua', Graphite: 'inspirat-graphite', Typha: 'inspirat-typha' }, hasReadme: true },
};

/** Programme qui retire de `uxtheme.dll` le contrôle des signatures. */
export const PATCHER_CONTENT = 'builtin:uxtheme-patcher/118784';

/** Contenu d'une archive, à décompresser où l'on veut. */
export const archiveFiles = ({ folders }: StyleArchive, readme: FsNode | null, now: number): FsNode[] => [
  ...(readme ? [readme] : []),
  ...Object.entries(folders).map(([folder, id]) => {
    const style = VISUAL_STYLES.find((candidate) => candidate.id === id)!;
    return { ...createFolderNode(folder, now), children: [createFileNode(style.file, styleContent(style), now)] };
  }),
];
