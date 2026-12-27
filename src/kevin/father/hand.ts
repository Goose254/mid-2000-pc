/** La main de quelqu'un d'autre sur la souris : des gestes simulés sur les vrais éléments de l'écran. */
import { eventPosition } from '@/common/screen/virtualScreen';

export interface Hand {
  /** Se tait dès que `signal` se déclenche. */
  wait: (ms: number) => Promise<void>;
  /** Attend que quelque chose apparaisse ; `null` si rien ne vient. */
  until: <T>(find: () => T | null | undefined, ms?: number) => Promise<T | null>;
  moveTo: (target: Element) => Promise<void>;
  click: (target: Element) => Promise<void>;
  doubleClick: (target: Element) => Promise<void>;
  /** S'éloigne de l'écran. */
  leave: () => Promise<void>;
}

interface Point {
  x: number;
  y: number;
}

const LOOK_MS = 60;
const HAND = { bubbles: true, cancelable: true, composed: true, view: window };

const centerOf = (target: Element): Point => {
  const { left, top, width, height } = target.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

/** Il a appris la souris au bureau : il vise, il ralentit, il s'arrête, puis il clique. */
const travelMs = (from: Point, to: Point): number => 380 + Math.min(900, Math.hypot(to.x - from.x, to.y - from.y) * 1.1);

export const createHand = (cursor: HTMLElement, signal: AbortSignal): Hand => {
  let place: Point = { x: window.innerWidth + 40, y: window.innerHeight * 0.7 };
  const show = (ms: number) => {
    cursor.style.transitionDuration = `${ms}ms`;
    cursor.style.transform = `translate(${place.x}px, ${place.y}px)`;
  };
  show(0);

  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      if (signal.aborted) return reject(signal.reason);
      const timer = window.setTimeout(() => {
        signal.removeEventListener('abort', stop);
        resolve();
      }, ms);
      const stop = () => {
        window.clearTimeout(timer);
        reject(signal.reason);
      };
      signal.addEventListener('abort', stop, { once: true });
    });

  const until: Hand['until'] = async (find, ms = 4000) => {
    for (let waited = 0; waited < ms; waited += LOOK_MS) {
      const found = find();
      if (found) return found;
      await wait(LOOK_MS);
    }
    return null;
  };

  const travel = async (to: Point) => {
    const ms = travelMs(place, to);
    place = to;
    show(ms);
    await wait(ms + 90);
  };

  const at = () => ({ ...HAND, ...eventPosition(place.x, place.y) });
  /** L'élément réellement sous la pointe, s'il appartient à ce qu'il vise. */
  const under = (target: Element): Element => {
    const top = document.elementFromPoint(place.x, place.y);
    return top && target.contains(top) ? top : target;
  };
  const press = (target: Element, detail: number) => {
    const element = under(target);
    const pointer = { ...at(), pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0 };
    element.dispatchEvent(new PointerEvent('pointerdown', { ...pointer, buttons: 1 }));
    element.dispatchEvent(new MouseEvent('mousedown', { ...at(), detail, buttons: 1 }));
    element.dispatchEvent(new PointerEvent('pointerup', pointer));
    element.dispatchEvent(new MouseEvent('mouseup', { ...at(), detail }));
    element.dispatchEvent(new MouseEvent('click', { ...at(), detail }));
    return element;
  };

  const moveTo = async (target: Element) => {
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    await travel(centerOf(target));
    under(target).dispatchEvent(new PointerEvent('pointerover', { ...at(), pointerType: 'mouse' }));
    under(target).dispatchEvent(new MouseEvent('mouseover', at()));
  };
  return {
    wait,
    until,
    moveTo,
    click: async (target) => {
      await moveTo(target);
      await wait(140);
      press(target, 1);
      await wait(160);
    },
    doubleClick: async (target) => {
      await moveTo(target);
      await wait(140);
      press(target, 1);
      // Le double clic d'un père est lent.
      await wait(230);
      press(target, 2).dispatchEvent(new MouseEvent('dblclick', { ...at(), detail: 2 }));
      await wait(160);
    },
    leave: () => travel({ x: window.innerWidth + 40, y: window.innerHeight * 0.8 }),
  };
};

const INPUT = ['pointerdown', 'pointerup', 'pointermove', 'pointerover', 'mousedown', 'mouseup', 'mousemove', 'mouseover', 'mouseout', 'click', 'dblclick', 'auxclick', 'contextmenu', 'wheel', 'touchstart', 'touchmove', 'touchend', 'keydown', 'keypress', 'keyup', 'dragstart', 'drop', 'paste'];

/** Quelqu'un d'autre tient la souris : la vôtre n'agit plus que sur ce qui n'est pas à l'écran de Windows. */
export const takeOver = (own: string): (() => void) => {
  const block = (event: Event) => {
    if (!event.isTrusted || (event.target instanceof Element && event.target.closest(own))) return;
    // Les raccourcis du navigateur restent à vous.
    if (!(event instanceof KeyboardEvent) || !(event.ctrlKey || event.metaKey || event.altKey || /^F\d+$/.test(event.key))) event.preventDefault();
    event.stopImmediatePropagation();
  };
  INPUT.forEach((type) => window.addEventListener(type, block, { capture: true, passive: false }));
  // Un pointeur simulé ne se capture pas : sans souris, le navigateur refuserait.
  const { setPointerCapture } = Element.prototype;
  Element.prototype.setPointerCapture = function (this: Element, pointerId) {
    try {
      setPointerCapture.call(this, pointerId);
    } catch {
      // Le geste continue sans capture.
    }
  };
  return () => {
    INPUT.forEach((type) => window.removeEventListener(type, block, { capture: true }));
    Element.prototype.setPointerCapture = setPointerCapture;
  };
};
