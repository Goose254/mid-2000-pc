import React, { useMemo, useState } from 'react';
import styles from './WindowToolbar.module.scss';
import { MenuBarContext } from '@/components/molecules/PopupMenu/menuBarContext';

interface WindowToolbarProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'gradient' | 'plain';
  lastToolbar?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const WindowToolbar: React.FC<WindowToolbarProps> = ({
  variant = 'plain',
  lastToolbar = false,
  children,
  className,
  ...props
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuBar = useMemo(() => ({ openMenuId, setOpenMenuId }), [openMenuId]);

  const rootClasses = [
    styles.xpWindowToolbar,
    styles[variant],
    lastToolbar ? styles.lastToolbar : '',
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClasses} {...props}>
      <div className={styles.innerContainer}>
        <MenuBarContext.Provider value={menuBar}>{children}</MenuBarContext.Provider>
      </div>
    </div>
  );
};
