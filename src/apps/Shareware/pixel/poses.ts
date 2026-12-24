/** Planche des poses, dessinée par `tools/shareware/pixel.py`, dans le même ordre. */
import sheet from './pixel.png';

const POSES = (
  'sit0 sit1 sit2 sit3 blink left right meow purr0 purr1 wash0 wash1 walk0 walk1 walk2 walk3 walk4 walk5 run0 run1 run2 run3 ' +
  'crouch0 crouch1 leap fall0 fall1 land hang0 hang1 sleep0 sleep1 sleep2 lie0 lie1 lie2 play0 play1 eat0 eat1 peek0 peek1 peek2 peek3'
).split(' ');

/** Côté d'une case, et hauteur du sol dans celle-ci. */
export const CELL = 84;
export const FEET = 66;
const COLUMNS = 8;

export const SHEET = sheet;
export const SHEET_SIZE = `${CELL * COLUMNS}px ${CELL * Math.ceil(POSES.length / COLUMNS)}px`;

/** Place d'une pose sur la planche. */
export const spotOf = (pose: string): { x: number; y: number } => {
  const index = Math.max(0, POSES.indexOf(pose));
  return { x: (index % COLUMNS) * CELL, y: Math.floor(index / COLUMNS) * CELL };
};
