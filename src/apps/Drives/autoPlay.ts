/** Exécution automatique : ce que contient un disque, et ce que Windows propose d'en faire. */
import { openPath } from '@/apps/openPath';
import type { ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import type { MediaPlayerLaunchArgs } from '@/apps/MediaPlayer/main';
import type { PictureViewerLaunchArgs } from '@/apps/PictureViewer/main';
import { DRIVE_OF, fileKind, FsFolderNode, FsMedium, isRecordable, useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import { createSettingsStore } from '@/common/stores/settingsStore';

export type Content = 'music' | 'pictures' | 'audio' | 'blank' | 'mixed';
export type AutoPlayAction = 'playDisc' | 'playFiles' | 'slideshow' | 'view' | 'open' | 'openBlank' | 'nothing';

export const CONTENTS: Content[] = ['music', 'pictures', 'audio', 'blank', 'mixed'];

export const ACTIONS: Record<Content, AutoPlayAction[]> = {
  music: ['playDisc', 'open', 'nothing'],
  pictures: ['slideshow', 'view', 'open', 'nothing'],
  audio: ['playFiles', 'open', 'nothing'],
  blank: ['openBlank', 'nothing'],
  mixed: ['slideshow', 'playFiles', 'open', 'nothing'],
};

/** Action retenue pour chaque contenu ; absente, Windows la demande. */
export const useAutoPlayStore = createSettingsStore<Partial<Record<Content, AutoPlayAction>>>('mid-2000-pc-autoplay-v1', {});

/** Fichiers d'une nature, où qu'ils soient sur le disque. */
export const filesOf = (folder: FsFolderNode, path: string, kind: 'image' | 'audio'): string[] =>
  folder.children.flatMap((node) => {
    const child = `${path.replace(/\\$/, '')}\\${node.name}`;
    if (node.type === 'folder') return filesOf(node, child, kind);
    return fileKind(node.name) === kind ? [child] : [];
  });

const countFiles = (folder: FsFolderNode): number =>
  folder.children.reduce((sum, node) => sum + (node.type === 'folder' ? countFiles(node) : 1), 0);

export const contentOf = (medium: FsMedium): Content => {
  const { root, kind } = medium;
  if (kind === 'audio') return 'music';
  if (!root || (isRecordable(medium) && root.children.length === 0)) return 'blank';
  const total = countFiles(root);
  if (total > 0 && filesOf(root, '', 'image').length === total) return 'pictures';
  if (total > 0 && filesOf(root, '', 'audio').length === total) return 'audio';
  return 'mixed';
};

/** Actions possibles : un disque sans image ne propose pas de diaporama. */
export const actionsFor = (medium: FsMedium): AutoPlayAction[] =>
  ACTIONS[contentOf(medium)].filter((action) => {
    if (!medium.root) return true;
    if (action === 'slideshow' || action === 'view') return filesOf(medium.root, '', 'image').length > 0;
    return action !== 'playFiles' || filesOf(medium.root, '', 'audio').length > 0;
  });

export const runAction = (medium: FsMedium, action: AutoPlayAction): void => {
  const path = `${DRIVE_OF[medium.kind]}\\`;
  const { launchApp } = useAppsStore.getState();
  const files = (kind: 'image' | 'audio') => (medium.root ? filesOf(medium.root, path, kind) : []);
  if (action === 'open' || action === 'openBlank') {
    launchApp('explorer.exe', { location: { kind: 'folder', path } } satisfies ExplorerLaunchArgs);
  } else if (action === 'slideshow' || action === 'view') {
    launchApp('shimgvw.dll', { path: files('image')[0], slideshow: action === 'slideshow' } satisfies PictureViewerLaunchArgs);
  } else if (action === 'playDisc' || action === 'playFiles') {
    launchApp('wmplayer.exe', { paths: files('audio') } satisfies MediaPlayerLaunchArgs);
  }
};

/** Le disque se lance-t-il seul ? Celui de Windows, par son fichier AUTORUN.INF. */
const autorunProgram = (medium: FsMedium): string | null => {
  const file = medium.kind === 'usb' ? undefined : medium.root?.children.find(({ name }) => name.toLowerCase() === 'autorun.inf');
  const program = file?.type === 'file' && /^\s*open\s*=\s*(\S+)/im.exec(file.content)?.[1];
  return program ? `${DRIVE_OF[medium.kind]}\\${program}` : null;
};

/** Ce qui se passe quand un disque vient d'être inséré. */
export const autoPlay = (medium: FsMedium): void => {
  const program = autorunProgram(medium);
  if (program && useFsStore.getState().exists(program)) {
    openPath(program);
    return;
  }
  const chosen = useAutoPlayStore.getState().settings[contentOf(medium)];
  if (chosen) runAction(medium, chosen);
  else useAppsStore.getState().launchApp('autoplay.exe', { drive: DRIVE_OF[medium.kind] });
};

/** Double-clic sur un lecteur : un CD se lance ou se joue, les autres s'ouvrent. `false` s'il faut l'ouvrir. */
export const playDrive = (medium: FsMedium): boolean => {
  const program = autorunProgram(medium);
  if (program && useFsStore.getState().exists(program)) openPath(program);
  else if (medium.kind === 'audio') runAction(medium, 'playDisc');
  else return false;
  return true;
};
