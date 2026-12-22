import React from 'react';
import styles from './Spinner.module.scss';

interface SpinnerProps {
  /** Ce que règlent les flèches, pour les lecteurs d'écran. */
  label: string;
  onStep: (direction: 1 | -1) => void;
}

/** Les deux flèches posées à côté d'un champ : l'année et l'heure de « Date et heure ». */
export const Spinner: React.FC<SpinnerProps> = ({ label, onStep }) => (
  <span className={styles.spinner}>
    <button type="button" tabIndex={-1} aria-label={`${label} +`} onClick={() => onStep(1)} />
    <button type="button" tabIndex={-1} aria-label={`${label} −`} onClick={() => onStep(-1)} />
  </span>
);
