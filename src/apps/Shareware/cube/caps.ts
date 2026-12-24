/** Le dessus et le dessous du cube : c'est un carton, avec quelqu'un dedans si Pixel est là. */
import styles from './cube.module.scss';

import { sharewareOf } from '../catalog';
import { sharewareText } from '../texts';
import bottom from './carton-dessous.svg';
import closed from './carton-ferme.svg';
import opened from './carton-ouvert.svg';

const cap = (picture: string, html: [string, string][]): HTMLElement => {
  const element = document.createElement('div');
  if (picture === opened) element.className = styles.open;
  element.style.backgroundImage = `url("${picture}")`;
  for (const [className, text] of html) {
    const line = document.createElement('span');
    line.className = styles[className];
    line.textContent = text;
    element.append(line);
  }
  return element;
};

export const drawCaps = (isOpen: boolean): { top: HTMLElement; bottom: HTMLElement } => ({
  top: cap(isOpen ? opened : closed, [
    ['marker', sharewareText('cube.lid')],
    ['arrow', sharewareText('cube.up')],
  ]),
  bottom: cap(bottom, [['label', sharewareText('cube.label', { version: sharewareOf('cube').version })]]),
});
