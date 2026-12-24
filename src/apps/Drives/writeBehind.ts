/** Ce que Windows n'a pas encore écrit sur la clé USB, quand elle est optimisée pour les performances. */
import { FsFolderNode, mediumIn, useFsStore } from '@/common/fs';
import { diffFolder } from '@/common/fs/shares';
import { useDiskPolicyStore } from '@/common/stores/diskPolicyStore';

/** Temps que Windows garde un fichier avant de l'écrire. */
export const WRITE_DELAY_MS = 20_000;

/** Écritures récentes : leur heure, et la clé telle qu'elle était juste avant. */
let recent: { at: number; before: FsFolderNode }[] = [];

useFsStore.subscribe((state, previous) => {
  if (state.media === previous.media) return;
  const root = mediumIn(state.media, 'E:')?.root;
  const before = mediumIn(previous.media, 'E:')?.root;
  if (!root || !before || !useDiskPolicyStore.getState().settings.isKeyCached) recent = [];
  else if (diffFolder(before, root).length > 0) recent = [...unwritten(), { at: Date.now(), before }];
});

const unwritten = () => !useDiskPolicyStore.getState().settings.isKeyCached ? [] : recent.filter(({ at }) => Date.now() - at < WRITE_DELAY_MS);

const pathOf = (id: string, folder: FsFolderNode, path = 'E:'): string | undefined => {
  for (const child of folder.children) {
    const own = `${path}\\${child.name}`;
    const found = child.id === id ? own : child.type === 'folder' ? pathOf(id, child, own) : undefined;
    if (found) return found;
  }
  return undefined;
};

/** Ce qu'il reste de la clé si on l'arrache maintenant, et le premier fichier perdu ; `null` si tout est écrit. */
export const lostWrites = (): { root: FsFolderNode; file: string } | null => {
  const [oldest] = unwritten();
  const root = mediumIn(useFsStore.getState().media, 'E:')?.root;
  if (!oldest || !root) return null;
  const changes = diffFolder(oldest.before, root);
  if (changes.length === 0) return null;
  const added = changes.find((change) => change.kind === 'put');
  return { root: oldest.before, file: (added && pathOf(added.node.id, root)) ?? 'E:\\' };
};
