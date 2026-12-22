import React from 'react';

import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { MenuBand } from '@/components/molecules/MenuBand/MenuBand';

export interface MenuEntry {
  label: string;
  /** Raccourci clavier affiché à droite. */
  info?: string;
  disabled?: boolean;
  mark?: 'check' | 'bullet' | false;
  onClick?: () => void;
  /** Sous-menu. */
  items?: (MenuEntry | null)[];
}

export interface MenuDefinition {
  label: string;
  /** `null` trace un séparateur. */
  items?: (MenuEntry | null)[];
  /** Commande posée dans la barre même, sans menu. */
  onClick?: () => void;
  disabled?: boolean;
}

const Entries: React.FC<{ items: (MenuEntry | null)[] }> = ({ items }) => (
  <FloatingMenu>
    {items.map((entry, index) =>
      entry === null ? (
        <MenuSeparator key={index} />
      ) : (
        <MenuItem key={index} label={entry.label} info={entry.info} mark={entry.mark} disabled={entry.disabled} onClick={entry.onClick}>
          {entry.items && <Entries items={entry.items} />}
        </MenuItem>
      )
    )}
  </FloatingMenu>
);

/** Barre de menus décrite par des données : un tableau par menu, `null` pour un séparateur. */
export const MenuBar: React.FC<{ menus: MenuDefinition[]; lastToolbar?: boolean; isBand?: boolean }> = ({ menus, lastToolbar = true, isBand }) => {
  const buttons = menus.map(({ label, items, onClick, disabled }) => (
    <WindowToolbarMenuButton key={label} label={label} onCommand={onClick} disabled={disabled}>
      {items && <Entries items={items} />}
    </WindowToolbarMenuButton>
  ));
  if (isBand) return <MenuBand hasGrip>{buttons}</MenuBand>;
  return (
    <WindowToolbar variant="plain" lastToolbar={lastToolbar}>
      {buttons}
    </WindowToolbar>
  );
};
