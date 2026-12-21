import React from 'react';
import styles from './WindowToolbarButton.module.scss';
import { MenuButton } from '@/components/molecules/PopupMenu/MenuButton';

interface WindowToolbarButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Absente, le bouton n'est qu'une flèche de menu. */
  icon?: string;
  label?: string;
  /** Un `FloatingMenu` : le bouton l'ouvre au lieu d'agir. */
  children?: React.ReactNode;
}

/** Bouton d'une barre d'outils : icône, libellé facultatif, menu facultatif. */
export const WindowToolbarButton: React.FC<WindowToolbarButtonProps> = ({
  icon,
  label,
  children,
  className = '',
  ...props
}) => {
  const face = (
    <>
      {icon && (
        <span className={styles.xpWindowToolbarButtonIcon}>
          <img src={icon} alt="" />
        </span>
      )}
      {label && <span className={styles.xpWindowToolbarButtonLabel}>{label}</span>}
      {children && <span className={styles.xpWindowToolbarButtonDropdownAddon}>▼</span>}
    </>
  );
  const classes = `${styles.xpWindowToolbarButton} ${className}`;

  if (children) {
    return <MenuButton face={face} menu={children} className={classes} openClassName={styles.open} {...props} />;
  }
  return (
    <button type="button" className={classes} {...props}>
      {face}
    </button>
  );
};
