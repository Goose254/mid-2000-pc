import React from 'react';
import styles from './minitel.module.scss';

const [LEFT, RIGHT, EDGE] = [44, 362, 42];
const COUNT = 13;
const RADIUS = (RIGHT - LEFT) / COUNT / 2;

const disc = (x: number, y: number, r: number): string => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** Des petits ronds en éventail, autour d'un centre. */
const fan = (x: number, distance: number, size: number, angles: number[]): string => angles.map((angle) => disc(x + distance * Math.cos((angle * Math.PI) / 180), EDGE + distance * Math.sin((angle * Math.PI) / 180), size)).join('');

/** Les festons, percés comme au crochet, et leur bord en picots. */
const scallops = Array.from({ length: COUNT }, (_, index) => LEFT + RADIUS * (2 * index + 1));
const LACE = scallops.map((x) => `M${(x - RADIUS).toFixed(1)} ${EDGE}a${RADIUS} ${RADIUS} 0 0 0 ${2 * RADIUS} 0Z${fan(x, 7.6, 1.5, [22, 56, 90, 124, 158])}${disc(x, EDGE + 2.6, 1.7)}`).join('');
const PICOTS = scallops.map((x) => fan(x, RADIUS + 0.6, 1.2, [15, 40, 65, 90, 115, 140, 165])).join('');
/** Le bandeau qui tombe : deux rangs de jours carrés. */
const BAND = `M${LEFT} 33H${RIGHT}V${EDGE}H${LEFT}Z${Array.from({ length: 53 }, (_, index) => `M${LEFT + 2 + index * 6} 35.5h3.6v3.6h-3.6Z`).join('')}`;
/** Le dessus, vu de biais. */
const TOP = `M62 17H344L${RIGHT} 33H${LEFT}Z${[20.5, 25, 29.5].map((y, row) => Array.from({ length: 22 }, (_, index) => {
  const spread = 12.4 + row * 0.55;
  return `M${(203 + (index - 10.5) * spread - 3.4).toFixed(1)} ${y}a3.4 1.2 0 1 0 6.8 0a3.4 1.2 0 1 0 -6.8 0Z`;
}).join('')).join('')}`;

/** Le napperon de Mamie Josette. Il est là pour la poussière. */
export const Doily: React.FC = () => (
  <g className={styles.doily}>
    <path d={TOP} fillRule="evenodd" className={styles.doilyTop} />
    <path d={BAND} fillRule="evenodd" />
    <path d={LACE} fillRule="evenodd" />
    <path d={PICOTS} />
    <path d={`M${LEFT} 33.4H${RIGHT}`} className={styles.fold} />
  </g>
);
