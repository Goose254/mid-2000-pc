import React from 'react';
import styles from './MenuBand.module.scss';

import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import WindowsBrand from '@/assets/explorer-toolbar-windows-icon.png';

interface MenuBandProps {
  /** Une page se charge : le drapeau s'agite. */
  isLoading?: boolean;
  /** Poignée des barres déverrouillées. */
  hasGrip?: boolean;
  children: React.ReactNode;
}

/** Menus de l'Explorateur, d'Internet Explorer et d'Outlook Express : une bande, et le drapeau au bout. */
export const MenuBand: React.FC<MenuBandProps> = ({ isLoading, hasGrip, children }) => (
  <WindowToolbar variant="gradient" className={styles.band}>
    {hasGrip && <span className="toolbar-grip" />}
    {children}
    <span className={`${styles.brand} ${isLoading ? styles.loading : ''}`}>
      <img src={WindowsBrand} alt="" />
    </span>
  </WindowToolbar>
);
