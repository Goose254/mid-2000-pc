/** Styles visuels présents sur le disque, et `uxtheme.dll`, qui n'accepte que ceux que Microsoft a signés. */
import { create } from 'zustand';
import { childPath, useFsStore } from '../fs';
import { mediumIn } from '../fs/media';
import { useDisplayStore, withScheme } from '../stores/displayStore';
import { logEvent } from '../stores/eventLogStore';
import { tried } from '../tips/triedStore';
import { styleOfContent, VisualStyle } from './catalog';

const THEMES = 'C:\\WINDOWS\\Resources\\Themes';
export const UXTHEME = 'C:\\WINDOWS\\system32\\uxtheme.dll';
const BACKUP = `${UXTHEME}.backup`;
export const UXTHEME_VERSION = '6.0.2900.5512';
const PATCHED = `MZ uxtheme.dll ${UXTHEME_VERSION} (patched)`;
const SIZE = 219_648;

export interface InstalledStyle {
  path: string;
  style: VisualStyle;
}

/** Windows ne lit `uxtheme.dll` qu'en démarrant : une fois modifiée, il faut redémarrer. */
export const useSignatureStore = create<{ isChecked: boolean }>(() => ({ isChecked: true }));

const readContent = (path: string): string => {
  const node = useFsStore.getState().node(path);
  return node?.type === 'file' ? node.content : '';
};

export const isPatched = (): boolean => readContent(UXTHEME) === PATCHED;

export const styleAt = (path: string): InstalledStyle | null => {
  const style = styleOfContent(readContent(path));
  return style ? { path, style } : null;
};

/** Windows accepte-t-il ce fichier ? */
export const isAccepted = ({ style }: InstalledStyle): boolean => style.isSigned || !useSignatureStore.getState().isChecked;

/** Styles que Windows trouve seul : `Themes\<Nom>\<Nom>.msstyles`, le dossier portant le nom du fichier. */
export const listStyles = (): InstalledStyle[] => {
  const fs = useFsStore.getState();
  if (!fs.exists(THEMES)) return [];
  return fs.readDir(THEMES).flatMap(({ path, name, type }) => {
    const found = type === 'folder' ? styleAt(childPath(path, `${name}.msstyles`)) : null;
    return found && isAccepted(found) ? [found] : [];
  });
};

/** Style à employer quand on ouvre un fichier : sa copie déjà installée, sinon lui-même ; `null` si Windows le refuse. */
export const styleToOpen = (path: string): InstalledStyle | null => {
  const found = styleAt(path);
  if (!found || !isAccepted(found)) return null;
  return listStyles().find(({ style }) => style.id === found.style.id) ?? found;
};

/** Au démarrage : `uxtheme.dll` est relue, et un style disparu ou refusé laisse la place à Luna. */
export const startVisualStyles = (): void => {
  useSignatureStore.setState({ isChecked: !isPatched() });
  const { settings, change } = useDisplayStore.getState();
  if (!settings.styleFile) return;
  const current = styleAt(settings.styleFile);
  if (!current || !isAccepted(current)) change({ ...withScheme(settings, 'blue'), styleFile: null });
};

const write = (path: string, content: string): void => {
  // Son contenu n'est pas reproduit : la taille s'annonce.
  useFsStore.getState().writeFile(path, content, `data:application/octet-stream;size=${SIZE},`);
};

/** Garde l'original à côté, puis modifie le fichier. */
export const patchSignatures = (): void => {
  write(BACKUP, '');
  write(UXTHEME, PATCHED);
  tried('patcher-uxtheme');
};

export const restoreSignatures = (): void => {
  write(UXTHEME, '');
  const fs = useFsStore.getState();
  if (fs.exists(BACKUP)) fs.deletePermanently(BACKUP);
};

/** Protection de fichiers Windows : l'original revient du CD, s'il est dans le lecteur. */
export const restoreFromDisc = (): boolean => {
  if (mediumIn(useFsStore.getState().media, 'D:')?.kind !== 'system') return false;
  restoreSignatures();
  tried('restaurer-uxtheme');
  logEvent('system', 'info', 'Windows File Protection', 64002, 'fileRestored', { file: 'uxtheme.dll', version: UXTHEME_VERSION });
  return true;
};

/** L'utilisateur garde la version modifiée. */
export const keepUnrecognized = (user: string): void =>
  logEvent('system', 'info', 'Windows File Protection', 64005, 'fileKept', { file: 'uxtheme.dll', version: UXTHEME_VERSION, user });
