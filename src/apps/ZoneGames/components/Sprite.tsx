import React from 'react';
import { place, Rect } from '../placement';

interface SpriteProps extends React.HTMLAttributes<HTMLSpanElement> {
  sheet: string;
  /** Morceau de la planche. */
  from: Rect;
  at: readonly [left: number, top: number];
}

/** Morceau d'une planche du CD, posé à sa place et à sa taille. */
export const Sprite: React.FC<SpriteProps> = ({ sheet, from: [left, top, right, bottom], at, style, ...props }) => (
  <span
    {...props}
    style={{ ...place([at[0], at[1], at[0] + right - left, at[1] + bottom - top]), background: `url(${sheet}) ${-left}px ${-top}px no-repeat`, ...style }}
  />
);
