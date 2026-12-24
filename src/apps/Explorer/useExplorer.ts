/**
 * Contexte de l'Explorateur : sa forme (`ExplorerContextValue` et les types
 * auxiliaires), l'objet contexte et le hook `useExplorer()` que consomment les
 * composants de vue.
 *
 * Le composant qui le fournit, `ExplorerProvider`, vit dans
 * `ExplorerContext.tsx` : un fichier de composant ne doit exporter que des
 * composants pour que le rechargement à chaud de React fonctionne.
 */
import { createContext, useContext } from 'react';

import type { NewEntryKind } from '@/common/fs/operations';
import type { DropTarget } from '@/common/stores/fileDragStore';
import type { FileClipboard } from '@/common/stores/fileClipboardStore';
import type { UndoKind } from '@/common/fs/undoStore';
import type { FolderOptions } from '@/common/stores/folderOptionsStore';
import type { ExplorerGroup, ExplorerItem } from './items';
import type { Location, VirtualDrive } from './model';
import type { TransferOp } from '@/common/stores/fileJobsStore';
import type { ExplorerAction, ExplorerState } from './state';

/** Onglet montré à l'ouverture des propriétés. */
export type PropertiesTab = 'sharing' | 'customize' | 'autoPlay' | 'recording';

export type DialogState =
  /** Propriétés d'un élément, ou de l'emplacement courant (`null`). */
  | { kind: 'properties'; item: ExplorerItem | null; tab?: PropertiesTab }
  | { kind: 'folderOptions' }
  | { kind: 'about' }
  /** Choix du dossier où copier ou déplacer la sélection. */
  | { kind: 'transfer'; op: 'copy' | 'move' };

export interface MessageState {
  title: string;
  icon: 'warning' | 'error' | 'info' | 'question';
  text: string;
  /** Présent, la boîte est une question Oui / Non. */
  onConfirm?: () => void;
}

export interface ContextMenuState {
  x: number;
  y: number;
  /** Élément ciblé, ou null pour un clic dans le vide. */
  target: ExplorerItem | null;
}

export interface ExplorerContextValue {
  windowId: string;
  state: ExplorerState;
  dispatch: (action: ExplorerAction) => void;
  options: FolderOptions;

  // Données affichées
  items: ExplorerItem[];
  /** Regroupement (Poste de travail, « Afficher par groupe ») ou null. */
  groups: ExplorerGroup[] | null;
  selectedItems: ExplorerItem[];
  currentFolderPath: string | null;

  // Navigation
  /** `null` au sommet (Poste de travail). */
  parent: Location | null;
  navigate: (location: Location) => void;
  navigatePath: (path: string) => void;
  open: (item: ExplorerItem) => void;
  openSelection: () => void;
  refresh: () => void;
  isRefreshing: boolean;

  // Sélection
  isSelected: (key: string) => boolean;
  clickSelect: (key: string, event: { ctrlKey: boolean; shiftKey: boolean; metaKey: boolean }) => void;
  select: (keys: string[]) => void;

  // Opérations
  create: (kind: NewEntryKind) => void;
  beginRename: (key: string) => void;
  commitRename: (key: string, newName: string) => void;
  cancelRename: () => void;
  /** Vers la Corbeille ; définitivement avec `permanently` ou depuis la Corbeille. */
  deleteSelection: (permanently?: boolean) => void;
  setClipboard: (op: FileClipboard['op']) => void;
  clipboard: FileClipboard | null;
  paste: () => void;
  pasteShortcut: () => void;
  /** Chemins sélectionnés que l'on peut copier : tout, sauf les lecteurs. */
  copyablePaths: string[];
  createShortcutHere: () => void;
  /** Montre l'erreur d'une copie, s'il y en a une. */
  showTransferError: (error: string | null) => void;
  /** Lecteur vide ou disque neuf : demande un disque, ou propose de formater. */
  prepareDrive: (drive: VirtualDrive) => void;
  /** Fichiers glissés (d'ici ou d'ailleurs) et lâchés sur une cible. */
  dropFiles: (paths: string[], target: DropTarget, op: TransferOp) => void;
  transferSelection: (directory: string, op: 'copy' | 'move') => void;
  /** Dernière opération que « Annuler » peut défaire. */
  undoKind: UndoKind | null;
  undo: () => void;

  // Corbeille
  trashCount: number;
  /** Restaure les éléments sélectionnés (`selection`) ou toute la Corbeille (`all`). */
  restoreFromTrash: (scope: 'selection' | 'all') => void;
  emptyTrash: () => void;

  // Dialogues / messages / menu contextuel
  dialog: DialogState | null;
  setDialog: (dialog: DialogState | null) => void;
  /** « Propriétés » d'un élément, ou de l'emplacement courant (`null`). */
  showProperties: (item: ExplorerItem | null) => void;
  message: MessageState | null;
  setMessage: (message: MessageState | null) => void;
  contextMenu: ContextMenuState | null;
  setContextMenu: (menu: ContextMenuState | null) => void;
}

/** Le contexte lui-même ; seul `ExplorerProvider` le fournit. */
export const ExplorerContext = createContext<ExplorerContextValue | null>(null);

/** Hook d'accès au contexte de l'Explorateur (lève si hors provider). */
export const useExplorer = (): ExplorerContextValue => {
  const ctx = useContext(ExplorerContext);
  if (!ctx) throw new Error('useExplorer doit être utilisé dans <ExplorerProvider>');
  return ctx;
};
