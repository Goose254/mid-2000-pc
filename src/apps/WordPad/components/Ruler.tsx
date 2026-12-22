import React from 'react';
import styles from './wordpad.module.scss';

const PIXELS_PER_CENTIMETER = 96 / 2.54;
const LENGTH = 40;

/** Règle graduée en centimètres. */
export const Ruler: React.FC = () => (
  <svg className={styles.ruler} aria-hidden="true" width={LENGTH * PIXELS_PER_CENTIMETER} height="20">
    {Array.from({ length: LENGTH * 4 }, (_, index) => {
      const x = Math.round((index / 4) * PIXELS_PER_CENTIMETER) + 0.5;
      if (index === 0) return null;
      if (index % 4 === 0) {
        return (
          <text key={index} x={x} y="14" textAnchor="middle">
            {index / 4}
          </text>
        );
      }
      const half = index % 2 === 0 ? 3 : 1.5;
      return <path key={index} d={`M${x} ${10 - half}V${10 + half}`} stroke="#000" />;
    })}
    <path d="M.5 1.5h8v4l-4 4-4-4zM.5 18.5v-4l4-4 4 4v4z" fill="#ece9d8" stroke="#000" transform="translate(-4 0)" />
  </svg>
);
