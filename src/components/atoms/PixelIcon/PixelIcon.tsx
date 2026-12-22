import React from 'react';

/** Les seize couleurs des icônes d'avant Windows XP : une lettre chacune. */
const PALETTE: Record<string, string> = {
  '#': '#000', o: '#fff', s: '#c0c0c0', g: '#808080', y: '#ff0', v: '#808000', n: '#000080', b: '#00f',
  c: '#0ff', t: '#008080', r: '#f00', m: '#800000', l: '#0f0', p: '#f0f',
};

interface PixelIconProps {
  /** Une chaîne par rangée de points ; un point pour un vide. */
  rows: string[];
  /** Couleurs propres à ce dessin. */
  colors?: Record<string, string>;
  className?: string;
}

/** Icône dessinée point par point, comme celles des vieilles barres d'outils. */
export const PixelIcon: React.FC<PixelIconProps> = ({ rows, colors, className }) => {
  const paths: Record<string, string> = {};
  rows.forEach((row, y) => {
    for (const { 0: run, index: x } of row.matchAll(/([^.])\1*/g)) paths[run[0]] = `${paths[run[0]] ?? ''}M${x} ${y}h${run.length}v1h-${run.length}z`;
  });
  const width = rows[0].length;
  return (
    <svg className={className} viewBox={`0 0 ${width} ${rows.length}`} width={width} height={rows.length} shapeRendering="crispEdges" aria-hidden="true">
      {Object.entries(paths).map(([key, path]) => (
        <path key={key} d={path} fill={colors?.[key] ?? PALETTE[key]} />
      ))}
    </svg>
  );
};
