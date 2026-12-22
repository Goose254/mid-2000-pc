import type { CSSProperties } from 'react';

/** Rectangle des ressources du CD : gauche, haut, droite, bas. */
export type Rect = readonly [left: number, top: number, right: number, bottom: number];

export const place = ([left, top, right, bottom]: Rect): CSSProperties => ({ position: 'absolute', left, top, width: right - left, height: bottom - top });

/** Morceaux d'un bouton dessiné : au repos, survolé, enfoncé, éteint. */
export type ButtonFaces = readonly [Rect, Rect, Rect, Rect];

/** Les états du bouton passent par des variables : la feuille de style choisit. */
export const faceStyle = (sheet: string, faces: ButtonFaces, at: readonly [number, number]): CSSProperties => {
  const [left, top, right, bottom] = faces[0];
  const names = ['--idle', '--hot', '--down', '--off'];
  return {
    ...place([at[0], at[1], at[0] + right - left, at[1] + bottom - top]),
    backgroundImage: `url(${sheet})`,
    ...Object.fromEntries(faces.map((face, index) => [names[index], `${-face[0]}px ${-face[1]}px`])),
  };
};
