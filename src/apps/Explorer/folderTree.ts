/** Arborescence des dossiers : volet « Dossiers » et choix d'un dossier. */
import i18n from 'i18next';
import { useFsStore } from '@/common/fs';
import { visibleHosts } from '@/common/network/hosts';
import { sharesOf } from './systemFolders';
import {
  COMPUTER,
  CONTROL_PANEL,
  ControlPanelIcon,
  DesktopFolderIcon,
  driveLabel,
  drives,
  folderDisplayName,
  hostLabel,
  folderIcon,
  folderLocation,
  Location,
  locationTitle,
  MyComputerIcon,
  NETWORK_PLACES,
  NetworkPlacesIcon,
  RecycleIcon,
  sameLocation,
  SPECIAL_PATHS,
  TRASH,
  WORKGROUP,
} from './model';
import WorkgroupIcon from '@/assets/icons/workgroup.svg';

export interface TreeNode {
  /** Unique dans l'arbre, même quand deux nœuds mènent au même dossier. */
  id: string;
  label: string;
  icon: string;
  /** `null` : lecteur vide. */
  location: Location | null;
  children: () => TreeNode[];
}

export interface TreeRow {
  node: TreeNode;
  depth: number;
  hasChildren: boolean;
  isOpen: boolean;
}

const leaf = (): TreeNode[] => [];

const subfolders = (parentId: string, path: string, showHidden: boolean): TreeNode[] => {
  const fs = useFsStore.getState();
  if (!fs.exists(path)) return [];
  return fs
    .readDir(path)
    .filter((entry) => entry.type === 'folder' && (showHidden || !entry.hidden))
    .map((entry) => folderNode(parentId, entry.path, showHidden));
};

const folderNode = (parentId: string, path: string, showHidden: boolean): TreeNode => {
  const id = `${parentId}/${path}`;
  return {
    id,
    label: folderDisplayName(path),
    icon: folderIcon(path),
    location: folderLocation(path),
    children: () => subfolders(id, path, showHidden),
  };
};

/** Ordinateurs du groupe de travail, et ce que chacun partage. */
const workgroupNode = (showHidden: boolean): TreeNode => ({
  id: 'workgroup',
  label: locationTitle(WORKGROUP),
  icon: WorkgroupIcon,
  location: WORKGROUP,
  children: () =>
    visibleHosts().map((host) => {
      const id = `host:${host.name}`;
      return {
        id,
        label: hostLabel(host.name),
        icon: MyComputerIcon,
        location: { kind: 'host', name: host.name },
        children: () => sharesOf(host).map((share) => ({ ...folderNode(id, `\\\\${host.name}\\${share}`, showHidden), label: share })),
      };
    }),
});

/** Racine de l'arbre : le Bureau et ce qu'il contient. */
export const desktopNode = (showHidden: boolean): TreeNode => ({
  id: 'desktop',
  label: i18n.t('common:places.desktop'),
  icon: DesktopFolderIcon,
  location: folderLocation(SPECIAL_PATHS.desktop),
  children: () => [
    folderNode('desktop', SPECIAL_PATHS.myDocuments, showHidden),
    {
      id: 'computer',
      label: locationTitle(COMPUTER),
      icon: MyComputerIcon,
      location: COMPUTER,
      children: () => [
        ...drives().map((drive) => {
          const id = `drive:${drive.id}`;
          const { location } = drive;
          return {
            id,
            label: driveLabel(drive),
            icon: drive.icon,
            location,
            children: location?.kind === 'folder' ? () => subfolders(id, location.path, showHidden) : leaf,
          };
        }),
        { id: 'control', label: locationTitle(CONTROL_PANEL), icon: ControlPanelIcon, location: CONTROL_PANEL, children: leaf },
        folderNode('computer', SPECIAL_PATHS.sharedDocuments, showHidden),
      ],
    },
    { id: 'networkPlaces', label: locationTitle(NETWORK_PLACES), icon: NetworkPlacesIcon, location: NETWORK_PLACES, children: () => [workgroupNode(showHidden)] },
    { id: 'trash', label: locationTitle(TRASH), icon: RecycleIcon, location: TRASH, children: leaf },
    ...subfolders('desktop', SPECIAL_PATHS.desktop, showHidden),
  ],
});

/** Lignes visibles de l'arbre, de haut en bas. */
export const visibleRows = (root: TreeNode, expanded: ReadonlySet<string>, depth = 0): TreeRow[] => {
  const children = root.children();
  const isOpen = expanded.has(root.id) && children.length > 0;
  return [
    { node: root, depth, hasChildren: children.length > 0, isOpen },
    ...(isOpen ? children.flatMap((child) => visibleRows(child, expanded, depth + 1)) : []),
  ];
};

const contains = (location: Location | null, target: Location): boolean =>
  location?.kind === 'folder' &&
  target.kind === 'folder' &&
  target.path.toLowerCase().startsWith(`${location.path.toLowerCase().replace(/\\$/, '')}\\`);

/**
 * Chemin de nœuds (du sommet au nœud) qui mène à un emplacement, ou `[]` s'il
 * n'est pas dans l'arbre.
 */
export const findInTree = (root: TreeNode, target: Location): TreeNode[] => {
  if (root.location && sameLocation(root.location, target)) return [root];
  const isVirtual = ['desktop', 'computer', 'networkPlaces', 'workgroup'].includes(root.id) || root.id.startsWith('host:');
  if (!isVirtual && !contains(root.location, target)) return [];
  for (const child of root.children()) {
    const path = findInTree(child, target);
    if (path.length > 0) return [root, ...path];
  }
  return [];
};
