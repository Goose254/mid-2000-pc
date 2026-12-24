/**
 * Fait flotter les fenêtres et les icônes du Bureau. Le calcul se recopie sur
 * les éléments par un `transform` : la place enregistrée des fenêtres ne change
 * que lorsqu'on les prend en main, et chacune la retrouve à la fin.
 */
import { flushSync } from 'react-dom';

import { useWindowsStore } from '@/common/stores/windowsStore';
import type { WindowInfo } from '@/common/types/window';
import { getWindowRect, getWorkArea } from '@/common/utils/workArea';
import { Tracker } from '../tracker';
import type { Body, Bump } from './physics';
import { World } from './physics';
import { space } from './space';

/** L'icône et son nom, sans la marge de sa case. */
const ICON = { halfWidth: 40, halfHeight: 36 };
const HAND_RADIUS = 15;
/** En deçà, on clique sur une icône ; au-delà, on la lance. */
const GRAB_DISTANCE = 4;
/** Un écran qui change d'un coup de plus que ça n'a pas été secoué. */
const FARTHEST_JOLT = 260;

interface Point {
  x: number;
  y: number;
}

interface Thing {
  body: Body;
  element: HTMLElement;
  /** Fenêtre, ou icône. */
  windowId: string | null;
  /** Centre de sa place enregistrée. */
  base: Point;
}

interface Hold {
  thing: Thing;
  /** Point tenu, dans le repère de la chose. */
  grip: Point;
  /** Ce que valait `base` moins la souris au moment de la prendre ; absent pour une icône, qui suit la souris. */
  from: Point | null;
}

const between = (low: number, high: number): number => low + Math.random() * (high - low);
const turn = ({ x, y }: Point, angle: number): Point => ({ x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) });
/** Le même angle, au plus court. */
const shortest = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

const floats = ({ isElsewhere, isMinimized, isMaximized, isFullScreen, animationState }: WindowInfo): boolean => !isElsewhere && !isMinimized && !isMaximized && !isFullScreen && (animationState ?? 'none') === 'none';

export class Floater {
  readonly world: World;
  readonly pointer = new Tracker();
  private readonly things = new Map<string, Thing>();
  /** Place de chaque fenêtre avant le décollage. */
  private readonly homes = new Map<string, Point>();
  private readonly listening = new AbortController();
  private readonly hand: Body;
  private hold: Hold | null = null;
  private hovered: string | null = null;
  private screen = { x: window.screenX, y: window.screenY, vx: 0, vy: 0 };
  private frame = 0;
  private count = 0;

  /**
   * `onFrame` : une image de plus, avec ses chocs. `onPress` rend vrai si le clic a
   * servi à autre chose (boire une goutte), et Windows ne le voit pas.
   */
  constructor(private readonly onFrame: (step: number, bumps: Bump[]) => void, private readonly onPress: (at: Point) => boolean) {
    const { width, height } = getWorkArea();
    this.world = new World(width, height);
    this.hand = Object.assign(this.world.add('hand', 'disc', -900, -900, HAND_RADIUS), { isHeld: true });
    space.world = this.world;
    const options = { capture: true, signal: this.listening.signal };
    window.addEventListener('pointermove', this.follow, options);
    window.addEventListener('pointerdown', this.press, options);
    window.addEventListener('pointerup', this.release, options);
    window.addEventListener('pointercancel', this.release, options);
    let last = performance.now();
    const loop = (now: number) => {
      this.frame = requestAnimationFrame(loop);
      const step = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      this.update(step);
    };
    this.frame = requestAnimationFrame(loop);
  }

  /** Tout revient à sa place. */
  stop(): void {
    cancelAnimationFrame(this.frame);
    this.listening.abort();
    space.world = null;
    const { windows, setWindowPosition } = useWindowsStore.getState();
    flushSync(() => {
      for (const { id } of windows) {
        const home = this.homes.get(id);
        if (home) setWindowPosition(id, home);
      }
    });
    for (const { body, element, windowId, base } of this.things.values()) {
      element.style.transform = '';
      if (!element.isConnected) continue;
      const home = (windowId && this.homes.get(windowId)) || null;
      const [x, y] = home ? [home.x + body.halfWidth, home.y + body.halfHeight] : [base.x, base.y];
      element.animate([{ transform: `translate(${body.x - x}px, ${body.y - y}px) rotate(${shortest(body.angle)}rad)` }, { transform: 'translate(0, 0) rotate(0)' }], {
        duration: between(550, 900),
        easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)',
      });
    }
    this.things.clear();
  }

  private update(step: number): void {
    const { world, pointer, hand } = this;
    this.count += 1;
    pointer.update(step);
    Object.assign(hand, { x: pointer.x, y: pointer.y, vx: pointer.vx, vy: pointer.vy });
    this.feelRoom(step);
    this.collect();
    if (this.count % 6 === 0) this.hovered = document.elementFromPoint(pointer.x, pointer.y)?.closest<HTMLElement>('[data-window-id]:not([data-taskbar-button])')?.dataset.windowId ?? null;
    for (const thing of this.things.values()) this.steer(thing, step);
    world.update(step);
    for (const thing of this.things.values()) this.place(thing);
    this.onFrame(step, world.bumps);
  }

  /** La taille de l'écran, et la fenêtre du navigateur que l'on secoue. */
  private feelRoom(step: number): void {
    Object.assign(this.world, getWorkArea());
    const { screenX, screenY } = window;
    const [dx, dy] = [screenX - this.screen.x, screenY - this.screen.y];
    const isJump = Math.hypot(dx, dy) > FARTHEST_JOLT;
    const keep = Math.exp(-step * 24);
    const vx = this.screen.vx * keep + (isJump ? 0 : dx / step) * (1 - keep);
    const vy = this.screen.vy * keep + (isJump ? 0 : dy / step) * (1 - keep);
    if (vx !== this.screen.vx || vy !== this.screen.vy) this.world.jolt(vx - this.screen.vx, vy - this.screen.vy);
    this.screen = { x: screenX, y: screenY, vx: Math.abs(vx) < 1 ? 0 : vx, vy: Math.abs(vy) < 1 ? 0 : vy };
  }

  /** Suit ce qui s'ouvre, se ferme, se réduit ou se range. */
  private collect(): void {
    const seen = new Set<string>();
    for (const info of useWindowsStore.getState().windows) {
      if (!this.homes.has(info.id)) this.homes.set(info.id, info.position);
      if (!floats(info)) continue;
      const known = this.things.get(info.id);
      const element = known?.element.isConnected ? known.element : document.querySelector<HTMLElement>(`div[data-window-id="${CSS.escape(info.id)}"]:not([data-taskbar-button])`);
      if (!element) continue;
      const { x, y, width, height } = getWindowRect(info);
      seen.add(info.id);
      this.track(info.id, info.id, element, { x: x + width / 2, y: y + height / 2 }, width / 2, height / 2);
    }
    for (const element of document.querySelectorAll<HTMLElement>('[data-icon-id]')) {
      const id = `icon:${element.dataset.iconId}`;
      seen.add(id);
      this.track(id, null, element, { x: element.offsetLeft + element.offsetWidth / 2, y: element.offsetTop + element.offsetHeight / 2 }, ICON.halfWidth, ICON.halfHeight);
    }
    for (const [id, { element }] of this.things) {
      if (seen.has(id)) continue;
      element.style.transform = '';
      this.things.delete(id);
      this.world.remove(id);
      if (this.hold?.thing.body.id === id) this.hold = null;
    }
  }

  private track(id: string, windowId: string | null, element: HTMLElement, base: Point, halfWidth: number, halfHeight: number): void {
    const known = this.things.get(id);
    if (known) {
      Object.assign(known, { element, base });
      Object.assign(known.body, { halfWidth, halfHeight });
      return;
    }
    const body = this.world.add(id, 'box', base.x, base.y, halfWidth, halfHeight);
    // Un petit élan : tout se décroche du Bureau.
    const lively = windowId ? 1 : 2.2;
    Object.assign(body, { vx: between(-22, 22) * lively, vy: between(-20, 20) * lively, spin: between(-0.1, 0.1) * lively * lively });
    this.things.set(id, { body, element, windowId, base });
  }

  /** Ce que l'on tient suit la main ; une fenêtre qui pose une question s'arrête pour qu'on lui réponde. */
  private steer({ body, base, windowId }: Thing, step: number): void {
    const { hold } = this;
    const isHeld = hold?.thing.body === body;
    const isAsking = windowId !== null && document.querySelector(`[data-dialog-parent="${CSS.escape(windowId)}"]`) !== null;
    body.isCalm = windowId !== null && windowId === this.hovered;
    body.isHeld = isHeld || isAsking;
    if (!body.isHeld) return;
    const before = { x: body.x, y: body.y };
    body.angle = shortest(body.angle) * Math.exp(-step * 11);
    body.spin = 0;
    if (isHeld) {
      const grip = turn(hold.grip, body.angle);
      const anchor = hold.from ? { x: base.x - hold.from.x, y: base.y - hold.from.y } : this.pointer;
      body.x = anchor.x - grip.x;
      body.y = anchor.y - grip.y;
    } else {
      const ease = 1 - Math.exp(-step * 11);
      body.x += (base.x - body.x) * ease;
      body.y += (base.y - body.y) * ease;
    }
    // L'élan de la main, qui restera quand on lâchera.
    const keep = Math.exp(-step * 16);
    body.vx = body.vx * keep + ((body.x - before.x) / step) * (1 - keep);
    body.vy = body.vy * keep + ((body.y - before.y) / step) * (1 - keep);
  }

  private place({ body, element, base }: Thing): void {
    element.style.transform = `translate(${(body.x - base.x).toFixed(2)}px, ${(body.y - base.y).toFixed(2)}px) rotate(${body.angle.toFixed(4)}rad)`;
  }

  private readonly follow = ({ clientX, clientY }: PointerEvent): void => {
    this.pointer.x = clientX;
    this.pointer.y = clientY;
  };

  private readonly press = (event: PointerEvent): void => {
    this.follow(event);
    const at = { x: event.clientX, y: event.clientY };
    if (event.button === 0 && this.onPress(at)) {
      event.preventDefault();
      event.stopPropagation();
      // Le clic qui suit n'est pas pour Windows non plus.
      window.addEventListener('click', (click) => click.stopPropagation(), { capture: true, once: true });
      return;
    }
    const target = event.target as Element;
    const icon = target.closest<HTMLElement>('[data-icon-id]');
    const windowId = target.closest<HTMLElement>('[data-window-id]')?.dataset.windowId;
    const thing = this.things.get(icon ? `icon:${icon.dataset.iconId}` : windowId ?? '');
    if (!thing || event.button !== 0) return;
    if (icon) {
      if (target.closest('input')) return;
      event.stopPropagation();
      this.grabIcon(thing, at, event.pointerType === 'touch');
      return;
    }
    // La fenêtre est là où on la voit : elle s'y laisse prendre, et ses menus s'y ouvrent.
    this.settle(thing);
    this.hold = { thing, grip: turn({ x: at.x - thing.body.x, y: at.y - thing.body.y }, -thing.body.angle), from: { x: thing.base.x - at.x, y: thing.base.y - at.y } };
  };

  /** Une icône se lance ; un simple appui du doigt l'ouvre, comme d'habitude. */
  private grabIcon(thing: Thing, at: Point, isTouch: boolean): void {
    const grip = turn({ x: at.x - thing.body.x, y: at.y - thing.body.y }, -thing.body.angle);
    const watching = new AbortController();
    const options = { capture: true, signal: watching.signal };
    window.addEventListener('pointermove', ({ clientX, clientY }) => {
      if (this.hold || Math.hypot(clientX - at.x, clientY - at.y) < GRAB_DISTANCE) return;
      this.hold = { thing, grip, from: null };
    }, options);
    const end = () => {
      if (isTouch && !this.hold) thing.element.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: at.x, clientY: at.y }));
      watching.abort();
    };
    window.addEventListener('pointerup', end, options);
    window.addEventListener('pointercancel', end, options);
  }

  private readonly release = (): void => {
    this.hold = null;
  };

  /** Enregistre la fenêtre à l'endroit où elle flotte. */
  private settle(thing: Thing): void {
    const { body, windowId } = thing;
    if (!windowId) return;
    flushSync(() => useWindowsStore.getState().setWindowPosition(windowId, { x: Math.round(body.x - body.halfWidth), y: Math.round(body.y - body.halfHeight) }));
    const info = useWindowsStore.getState().windows.find(({ id }) => id === windowId);
    if (!info) return;
    thing.base = { x: info.position.x + body.halfWidth, y: info.position.y + body.halfHeight };
    this.place(thing);
  }
}
