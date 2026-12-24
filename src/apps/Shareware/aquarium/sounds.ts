import { tone } from '../sound';

/** Une bulle : une note brève qui monte. */
export const blip = (level = 0.035): void => {
  const pitch = 260 + Math.random() * 620;
  tone(pitch, level, 0.05 + Math.random() * 0.06, 0, pitch * 1.9);
};

/** Deux coups de l'ongle sur le verre. */
export const knock = (): void => {
  for (const delay of [0, 0.15]) {
    tone(210, 0.4, 0.09, delay, 147, 'triangle');
    tone(1480, 0.09, 0.05, delay, 1036, 'triangle');
  }
};
