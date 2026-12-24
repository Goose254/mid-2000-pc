/**
 * Le cube vu de l'extérieur : une photo de chaque bureau sur ses faces, posée
 * devant le vrai. À face, les deux se superposent au pixel près.
 */
import styles from './cube.module.scss';

import { spotOf, SHEET, SHEET_SIZE } from '../pixel/poses';
import { copyDesktop, DesktopCopy, NOT_COPIED } from '../desktopCopy';
import type { Motion } from './motion';

/** Une fenêtre qu'on emmène reste devant le cube qui tourne. */
export const CARRIED = 'data-carried';

/** Distance entre deux fenêtres empilées, vues de côté. */
const LIFT = 46;
const MOST_LIFT = 240;
const RADIAN = Math.PI / 180;

interface Face extends DesktopCopy {
  element: HTMLElement;
}

/** Ce qui se voit d'une fenêtre à cheval sur le bord de l'écran s'arrête au bord de la face. */
const cropToScreen = (element: HTMLElement, width: number, height: number): void => {
  const [left, top, right, bottom] = [element.style.left, element.style.top, element.style.width, element.style.height].map(parseFloat);
  const cuts = [-top, left + right - width, top + bottom - height, -left].map((cut) => Math.max(0, cut));
  if (cuts.some((cut) => cut > 0)) element.style.clipPath = `inset(${cuts.map((cut) => `${cut}px`).join(' ')})`;
};

const make = (className: string, parent: HTMLElement): HTMLElement => {
  const element = document.createElement('div');
  element.className = className;
  parent.append(element);
  return element;
};

export class CubeView {
  readonly element = document.createElement('div');
  private readonly box: HTMLElement;
  private readonly faces = new Map<number, Face>();
  private readonly floors = new Map<number, HTMLElement>();
  private readonly cat: HTMLElement | null;
  private readonly width = window.innerWidth;
  private readonly height = window.innerHeight;

  /** `caps` : le dessus et le dessous ; `hint` : ce que l'on peut faire devant le cube entier. */
  constructor(private readonly desktop: HTMLElement, caps: { top: HTMLElement; bottom: HTMLElement }, hint: string, hasCat: boolean) {
    const { element, width, height } = this;
    element.className = styles.scene;
    element.setAttribute(NOT_COPIED, '');
    element.setAttribute('aria-hidden', 'true');
    // Un grand angle, comme une webcam de l'époque.
    element.style.perspective = `${Math.round(Math.max(width, height) * 1.17)}px`;
    this.box = make(styles.box, element);
    for (const [cap, way] of [[caps.top, 90], [caps.bottom, -90]] as const) {
      cap.classList.add(styles.cap);
      Object.assign(cap.style, { width: `${width}px`, height: `${width}px`, top: `${(height - width) / 2}px`, transform: `rotateX(${way}deg) translateZ(${height / 2}px)` });
      this.box.append(cap);
    }
    this.cat = hasCat ? this.drawCat() : null;
    make(styles.hint, element).textContent = hint;
    desktop.append(element);
  }

  has(desk: number): boolean {
    return this.faces.has(desk);
  }

  /** Photographie le Bureau tel qu'il est, et le colle sur une face. */
  photograph(desk: number): void {
    const { width, height } = this;
    this.faces.get(desk)?.element.remove();
    this.floors.get(desk)?.remove();
    const photo = copyDesktop(this.desktop, (child) => !child.hasAttribute(CARRIED));
    const { copy, windows } = photo;
    const place = `rotateY(${desk * 90}deg) translateZ(${width / 2}px)`;
    copy.classList.add(styles.face);
    Object.assign(copy.style, { width: `${width}px`, height: `${height}px`, transform: place });
    const shade = document.createElement('div');
    shade.className = styles.shade;
    copy.prepend(shade);
    // Empilées, les fenêtres décollent de la face : on les voit de côté.
    const lift = Math.min(LIFT, MOST_LIFT / Math.max(1, windows.length));
    windows.forEach(({ element }, index) => {
      cropToScreen(element, width, height);
      element.style.transform = `translateZ(calc(var(--relief) * ${((index + 1) * lift).toFixed(1)}px + ${(index + 1) * 0.05}px)) ${element.style.transform}`;
    });
    this.box.append(copy);
    photo.settle();
    this.faces.set(desk, { ...photo, element: copy });

    // Son reflet, sur ce qui sert de sol.
    const floor = make(`${copy.className} ${styles.floor}`, this.box);
    floor.style.cssText = `background-color:${copy.style.backgroundColor};background-image:${copy.style.backgroundImage};width:${width}px;height:${height}px;transform:${place} translateY(${height + 10}px) scaleY(-1)`;
    this.floors.set(desk, floor);
  }

  draw(motion: Motion): void {
    const { width, height } = this;
    const { yaw, pitch, distance, stepBack } = motion;
    // Vu de haut ou de bas, la boîte prend plus de place que de face.
    const extra = Math.abs(Math.sin(pitch * RADIAN)) * 0.55 * distance;
    this.box.style.transform = `translate3d(0, ${(-height * 0.045 * distance).toFixed(1)}px, ${(-width / 2 - width * (stepBack + extra)).toFixed(1)}px) rotateX(${pitch.toFixed(3)}deg) rotateY(${yaw.toFixed(3)}deg)`;
    this.element.style.setProperty('--relief', Math.min(1, stepBack * 1.6).toFixed(3));
    this.element.style.setProperty('--floor', (0.34 * Math.min(1, distance * 1.4) * Math.max(0, 1 - Math.max(0, pitch) / 14 - Math.max(0, -pitch - 30) / 40)).toFixed(3));
    for (const [desk, { element }] of this.faces) {
      const away = 1 - Math.max(0, Math.cos((yaw + desk * 90) * RADIAN));
      element.style.setProperty('--shade', (away * 0.5).toFixed(3));
    }
    // Elle se tourne vers nous, et lève le nez quand on regarde par-dessus.
    if (this.cat) this.cat.style.transform = `translate(-50%, 0) rotateY(${(-yaw).toFixed(2)}deg) rotateX(${(-Math.min(0, pitch) * 0.8).toFixed(2)}deg)`;
  }

  /** Les jeux, les vidéos et l'aquarium continuent sur les faces. */
  refresh(): void {
    for (const { refresh } of this.faces.values()) refresh();
  }

  /** Bureau, et fenêtre, sous la souris. */
  at(x: number, y: number): { desk: number; windowId: string | null } | null {
    const [hit] = document.elementsFromPoint(x, y);
    for (const [desk, { element, windows }] of this.faces) {
      if (element.contains(hit)) return { desk, windowId: windows.find((window) => window.element.contains(hit))?.id ?? null };
    }
    return null;
  }

  /** Elle regarde la souris, et cligne des yeux. */
  watch(x: number, seconds: number): void {
    if (!this.cat) return;
    const side = (x / this.width - 0.5) * 2;
    const spot = spotOf(seconds % 3.4 > 3.2 ? 'peek3' : Math.abs(side) < 0.25 ? 'peek0' : side < 0 ? 'peek1' : 'peek2');
    (this.cat.firstElementChild as HTMLElement).style.backgroundPosition = `${-spot.x}px ${-spot.y}px`;
  }

  dispose(): void {
    this.element.remove();
  }

  /** Une boîte, un chat : Pixel est dedans. */
  private drawCat(): HTMLElement {
    const cat = make(styles.cat, this.box);
    cat.style.left = `${this.width / 2}px`;
    const sprite = make(styles.sprite, cat);
    Object.assign(sprite.style, { backgroundImage: `url("${SHEET}")`, backgroundSize: SHEET_SIZE });
    return cat;
  }
}
