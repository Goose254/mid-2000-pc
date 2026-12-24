/** Reconnaît les programmes posés sur le disque virtuel. */
import { packageOfSetup } from '@/common/drivers/packages';
import { PATCHER_CONTENT } from '@/common/visualStyles/catalog';
import { extensionOf, useFsStore } from '@/common/fs';
import { bytesOf } from './binary';
import { parseProgram, ProgramFile } from './format';

/** Fiches déjà lues ; un fichier réécrit change de date. */
const known = new Map<string, { stamp: string; file: ProgramFile | null }>();

/**
 * Programme que contient un fichier : `undefined` pour un programme de Windows
 * (vide sur le disque, il ne vit que par son nom) ou l'installation d'un pilote, `null` pour un fichier qui
 * n'est pas une application valide.
 */
export const programAt = (path: string): ProgramFile | null | undefined => {
  if (!['exe', 'com'].includes(extensionOf(path))) return undefined;
  const node = useFsStore.getState().node(path);
  if (node?.type !== 'file' || (!node.content && node.dataUrl === undefined)) return undefined;
  if (packageOfSetup(node.content) || node.content === PATCHER_CONTENT) return undefined;
  const stamp = `${node.modifiedAt}-${node.size}`;
  const found = known.get(node.id);
  if (found?.stamp === stamp) return found.file;
  let file: ProgramFile | null = null;
  try {
    file = parseProgram(bytesOf(node));
  } catch {
    // Contenu illisible : fichier endommagé.
  }
  known.set(node.id, { stamp, file });
  return file;
};
