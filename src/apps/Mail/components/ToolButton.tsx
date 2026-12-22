import React from 'react';
import styles from './mail.module.scss';

interface ToolButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  label: string;
}

/** Bouton d'Outlook Express : une grande icône, son nom dessous. */
export const ToolButton: React.FC<ToolButtonProps> = ({ icon, label, ...props }) => (
  <button type="button" className={styles.toolButton} {...props}>
    <img src={icon} alt="" />
    <span>{label}</span>
  </button>
);
