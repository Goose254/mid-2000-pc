import React from 'react';
import styles from './PaneHeader.module.scss';

interface PaneHeaderProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
}

/** En-tête d'un volet de l'Explorateur ou d'Internet Explorer : son nom et une croix. */
export const PaneHeader: React.FC<PaneHeaderProps> = ({ title, closeLabel, onClose }) => (
  <header className={styles.header}>
    <span>{title}</span>
    <button type="button" aria-label={closeLabel} title={closeLabel} onClick={onClose}>
      <svg viewBox="0 0 8 7" width="8" height="7" shapeRendering="crispEdges" aria-hidden="true">
        <path d="M0 0h2v1h1v1h2v-1h1v-1h2v1h-1v1h-1v1h-1v1h1v1h1v1h1v1h-2v-1h-1v-1h-2v1h-1v1h-2v-1h1v-1h1v-1h1v-1h-1v-1h-1v-1h-1z" />
      </svg>
    </button>
  </header>
);
