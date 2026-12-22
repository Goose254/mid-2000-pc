import React from 'react';
import styles from './mail.module.scss';

interface ToolButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  label: string;
  /** Petite flèche des boutons à plusieurs commandes. */
  hasArrow?: boolean;
}

/** Bouton d'Outlook Express : une grande icône, son nom dessous. */
export const ToolButton: React.FC<ToolButtonProps> = ({ icon, label, hasArrow, ...props }) => (
  <button type="button" className={`${styles.toolButton} ${hasArrow ? styles.withArrow : ''}`} {...props}>
    <img src={icon} alt="" />
    <span className="pixel-center">{label}</span>
  </button>
);
