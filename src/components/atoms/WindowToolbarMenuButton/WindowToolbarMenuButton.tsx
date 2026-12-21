import React from 'react';
import styles from './WindowToolbarMenuButton.module.scss';
import { MenuButton } from '@/components/molecules/PopupMenu/MenuButton';

interface WindowToolbarMenuButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  /** Le `FloatingMenu` ouvert par le bouton. */
  children: React.ReactNode;
}

/** Entrée d'une barre de menus (« Fichier », « Edition »...). */
export const WindowToolbarMenuButton: React.FC<WindowToolbarMenuButtonProps> = ({
  label,
  children,
  className = '',
  ...props
}) => (
  <MenuButton
    face={label}
    menu={children}
    className={`${styles.xpWindowToolbarMenuButton} ${className}`}
    openClassName={styles.open}
    {...props}
  />
);
