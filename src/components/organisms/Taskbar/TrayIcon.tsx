import React, { useState } from 'react';
import styles from './Taskbar.module.scss';

import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';

interface TrayIconProps {
  /** Nom que désignent les bulles (`Balloon.anchor`). */
  id: string;
  icon: string;
  title: string;
  onOpen: () => void;
  /** Simple clic ; le menu s'ouvre à l'endroit donné. */
  onClick?: (position: { x: number; y: number }) => void;
  /** Entrées du menu contextuel. */
  menu?: React.ReactNode;
}

/** Icône de la zone de notification : double-clic pour ouvrir, clic droit pour le menu. */
export const TrayIcon: React.FC<TrayIconProps> = ({ id, icon, title, onOpen, onClick, menu }) => {
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  return (
    <span
      className={styles.volume}
      data-tray={id}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        setPosition({ x: event.clientX, y: event.clientY });
      }}
    >
      <button type="button" title={title} onClick={onClick && ((event) => onClick({ x: event.clientX, y: event.clientY }))} onDoubleClick={onOpen} onKeyDown={(event) => event.key === 'Enter' && onOpen()}>
        <img src={icon} alt="" />
      </button>
      {position && menu && (
        <ContextMenu {...position} onClose={() => setPosition(null)}>
          {menu}
        </ContextMenu>
      )}
    </span>
  );
};
