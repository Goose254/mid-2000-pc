import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './wordpad.module.scss';

const PIXELS_PER_INCH = 96;
const WIDTH = 1600;

/** Règle : en pouces divisés par huit, ou en centimètres divisés par quatre. */
export const Ruler: React.FC = () => {
  const { i18n } = useTranslation();
  const [unit, divisions] = i18n.language.startsWith('en') ? [PIXELS_PER_INCH, 8] : [PIXELS_PER_INCH / 2.54, 4];
  return (
    <div className={styles.ruler} aria-hidden="true">
      <svg width={WIDTH} height="22" shapeRendering="crispEdges">
        <path d={`M0 0h${WIDTH}v2H0z`} fill="#000" />
        <path d={`M0 2h${WIDTH}v14H0z`} fill="#fff" />
        <path d={`M0 0h${WIDTH}v1H0z`} fill="#aca899" />
        <path d={`M0 17h${WIDTH}v1H0z`} fill="#fff" />
        {Array.from({ length: Math.floor((WIDTH / unit) * divisions) }, (_, step) => {
          const index = step + 1;
          const x = Math.round((index / divisions) * unit);
          if (index % divisions === 0) {
            return (
              <text key={index} x={x} y="13" textAnchor="middle">
                {index / divisions}
              </text>
            );
          }
          const isHalf = index % (divisions / 2) === 0;
          return <path key={index} d={isHalf ? `M${x} 7h1v5h-1zM${x} 17h1v2h-1z` : `M${x} 8h1v2h-1z`} fill={isHalf ? '#333' : '#000'} />;
        })}
      </svg>
      <svg className={styles.indents} width="10" height="24" shapeRendering="crispEdges">
        <path d="M.500 .500h8v3l-4 5-4-5zM.500 16.500v-3l4-5 4 5v3zM.500 16.500h8v6h-8z" fill="#ece9d8" stroke="#000" />
      </svg>
    </div>
  );
};
