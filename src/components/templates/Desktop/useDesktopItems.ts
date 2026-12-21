import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { getDesktopShortcuts } from '@/apps/registry';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { entryToItem } from '@/apps/Explorer/items';
import { useAppsStore } from '@/common/stores/appsStore';
import { useFsStore } from '@/common/fs';
import RecycleBinFullIcon from '@/assets/windows-icons/recycle-bin-full-32.png';
import TeamsIcon from '@/assets/program-icons/teams.exe.svg';

export const DESKTOP_PATH = SPECIAL_PATHS.desktop;
export const RECYCLE_BIN_ID = 'recycle-bin';

const TEAMS_URL = 'https://teams-suggest.douay.me';

export interface DesktopItem {
  /** Clé stable de l'icône et de sa position. */
  id: string;
  label: string;
  icon: string;
  shortcut?: boolean;
  /** Ouvre un raccourci ; les fichiers passent par `openPath`. */
  launch?: () => void;
  /** Fichier ou dossier du Bureau ; `null` pour un raccourci. */
  path: string | null;
  size: number;
  typeLabel: string;
  modifiedAt: number;
}

export const fileIconId = (path: string): string => `file:${path}`;

/** Icônes du bureau : raccourcis du registre, puis contenu du dossier Bureau. */
export const useDesktopItems = (): DesktopItem[] => {
  const { t } = useTranslation();
  const root = useFsStore((state) => state.root);
  const isTrashFull = useFsStore((state) => state.trash.length > 0);

  useEffect(() => {
    // Un disque enregistré par une ancienne version peut ne plus avoir ce dossier.
    const fs = useFsStore.getState();
    if (!fs.exists(DESKTOP_PATH)) fs.mkdir(DESKTOP_PATH, { recursive: true });
  }, []);

  return useMemo(() => {
    void root; // relit le dossier à chaque changement du disque
    const base = { path: null, size: 0, typeLabel: '', modifiedAt: 0 };
    const fs = useFsStore.getState();
    const files = fs.exists(DESKTOP_PATH) ? fs.readDir(DESKTOP_PATH).map(entryToItem) : [];

    return [
      ...getDesktopShortcuts().map((shortcut) => ({
        ...base,
        id: shortcut.id,
        label: t(shortcut.labelKey),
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
      ...files.map((file) => ({
        id: fileIconId(file.key),
        label: file.name,
        icon: file.icon,
        path: file.path,
        size: file.size,
        typeLabel: file.typeLabel,
        modifiedAt: file.modifiedAt,
      })),
    ];
  }, [root, isTrashFull, t]);
};
