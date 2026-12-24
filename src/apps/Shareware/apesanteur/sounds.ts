import { burst, tone } from '../sound';
import type { Bump } from './physics';

/** Écart entre deux bruits de choc, en secondes : une pile qui s'écroule ne sature pas. */
const APART = 0.045;
let quietUntil = 0;

/** Le plus fort des chocs d'une image : sourd pour une fenêtre, sec pour une icône, mouillé pour le café. */
export const thud = (bumps: Bump[], now: number): void => {
  if (now < quietUntil || bumps.length === 0) return;
  const { speed, size, isDrop } = bumps.reduce((loudest, bump) => (bump.speed > loudest.speed ? bump : loudest));
  if (speed < 70) return;
  quietUntil = now + APART;
  const level = Math.min(1, speed / 1400) ** 0.8;
  if (isDrop) {
    const pitch = 900 - Math.min(500, Math.sqrt(size) * 9);
    tone(pitch, 0.1 * level + 0.02, 0.07, 0, pitch * 1.7);
    return;
  }
  const isWindow = size > 20_000;
  const pitch = isWindow ? 70 + 9000 / Math.sqrt(size) : 320 + Math.random() * 160;
  tone(pitch, (isWindow ? 0.5 : 0.16) * level, isWindow ? 0.2 : 0.08, 0, pitch * 0.55, isWindow ? 'sine' : 'triangle');
  burst('bandpass', isWindow ? 420 : 1900, 0.22 * level, 0.05);
};

/** Tout se décroche. */
export const liftOff = (): void => {
  tone(62, 0.35, 0.9, 0, 190);
  burst('bandpass', 300, 0.14, 1.1, 0, 2600);
};

export const landing = (): void => {
  tone(190, 0.25, 0.5, 0, 58);
  burst('lowpass', 700, 0.25, 0.3, 0.42, 120);
};

export const slurp = (): void => {
  burst('bandpass', 700, 0.32, 0.26, 0, 2900);
  tone(240, 0.05, 0.22, 0.02, 720);
};

export const pour = (): void => {
  for (let index = 0; index < 7; index += 1) tone(420 + Math.random() * 260, 0.05, 0.07, index * 0.055, 900 + Math.random() * 300);
};
