import { create } from 'zustand';

import { useStartMenuStore } from '@/common/stores/startMenuStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { usePixelStore } from '../pixel/pixelStore';
import { sharewareText } from '../texts';
import { Tracker } from '../tracker';
import { drawCaps } from './caps';
import styles from './cube.module.scss';
import { Desks } from './desks';
import { deskOf, DESKS, Motion } from './motion';
import { clunk, whoosh } from './sounds';
import { CARRIED, CubeView } from './view';

/** Degrés pour un pixel de souris. */
const TURN_SPEED = 0.24;
/** Une fenêtre poussée contre le bord attend un instant : on peut s'être trompé. */
const EDGE_MS = 380;
/** Entre deux crans de molette. */
const WHEEL_MS = 330;
/** Un tour complet au lancement, pour montrer les quatre faces. */
const INTRO = { spin: 132, ms: 3300 };
/** Le dessous se lit une fois la boîte bien retournée. */
const UNDERSIDE = 52;

const windowElement = (id: string): HTMLElement | null => document.querySelector(`div[data-window-id="${CSS.escape(id)}"]:not([data-taskbar-button])`);

const closeStartMenu = (): void => {
  const { isStartMenuVisible, toggleStartMenu } = useStartMenuStore.getState();
  if (isStartMenuVisible) toggleStartMenu();
};

/** Quatre bureaux sur les quatre faces d'une boîte : le clavier, la souris, et le cube qui tourne. */
export class Cube {
  readonly useState = create<{ desk: number }>(() => ({ desk: 0 }));
  readonly desks = new Desks((desk) => requestAnimationFrame(() => this.goTo(desk)));
  private readonly listening = new AbortController();
  private readonly pointer = new Tracker();
  private motion = new Motion();
  private view: CubeView | null = null;
  private frame = 0;
  private timers = { edge: 0, intro: 0 };
  private lastWheel = 0;
  /** Fenêtre que l'on déplace, et d'où elle est partie. */
  private moved: { id: string; x: number; y: number } | null = null;
  private edge = 0;
  private grip: { x: number; y: number; travel: number } | null = null;

  constructor() {
    const { signal } = this.listening;
    window.addEventListener('keydown', this.pressKeyFirst, { capture: true, signal });
    // Après les jeux, qui écoutent `window` ; avant les fenêtres, où Alt+flèche change de page.
    document.addEventListener('keydown', this.pressKey, { capture: true, signal });
    window.addEventListener('pointerdown', this.press, { capture: true, signal });
    window.addEventListener('pointermove', this.follow, { capture: true, signal });
    window.addEventListener('pointerup', this.release, { capture: true, signal });
    window.addEventListener('pointercancel', this.release, { capture: true, signal });
    window.addEventListener('wheel', this.roll, { capture: true, passive: true, signal });
    window.addEventListener('resize', this.close, { signal });
  }

  /** Un tour sur lui-même, et on revient. */
  introduce(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.look(INTRO.spin);
    this.timers.intro = window.setTimeout(() => this.enter(this.desks.desk), INTRO.ms);
  }

  /** Quarts de tour : 1 à droite, -1 à gauche. `carried` : la fenêtre qui vient avec nous. */
  turn(by: number, carried?: string): void {
    closeStartMenu();
    const from = this.desks.desk;
    const to = deskOf(from + by);
    const element = carried ? windowElement(carried) : null;
    if (carried && element) {
      this.dropCarried();
      element.setAttribute(CARRIED, '');
    }
    this.open();
    if (carried && element) {
      this.view!.photograph(from);
      this.desks.move(carried, to);
    }
    this.desks.show(to);
    this.view!.photograph(to);
    this.motion.turn(by);
    this.useState.setState({ desk: to });
    whoosh();
    tried(carried ? 'cube-emporter' : 'cube-tourner');
  }

  /** Va au bureau demandé par le plus court chemin. */
  goTo(desk: number): void {
    const by = ((desk - this.desks.desk + DESKS + 1) % DESKS) - 1;
    if (this.motion.isAround) this.enter(desk);
    else if (by !== 0) this.turn(by);
  }

  /** Emmène une fenêtre sur le bureau d'à côté. */
  carry(windowId: string | undefined, by: number): void {
    if (windowId && this.desks.deskOf(windowId) === this.desks.desk) this.turn(by, windowId);
  }

  /** Emmène la fenêtre active. */
  carryActive(by: number): void {
    this.carry(useWindowsStore.getState().windows.find(({ isActive }) => isActive)?.id, by);
  }

  /** Recule pour voir les quatre bureaux. */
  look(spin?: number): void {
    closeStartMenu();
    this.dropCarried();
    this.open();
    const here = this.desks.desk;
    for (let desk = 0; desk < DESKS; desk += 1) {
      if (desk === here) continue;
      this.desks.show(desk);
      this.view!.photograph(desk);
    }
    this.desks.show(here);
    this.view!.photograph(here);
    this.motion.look(spin);
    this.view!.element.classList.add(styles.around);
    whoosh();
  }

  /** Entre dans un bureau, et y met une fenêtre devant. */
  enter(desk: number, windowId?: string | null): void {
    clearTimeout(this.timers.intro);
    if (!this.view) return;
    this.desks.show(desk);
    if (windowId) useWindowsStore.getState().bringToFront(windowId);
    this.view.photograph(desk);
    this.view.element.classList.remove(styles.around);
    this.motion.enter(desk);
    this.useState.setState({ desk });
    whoosh();
  }

  /** Fait un tour complet, sans changer de bureau. */
  spin(): void {
    this.look(260);
    this.timers.intro = window.setTimeout(() => this.enter(this.desks.desk), 1700);
  }

  stop(): void {
    this.listening.abort();
    this.close();
    this.desks.release();
  }

  // --- Le cube se dessine ----------------------------------------------------

  private open(): void {
    clearTimeout(this.timers.intro);
    if (this.view) return;
    const desktop = document.querySelector<HTMLElement>('[data-desktop]')!;
    this.motion = new Motion(this.desks.desk);
    const { isHere: hasCat } = usePixelStore.getState();
    this.view = new CubeView(desktop, drawCaps(hasCat), sharewareText('cube.hint'), hasCat);
    if (hasCat) tried('cube-chat');
    this.view.photograph(this.desks.desk);
    let last = performance.now();
    let seconds = 0;
    const loop = (now: number) => {
      this.frame = requestAnimationFrame(loop);
      const step = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
      last = now;
      seconds += step;
      const { motion, view, pointer } = this;
      if (!view) return;
      pointer.update(step);
      motion.update(step);
      if (motion.isSettled) {
        this.close();
        clunk();
        return;
      }
      view.draw(motion);
      view.refresh();
      view.watch(pointer.x, seconds);
      if (motion.isAround && motion.pitch > UNDERSIDE) tried('cube-dessous');
    };
    this.view.draw(this.motion);
    this.frame = requestAnimationFrame(loop);
  }

  private readonly close = (): void => {
    cancelAnimationFrame(this.frame);
    Object.values(this.timers).forEach((timer) => clearTimeout(timer));
    this.view?.dispose();
    this.view = null;
    this.motion = new Motion(this.desks.desk);
    this.grip = null;
    this.dropCarried();
  };

  private dropCarried(): void {
    document.querySelectorAll(`[${CARRIED}]`).forEach((element) => element.removeAttribute(CARRIED));
  }

  // --- Clavier et souris -----------------------------------------------------

  /** Ctrl+Alt+flèches. Un jeu qui se sert de ces touches passe avant. */
  private readonly pressKey = (event: KeyboardEvent): void => {
    if (!event.ctrlKey || !event.altKey || event.metaKey) return;
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by) {
      if (event.shiftKey) this.carryActive(by);
      else this.turn(by);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      this.look();
      tried('cube-voir');
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };

  /** Devant le cube entier, le clavier est à lui. */
  private readonly pressKeyFirst = (event: KeyboardEvent): void => {
    if (!this.motion.isAround || !this.view) return;
    const { key } = event;
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      this.motion.grab();
      this.motion.release(key === 'ArrowLeft' ? 155 : -155, 0);
    } else if (key === 'Escape') this.enter(this.desks.desk);
    else this.enter(this.motion.desk);
  };

  private readonly press = (event: PointerEvent): void => {
    this.follow(event);
    const { target, clientX: x, clientY: y } = event;
    const isOnCube = this.motion.isAround && this.view?.element.contains(target as Node);
    if (event.button === 0 && (isOnCube || (event.ctrlKey && event.altKey))) {
      event.preventDefault();
      event.stopPropagation();
      if (!isOnCube) this.look();
      clearTimeout(this.timers.intro);
      this.motion.grab();
      this.grip = { x, y, travel: 0 };
      this.view?.element.setPointerCapture?.(event.pointerId);
      return;
    }
    const element = (target as Element).closest<HTMLElement>('[data-window-id]:not([data-taskbar-button])');
    const info = element && useWindowsStore.getState().windows.find(({ id }) => id === element.dataset.windowId);
    this.moved = info ? { id: info.id, ...info.position } : null;
  };

  private readonly follow = (event: PointerEvent): void => {
    const { clientX: x, clientY: y } = event;
    if (this.grip) {
      const [dx, dy] = [x - this.grip.x, y - this.grip.y];
      this.motion.drag(dx * TURN_SPEED, -dy * TURN_SPEED);
      this.grip = { x, y, travel: this.grip.travel + Math.hypot(dx, dy) };
    }
    this.pointer.x = x;
    this.pointer.y = y;
    this.feelEdge(event.buttons === 1 ? (x <= 1 ? -1 : x >= window.innerWidth - 2 ? 1 : 0) : 0);
  };

  /** Une fenêtre poussée contre le bord passe sur la face d'à côté. */
  private feelEdge(side: number): void {
    if (side === this.edge) return;
    this.edge = side;
    clearTimeout(this.timers.edge);
    const { moved } = this;
    if (side === 0 || !moved) return;
    this.timers.edge = window.setTimeout(() => {
      const now = useWindowsStore.getState().windows.find(({ id }) => id === moved.id)?.position;
      if (now && (now.x !== moved.x || now.y !== moved.y)) this.carry(moved.id, side);
    }, EDGE_MS);
  }

  private readonly release = (event: PointerEvent): void => {
    this.moved = null;
    this.feelEdge(0);
    const { grip, motion, view, pointer } = this;
    if (!grip || !view) return;
    this.grip = null;
    if (grip.travel > 6) {
      motion.release(pointer.vx * TURN_SPEED, -pointer.vy * TURN_SPEED);
      tried('cube-voir');
      return;
    }
    const hit = view.at(event.clientX, event.clientY);
    this.enter(hit?.desk ?? this.desks.desk, hit?.windowId);
  };

  /** Molette : le cube entier s'approche ; sur le fond du Bureau, on change de face. */
  private readonly roll = (event: WheelEvent): void => {
    if (this.motion.isAround && this.view) {
      this.motion.zoom(event.deltaY * 0.0011);
      return;
    }
    const target = event.target as Element;
    if (event.ctrlKey || !target.closest('[data-desktop]') || target.closest('[data-window-id], [data-taskbar], [data-popup]')) return;
    const now = performance.now();
    if (Math.abs(event.deltaY) < 8 || now - this.lastWheel < WHEEL_MS) return;
    this.lastWheel = now;
    this.turn(event.deltaY > 0 ? 1 : -1);
  };
}
