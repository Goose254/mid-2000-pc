import React from 'react';

interface StripIconProps {
  /** Bande d'icônes de Windows, côte à côte. */
  strip: string;
  /** Place de l'icône dans la bande. */
  index: number;
  width?: number;
  height?: number;
  /** Prend la deuxième rangée, où les icônes sont éteintes. */
  disabled?: boolean;
}

/** Icône d'une barre d'outils, prise dans la bande d'images de son programme. */
export const StripIcon: React.FC<StripIconProps> = ({ strip, index, width = 16, height = 16, disabled }) => (
  <span
    aria-hidden="true"
    style={{
      display: 'block',
      flexShrink: 0,
      width,
      height,
      background: `url("${strip}") ${-index * width}px ${disabled ? -height : 0}px no-repeat`,
    }}
  />
);
