import React, { useContext } from 'react';
import styles from './MenuItem.module.scss';
import { MenuCloseContext } from '@/components/molecules/PopupMenu/menuContext';
import { keepSubmenuOnScreen } from '@/components/molecules/PopupMenu/menuNavigation';

interface MenuItemProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onClick'> {
  label: string;
  icon?: string;
  iconElement?: React.ReactNode;
  info?: string;
  variant?: 'contextual' | 'startPrimary' | 'startSecondary';
  primary?: boolean;
  /** Entrée grisée : visible, mais sans effet. */
  disabled?: boolean;
  /** Marque d'une option active : coche, ou puce pour un choix parmi plusieurs. */
  mark?: 'check' | 'bullet' | false;
  onClick?: () => void;
  /** Un `FloatingMenu` : l'entrée ouvre ce sous-menu. */
  children?: React.ReactNode;
}

/**
 * Entrée de menu. Choisir une entrée referme le menu puis exécute `onClick` ;
 * une entrée grisée, ou qui ouvre un sous-menu, laisse le menu ouvert.
 */
export const MenuItem: React.FC<MenuItemProps> = ({
  label,
  icon,
  iconElement,
  info,
  variant = 'contextual',
  primary = false,
  disabled = false,
  mark = false,
  onClick,
  children,
  className = '',
  ...props
}) => {
  const closeMenu = useContext(MenuCloseContext);

  const rootClasses = [styles[variant], children ? styles.hasSubmenu : '', className].filter(Boolean).join(' ');
  const labelClasses = [styles.label, primary ? styles.primary : ''].filter(Boolean).join(' ');

  return (
    <div
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      aria-haspopup={children ? 'menu' : undefined}
      className={rootClasses}
      onMouseOver={(event) => {
        event.stopPropagation();
        // Survoler une entrée du sous-menu ne rend pas le focus à son parent.
        const target = event.target as HTMLElement;
        if (target.closest('[role="menuitem"]') === event.currentTarget) {
          event.currentTarget.focus({ preventScroll: true });
        }
      }}
      onMouseLeave={(event) => {
        if (!children && document.activeElement === event.currentTarget) {
          event.currentTarget.closest<HTMLElement>('[role="menu"]')?.focus({ preventScroll: true });
        }
      }}
      onFocus={(event) => {
        if (event.target === event.currentTarget) keepSubmenuOnScreen(event.currentTarget);
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (disabled || children) return;
        closeMenu();
        onClick?.();
      }}
      {...props}
    >
      <span className={styles.leftElement}>
        {icon && <img src={icon} alt="" />}
        {iconElement}
        {mark && <span className={styles.mark}>{mark === 'check' ? '✓' : '●'}</span>}
      </span>
      <span className={labelClasses}>{label}</span>
      <span className={styles.info}>{info}</span>
      <span className={styles.rightElement}></span>
      {children}
    </div>
  );
};
