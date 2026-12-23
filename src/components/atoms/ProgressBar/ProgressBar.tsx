import React from 'react';
import styles from './ProgressBar.module.scss';

/** Barre de progression de Windows XP : des pavés verts. `value` va de 0 à 1. */
export const ProgressBar: React.FC<{ value: number; label?: string }> = ({ value, label }) => (
  <div className={styles.bar} role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)}>
    <span style={{ width: `${Math.min(1, value) * 100}%` }} />
  </div>
);
