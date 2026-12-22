import React, { useEffect, useState } from 'react';
import styles from './IconLabel.module.scss';

import { useEffectsStore } from '@/common/stores/effectsStore';
import { breakLabel } from './breakLabel';

interface IconLabelProps {
  children: string;
  /** Largeur disponible (px), un nombre pair. */
  width: number;
  /** Nom entier, sans se limiter à deux lignes. */
  isExpanded?: boolean;
  className?: string;
}

const canvas = document.createElement('canvas').getContext('2d');

const measureWith = (family: string) => (text: string) => {
  if (!canvas) return text.length * 6;
  canvas.font = `11px ${family}`;
  return Math.ceil(canvas.measureText(text).width);
};

/**
 * Nom sous une icône, centré sur des pixels entiers : une police au point près
 * devient floue dès qu'une ligne commence au milieu d'un pixel, ce que fait
 * `text-align: center` une fois sur deux.
 */
export const IconLabel: React.FC<IconLabelProps> = ({ children, width, isExpanded = false, className = '' }) => {
  const [family, setFamily] = useState('Tahoma');
  const isClearType = useEffectsStore((state) => state.settings.clearType);

  // La police arrive après la page.
  useEffect(() => {
    let isMounted = true;
    void document.fonts.load('11px "XP Tahoma 11"').then(() => {
      if (isMounted) setFamily(getComputedStyle(document.documentElement).getPropertyValue(isClearType ? '--font-smooth' : '--font-ui'));
    });
    return () => {
      isMounted = false;
    };
  }, [isClearType]);

  const lines = breakLabel(children, width - 4, isExpanded ? Infinity : 2, measureWith(family));
  const widest = Math.max(...lines.map((line) => line.width));
  const box = widest + (widest % 2) + 4;

  return (
    <span data-item-name="" className={`${styles.label} ${className}`} style={{ width: box }}>
      {lines.map((line, index) => (
        <span key={index} style={{ paddingLeft: Math.floor((box - line.width) / 2) }}>
          {line.text}
        </span>
      ))}
    </span>
  );
};
