import React, { useMemo } from 'react';

import HtmlIcon from '@/assets/program-icons/IEXPLORE.EXE_14_32529-8.png';
import { useFsStore } from '@/common/fs';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { Favorite, listFavorites } from '../favorites';

interface FavoriteItemsProps {
  onOpen: (url: string) => void;
}

const items = (favorites: Favorite[], onOpen: FavoriteItemsProps['onOpen']) =>
  favorites.map(({ path, name, url, children }) =>
    url ? (
      <MenuItem key={path} label={name} icon={HtmlIcon} onClick={() => onOpen(url)} />
    ) : (
      <MenuItem key={path} label={name}>
        <FloatingMenu>{items(children ?? [], onOpen)}</FloatingMenu>
      </MenuItem>
    )
  );

/** Fin du menu Favoris, d'Internet Explorer comme de l'Explorateur. */
export const FavoriteItems: React.FC<FavoriteItemsProps> = ({ onOpen }) => {
  const root = useFsStore((state) => state.root);
  const favorites = useMemo(() => {
    void root; // relit le dossier Favoris quand le disque change
    return listFavorites();
  }, [root]);
  return (
    <>
      {favorites.length > 0 && <MenuSeparator />}
      {items(favorites, onOpen)}
    </>
  );
};
