import { scrollAt, thumbOf } from './metrics';
import './scrollbars.css';

/*
 * Ascenseurs de Windows XP pour toutes les zones qui défilent.
 *
 * Seuls Chrome et ses proches laissent habiller les leurs ; Firefox et les
 * téléphones montraient donc ceux du système. Ici, chaque zone qui défile est
 * repérée dès qu'elle entre dans la page : son ascenseur natif est retiré et le
 * nôtre est posé juste après elle. Sa place est prise sur la bordure, et non sur
 * la marge intérieure : le navigateur arrête alors vraiment la zone au bord de
 * l'ascenseur, et tout ce qui dépasse peut être atteint en défilant.
 * Les composants n'ont rien à faire : `overflow: auto` suffit.
 */

type Axis = 'x' | 'y';

interface Bar {
  root: HTMLElement;
  track: HTMLElement;
  thumb: HTMLElement;
}

interface Scroller {
  element: HTMLElement;
  bars: Partial<Record<Axis, Bar>>;
  corner?: HTMLElement;
  /** Bordure d'origine, redessinée quand ses côtés diffèrent. */
  frame?: HTMLElement;
  /** `auto` ne montre l'ascenseur qu'au besoin, `scroll` toujours. */
  modes: Record<Axis, string>;
  /** Dimensions pour lesquelles les ascenseurs ont été choisis. */
  measured?: string;
}

const TAG = 'XP-SCROLLBAR';
const AXES = ['x', 'y'] as const;
const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const FIRST_REPEAT = 300;
const REPEAT = 50;
/** Lâcher le curseur loin de sa piste le ramène d'où il vient, comme sous Windows. */
const SNAP_BACK = 140;

const scrollers = new Map<Element, Scroller>();

const isScrolling = (mode: string): boolean => mode === 'auto' || mode === 'scroll';

const rangeOf = ({ element }: Scroller, axis: Axis): number =>
  axis === 'y' ? element.scrollHeight - element.clientHeight : element.scrollWidth - element.clientWidth;

/** Longueur visible : la place des ascenseurs, prise sur la bordure, n'y est pas. */
const lengthOf = ({ element }: Scroller, axis: Axis): number => (axis === 'y' ? element.clientHeight : element.clientWidth);

const scrollBy = ({ element }: Scroller, axis: Axis, distance: number): void => {
  if (axis === 'y') element.scrollTop += distance;
  else element.scrollLeft += distance;
};

/** Répète un geste tant que le bouton de la souris reste enfoncé. */
const whileHeld = (target: HTMLElement, event: PointerEvent, action: () => void): void => {
  action();
  let timer = window.setTimeout(function repeat() {
    if (target.matches(':hover')) action();
    timer = window.setTimeout(repeat, REPEAT);
  }, FIRST_REPEAT);
  const stop = () => {
    window.clearTimeout(timer);
    window.removeEventListener('pointerup', stop, true);
    window.removeEventListener('pointercancel', stop, true);
  };
  window.addEventListener('pointerup', stop, true);
  window.addEventListener('pointercancel', stop, true);
  if (event.pointerType !== 'mouse') target.releasePointerCapture?.(event.pointerId);
};

const dragThumb = (scroller: Scroller, axis: Axis, bar: Bar, event: PointerEvent): void => {
  const [main, across] = axis === 'y' ? (['clientY', 'clientX'] as const) : (['clientX', 'clientY'] as const);
  const start = { main: event[main], across: event[across] };
  const from = axis === 'y' ? scroller.element.scrollTop : scroller.element.scrollLeft;
  const { offset } = thumbOf(lengthOf(scroller, axis), rangeOf(scroller, axis), from);
  bar.thumb.setPointerCapture(event.pointerId);
  bar.thumb.dataset.held = '';

  const move = (next: PointerEvent) => {
    const isAway = Math.abs(next[across] - start.across) > SNAP_BACK;
    const target = isAway ? from : scrollAt(lengthOf(scroller, axis), rangeOf(scroller, axis), offset + next[main] - start.main);
    if (axis === 'y') scroller.element.scrollTop = target;
    else scroller.element.scrollLeft = target;
  };
  const stop = () => {
    delete bar.thumb.dataset.held;
    bar.thumb.removeEventListener('pointermove', move);
    bar.thumb.removeEventListener('pointerup', stop);
    bar.thumb.removeEventListener('pointercancel', stop);
  };
  bar.thumb.addEventListener('pointermove', move);
  bar.thumb.addEventListener('pointerup', stop);
  bar.thumb.addEventListener('pointercancel', stop);
};

const part = (name: string): HTMLElement => {
  const element = document.createElement('i');
  element.dataset.part = name;
  return element;
};

const createBar = (scroller: Scroller, axis: Axis): Bar => {
  const root = document.createElement(TAG);
  root.dataset.axis = axis;
  root.setAttribute('aria-hidden', 'true');
  const [back, track, thumb, forward] = ['back', 'track', 'thumb', 'forward'].map(part);
  track.append(thumb);
  root.append(back, track, forward);
  const bar = { root, track, thumb };

  root.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || root.hasAttribute('data-off')) return;
    const target = event.target as HTMLElement;
    const line = parseFloat(getComputedStyle(scroller.element).lineHeight) || 16;
    if (target === thumb) dragThumb(scroller, axis, bar, event);
    else if (target === track) {
      const at = axis === 'y' ? event.clientY : event.clientX;
      const page = lengthOf(scroller, axis) - line;
      // La piste s'arrête quand le curseur arrive sous la souris.
      whileHeld(track, event, () => {
        const box = thumb.getBoundingClientRect();
        const [first, last] = axis === 'y' ? [box.top, box.bottom] : [box.left, box.right];
        if (at < first) scrollBy(scroller, axis, -page);
        else if (at > last) scrollBy(scroller, axis, page);
        update(scroller);
      });
    } else whileHeld(target, event, () => scrollBy(scroller, axis, target === back ? -line : line));
  });
  // Le champ garde le clavier, et le contenu ne reçoit pas ces clics.
  root.addEventListener('mousedown', (event) => event.preventDefault());
  root.addEventListener('click', (event) => event.stopPropagation());
  root.addEventListener('dblclick', (event) => event.stopPropagation());
  root.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    event.stopPropagation();
  });
  root.addEventListener(
    'wheel',
    (event) => {
      scrollBy(scroller, axis, event.deltaY || event.deltaX);
      event.preventDefault();
    },
    { passive: false }
  );

  scroller.element.after(root);
  return bar;
};

/**
 * Pose une pièce à un point de l'écran, quel que soit son bloc conteneur et
 * même si l'écran entier est agrandi (`scale`).
 */
const place = (element: HTMLElement, scale: number, left: number, top: number, size?: { width?: number; height?: number }): void => {
  if (size?.width !== undefined) element.style.width = `${size.width}px`;
  if (size?.height !== undefined) element.style.height = `${size.height}px`;
  const box = element.getBoundingClientRect();
  if (Math.abs(box.left - left) > 0.1) element.style.left = `${(parseFloat(element.style.left) || 0) + (left - box.left) / scale}px`;
  if (Math.abs(box.top - top) > 0.1) element.style.top = `${(parseFloat(element.style.top) || 0) + (top - box.top) / scale}px`;
};

const dimensionsOf = ({ element, modes }: Scroller): string =>
  [element.offsetWidth, element.offsetHeight, element.scrollWidth, element.scrollHeight, modes.x, modes.y].join();

/** Note la bordure d'origine ; à appeler quand aucun ascenseur n'a de place réservée. */
const readBorder = (scroller: Scroller): void => {
  const { element } = scroller;
  const style = getComputedStyle(element);
  const sides = SIDES.map((side) => ['width', 'style', 'color'].map((part) => style.getPropertyValue(`border-${side}-${part}`)));
  element.style.setProperty('--scroll-border-right', sides[1][0]);
  element.style.setProperty('--scroll-border-bottom', sides[2][0]);

  const isBare = sides.every(([width]) => parseFloat(width) === 0);
  const isEven = !isBare && sides.every((side) => side.join() === sides[0].join());
  // Une bordure épaissie rejoint ses voisines en biais : seule une bordure unie le supporte.
  element.toggleAttribute('data-scroll-frame', !isEven);
  if (isBare || isEven) {
    scroller.frame?.remove();
    scroller.frame = undefined;
    return;
  }
  scroller.frame ??= document.createElement(TAG);
  scroller.frame.dataset.axis = 'frame';
  SIDES.forEach((side, index) => scroller.frame!.style.setProperty(`border-${side}`, sides[index].join(' '), 'important'));
};

/** Choisit les ascenseurs utiles, et leur réserve leur place. */
const chooseBars = (scroller: Scroller): void => {
  const { element, modes, bars } = scroller;
  if (scroller.measured === dimensionsOf(scroller)) return;
  const { scrollLeft, scrollTop } = element;

  // On repart de zéro : un ascenseur ne doit pas être là à cause de l'autre ou de lui-même.
  for (const axis of AXES) element.removeAttribute(`data-scroll-${axis}`);
  element.removeAttribute('data-scroll-frame');
  const isVisible = element.clientWidth > 0 && element.clientHeight > 0;
  const shown = { x: isVisible && modes.x === 'scroll', y: isVisible && modes.y === 'scroll' };
  if (isVisible) readBorder(scroller);
  for (const axis of AXES) element.toggleAttribute(`data-scroll-${axis}`, shown[axis]);
  // Un ascenseur prend de la place : l'autre peut devenir utile. Aucun n'est retiré, donc pas de boucle.
  for (const axis of ['y', 'x', 'y'] as const) {
    if (shown[axis] || !isVisible || modes[axis] !== 'auto' || rangeOf(scroller, axis) <= 0) continue;
    shown[axis] = true;
    element.setAttribute(`data-scroll-${axis}`, '');
  }

  for (const axis of AXES) {
    if (shown[axis]) bars[axis] ??= createBar(scroller, axis);
    else {
      bars[axis]?.root.remove();
      delete bars[axis];
    }
  }
  if (element.scrollLeft !== scrollLeft) element.scrollLeft = scrollLeft;
  if (element.scrollTop !== scrollTop) element.scrollTop = scrollTop;
  scroller.measured = dimensionsOf(scroller);
};

const update = (scroller: Scroller): void => {
  const { element, bars } = scroller;
  chooseBars(scroller);

  const hasCorner = bars.x !== undefined && bars.y !== undefined;
  if (!hasCorner && scroller.corner) {
    scroller.corner.remove();
    scroller.corner = undefined;
  } else if (hasCorner && !scroller.corner) {
    scroller.corner = document.createElement(TAG);
    scroller.corner.dataset.axis = 'corner';
    element.after(scroller.corner);
  }
  if (!bars.x && !bars.y) {
    scroller.frame?.remove();
    return;
  }

  const box = element.getBoundingClientRect();
  const scale = box.width / element.offsetWidth || 1;
  const left = box.left + element.clientLeft * scale;
  const top = box.top + element.clientTop * scale;
  const right = left + element.clientWidth * scale;
  const bottom = top + element.clientHeight * scale;
  const { zIndex } = getComputedStyle(element);
  for (const axis of AXES) {
    const bar = bars[axis];
    if (!bar) continue;
    // React a pu ranger la zone ailleurs.
    if (bar.root.parentNode !== element.parentNode) element.after(bar.root);
    const length = lengthOf(scroller, axis);
    const range = rangeOf(scroller, axis);
    const thumb = thumbOf(length, range, axis === 'y' ? element.scrollTop : Math.abs(element.scrollLeft));
    bar.root.style.zIndex = zIndex === 'auto' ? '' : zIndex;
    bar.root.toggleAttribute('data-off', range <= 0);
    bar.thumb.hidden = thumb.size === 0;
    if (axis === 'y') {
      place(bar.root, scale, right, top, { height: length });
      bar.thumb.style.top = `${thumb.offset}px`;
      bar.thumb.style.height = `${thumb.size}px`;
    } else {
      place(bar.root, scale, left, bottom, { width: length });
      bar.thumb.style.left = `${thumb.offset}px`;
      bar.thumb.style.width = `${thumb.size}px`;
    }
  }
  if (scroller.corner) {
    scroller.corner.style.zIndex = zIndex === 'auto' ? '' : zIndex;
    place(scroller.corner, scale, right, bottom);
  }
  if (scroller.frame) {
    if (scroller.frame.parentNode !== element.parentNode) element.after(scroller.frame);
    scroller.frame.style.zIndex = zIndex === 'auto' ? '' : zIndex;
    place(scroller.frame, scale, box.left, box.top, { width: element.offsetWidth, height: element.offsetHeight });
  }
};

const forget = (scroller: Scroller): void => {
  scroller.bars.x?.root.remove();
  scroller.bars.y?.root.remove();
  scroller.corner?.remove();
  scroller.frame?.remove();
  scrollers.delete(scroller.element);
};

/** Met en place les ascenseurs de tout ce qui défile sous `root`. */
export const installScrollbars = (root: HTMLElement): (() => void) => {
  let frame = 0;
  /** Éléments dont la classe a changé : leur contenu peut changer de style avec eux. */
  const restyled = new Set<Element>();
  const updateAll = () => {
    frame = 0;
    for (const element of restyled) {
      if (!element.isConnected) continue;
      inspectTree(element);
      // Sa bordure a pu changer avec sa classe, et toutes changent avec le thème.
      for (const scroller of element === root ? scrollers.values() : [scrollers.get(element)]) if (scroller) scroller.measured = undefined;
    }
    restyled.clear();
    for (const scroller of scrollers.values()) {
      if (scroller.element.isConnected) update(scroller);
      else forget(scroller);
    }
  };
  const schedule = () => {
    frame ||= requestAnimationFrame(updateAll);
  };

  const sizes = new ResizeObserver(schedule);
  const watchContent = (element: Element | ShadowRoot) => {
    for (const child of element.children) {
      if (child.tagName !== TAG) sizes.observe(child);
      // Une page web du navigateur vit dans son propre arbre.
      if (child.shadowRoot) watchContent(child.shadowRoot);
    }
  };

  /** Commence, change ou cesse de suivre un élément selon son `overflow`. */
  const inspect = (element: Element): boolean => {
    if (!(element instanceof HTMLElement) || element.closest(TAG)) return false;
    const style = getComputedStyle(element);
    const known = scrollers.get(element);
    // Une zone sans ascenseur visible l'a demandé (`scrollbar-width: none`).
    const isHidden = !known && style.getPropertyValue('scrollbar-width') === 'none';
    const modes = { x: style.overflowX, y: style.overflowY };
    if (isHidden || !(isScrolling(modes.x) || isScrolling(modes.y))) {
      if (known) {
        forget(known);
        for (const name of ['scrollable', 'scroll-x', 'scroll-y', 'scroll-frame']) element.removeAttribute(`data-${name}`);
      }
      return known !== undefined;
    }
    if (known) {
      known.modes = modes;
      return true;
    }
    element.dataset.scrollable = '';
    scrollers.set(element, { element, bars: {}, modes });
    sizes.observe(element);
    watchContent(element);
    return true;
  };

  const inspectTree = (node: Node): boolean => {
    if (!(node instanceof HTMLElement) || node.tagName === TAG) return false;
    let hasFound = inspect(node);
    for (const element of node.querySelectorAll('*')) hasFound = inspect(element) || hasFound;
    return hasFound;
  };

  const mutations = new MutationObserver((records) => {
    let isUrgent = false;
    let isOurs = true;
    for (const { type, target, attributeName, addedNodes, removedNodes } of records) {
      if (target instanceof Element && target.closest(TAG)) continue;
      if (type === 'childList') {
        const nodes = [...addedNodes, ...removedNodes];
        if (nodes.length > 0 && nodes.every((node) => node.nodeName === TAG)) continue;
        for (const node of addedNodes) isUrgent = inspectTree(node) || isUrgent;
        if (scrollers.has(target as Element)) watchContent(target as Element);
      } else if (attributeName === 'style') inspect(target as Element);
      else if (type === 'attributes') restyled.add(root.contains(target) ? (target as Element) : root);
      isOurs = false;
    }
    if (isOurs) return;
    // Une zone qui apparaît a son ascenseur dès la première image.
    if (isUrgent) updateAll();
    else schedule();
  });

  const handleScroll = (event: Event) => {
    if (scrollers.has(event.target as Element)) schedule();
  };

  const handleResize = () => {
    restyled.add(root);
    schedule();
  };

  inspectTree(root);
  updateAll();
  mutations.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'wrap'] });
  mutations.observe(document.documentElement, { attributeFilter: ['data-color-scheme'] });
  root.addEventListener('scroll', handleScroll, true);
  root.addEventListener('input', schedule);
  window.addEventListener('resize', handleResize);

  return () => {
    cancelAnimationFrame(frame);
    mutations.disconnect();
    sizes.disconnect();
    root.removeEventListener('scroll', handleScroll, true);
    root.removeEventListener('input', schedule);
    window.removeEventListener('resize', handleResize);
    for (const scroller of [...scrollers.values()]) forget(scroller);
  };
};
