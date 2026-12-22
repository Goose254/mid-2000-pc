import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { getDesktopShortcuts } from '@/apps/registry';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { entryToItem, ExplorerItem } from '@/apps/Explorer/items';
import { useAppsStore } from '@/common/stores/appsStore';
import { useFsStore } from '@/common/fs';
import { useComponentsStore } from '@/common/stores/componentsStore';
import { OptionalDesktopIcon, useDisplayStore } from '@/common/stores/displayStore';
import { useFolderOptionsStore } from '@/common/stores/folderOptionsStore';
import RecycleBinFullIcon from '@/assets/windows-icons/recycle-bin-full-32.png';
import TeamsIcon from '@/assets/program-icons/teams.exe.svg';

export const DESKTOP_PATH = SPECIAL_PATHS.desktop;
export const RECYCLE_BIN_ID = 'recycle-bin';

/** Icônes que « Éléments du Bureau » peut retirer. */
const OPTIONAL_ICONS: OptionalDesktopIcon[] = ['my-documents', 'my-computer', 'network-places', 'internet-explorer'];
const TEAMS_URL = 'https://teams-suggest.douay.me';

export interface DesktopItem {
  /** Clé stable de l'icône et de sa position. */
  id: string;
  label: string;
  /** Nom du fichier, extension comprise. */
  name: string;
  icon: string;
  shortcut?: boolean;
  hidden?: boolean;
  /** Ouvre un raccourci ; les fichiers passent par `openPath`. */
  launch?: () => void;
  /** Fichier ou dossier du Bureau ; `null` pour un raccourci. */
  path: string | null;
  /** Dossier qui reçoit les fichiers lâchés sur l'icône. */
  dropPath?: string;
  /** Fichier décrit par « Propriétés ». */
  file?: ExplorerItem;
  size: number;
  typeLabel: string;
  modifiedAt: number;
}

export const fileIconId = (path: string): string => `file:${path}`;

/** Icônes du bureau : raccourcis du registre, puis contenu du dossier Bureau. */
export const useDesktopItems = (): DesktopItem[] => {
  const { t } = useTranslation();
  const root = useFsStore((state) => state.root);
  const options = useFolderOptionsStore((state) => state.options);
  const removed = useComponentsStore((state) => state.removed);
  const desktopIcons = useDisplayStore((state) => state.settings.desktopIcons);
  const isTrashFull = useFsStore((state) => state.trash.length > 0);

  useEffect(() => {
    // Un disque enregistré par une ancienne version peut ne plus avoir ce dossier.
    const fs = useFsStore.getState();
    if (!fs.exists(DESKTOP_PATH)) fs.mkdir(DESKTOP_PATH, { recursive: true });
  }, []);

  return useMemo(() => {
    void root; // relit le dossier à chaque changement du disque
    const base = { name: '', path: null, size: 0, typeLabel: '', modifiedAt: 0 };
    const hiddenIcons: string[] = OPTIONAL_ICONS.filter((id) => !desktopIcons.includes(id));
    const fs = useFsStore.getState();
    const files = fs.exists(DESKTOP_PATH) ? fs.readDir(DESKTOP_PATH) : [];

    return [
      ...getDesktopShortcuts().filter(({ appId, id }) => !removed.includes(appId) && !hiddenIcons.includes(id)).map((shortcut) => ({
        ...base,
        id: shortcut.id,
        label: t(shortcut.labelKey),
        dropPath: shortcut.id === 'my-documents' ? SPECIAL_PATHS.myDocuments : undefined,
        icon: shortcut.id === RECYCLE_BIN_ID && isTrashFull ? RecycleBinFullIcon : shortcut.icon,
        launch: () => void useAppsStore.getState().launchApp(shortcut.appId, shortcut.args),
      })),
      {
        ...base,
        id: 'microsoft-teams',
        label: 'Microsoft Teams',
        icon: TeamsIcon,
        shortcut: true,
        launch: () => void window.open(TEAMS_URL, '_blank', 'noopener,noreferrer'),
      },
      ...files.filter((entry) => options.showHidden || !entry.hidden).map(entryToItem).map((file) => ({
        id: fileIconId(file.key),
        label: file.label,
        name: file.name,
        shortcut: file.shortcut,
        hidden: file.hidden,
        dropPath: file.kind === 'folder' ? file.key : undefined,
        file,
        icon: file.icon,
        path: file.path,
        size: file.size,
        typeLabel: file.typeLabel,
        modifiedAt: file.modifiedAt,
      })),
    ];
  }, [root, options, removed, desktopIcons, isTrashFull, t]);
};
