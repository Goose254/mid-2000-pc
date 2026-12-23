import React from 'react';
import { useTranslation } from 'react-i18next';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import type { NewEntryKind } from '@/common/fs/operations';
import { useUndoStore } from '@/common/fs/undoStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { NewFileMenu } from '@/components/organisms/FileMenu/NewFileMenu';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';

export type DesktopSortKey = 'name' | 'size' | 'type' | 'modified';

const SORT_KEYS: DesktopSortKey[] = ['name', 'size', 'type', 'modified'];

interface DesktopContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  canPaste: boolean;
  autoArrange: boolean;
  showIcons: boolean;
  onArrange: (key: DesktopSortKey) => void;
  onToggleAutoArrange: () => void;
  onToggleIcons: () => void;
  onRefresh: () => void;
  onPaste: () => void;
  onPasteShortcut: () => void;
  onUndo: () => void;
  onCreate: (kind: NewEntryKind) => void;
}

/** Menu du bureau, hors des icônes. */
export const DesktopContextMenu: React.FC<DesktopContextMenuProps> = ({
  x,
  y,
  onClose,
  canPaste,
  autoArrange,
  showIcons,
  onArrange,
  onToggleAutoArrange,
  onToggleIcons,
  onRefresh,
  onPaste,
  onPasteShortcut,
  onUndo,
  onCreate,
}) => {
  const { t } = useTranslation('common', { keyPrefix: 'desktop.contextMenu' });
  const { t: tExplorer } = useTranslation('Explorer');
  const undoKind = useUndoStore((state) => state.entries[state.entries.length - 1]?.kind);

  return (
    <ContextMenu x={x} y={y} onClose={onClose}>
      <MenuItem label={t('arrangeIconsBy')}>
        <FloatingMenu>
          {SORT_KEYS.map((key) => (
            <MenuItem key={key} label={t(key)} disabled={!showIcons} onClick={() => onArrange(key)} />
          ))}
          <MenuSeparator />
          <MenuItem label={t('showInGroups')} disabled />
          <MenuItem
            label={t('autoArrange')}
            mark={autoArrange && 'check'}
            disabled={!showIcons}
            onClick={onToggleAutoArrange}
          />
          {/* La grille est toujours active ici. */}
          <MenuItem label={t('alignToGrid')} mark="check" disabled />
          <MenuSeparator />
          <MenuItem label={t('showDesktopIcons')} mark={showIcons && 'check'} onClick={onToggleIcons} />
          <MenuItem label={t('lockWebItemsOnDesktop')} disabled />
          <MenuItem label={t('runDesktopCleanupWizard')} onClick={() => void useAppsStore.getState().launchApp('fldrclnr.dll')} />
        </FloatingMenu>
      </MenuItem>
      <MenuItem label={t('refresh')} onClick={onRefresh} />
      <MenuSeparator />
      <MenuItem label={t('paste')} disabled={!canPaste} onClick={onPaste} />
      <MenuItem label={t('pasteShortcut')} disabled={!canPaste} onClick={onPasteShortcut} />
      {undoKind && <MenuItem label={tExplorer(`menu.edit.undoKind.${undoKind}`)} info="Ctrl+Z" onClick={onUndo} />}
      <MenuSeparator />
      <NewFileMenu dir={SPECIAL_PATHS.desktop} onCreate={onCreate} />
      <MenuSeparator />
      <MenuItem
        label={t('properties')}
        onClick={() => void useAppsStore.getState().launchApp('desk.cpl', { tab: 'desktop' })}
      />
    </ContextMenu>
  );
};
