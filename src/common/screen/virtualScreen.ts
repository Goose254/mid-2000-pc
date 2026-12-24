/**
 * L'écran de l'ordinateur, quand sa résolution n'est pas celle du navigateur :
 * la page garde ses pixels à elle, et `body` est agrandi à la taille de la
 * fenêtre, avec des bandes noires si les proportions diffèrent.
 *
 * Le reste du site n'en sait rien : la taille de l'écran, la position de la
 * souris et les rectangles des éléments sont convertis ici, à leur lecture.
 */
export interface ScreenSize {
  width: number;
  height: number;
}

interface Placement {
  scale: number;
  left: number;
  top: number;
}

/** Agrandit autant que possible sans déformer, au milieu de la fenêtre. */
export const placeScreen = (screen: ScreenSize, view: ScreenSize): Placement => {
  const scale = Math.min(view.width / screen.width, view.height / screen.height);
  return { scale, left: (view.width - screen.width * scale) / 2, top: (view.height - screen.height * scale) / 2 };
};

/** Au soixante-quatrième de pixel, comme les navigateurs : `100` ne doit pas devenir `99,99999`. */
const snap = (value: number): number => Math.round(value * 64) / 64;
export const toScreen = ({ scale, left, top }: Placement, x: number, y: number): [x: number, y: number] => [snap((x - left) / scale), snap((y - top) / scale)];
export const toView = ({ scale, left, top }: Placement, x: number, y: number): [x: number, y: number] => [x * scale + left, y * scale + top];

let size: ScreenSize | null = null;
let placement: Placement | null = null;
let isInstalled = false;

const rect = (box: DOMRect): DOMRect => {
  if (!placement) return box;
  const [x, y] = toScreen(placement, box.x, box.y);
  return new DOMRect(x, y, snap(box.width / placement.scale), snap(box.height / placement.scale));
};

let viewSize = (): ScreenSize => ({ width: window.innerWidth, height: window.innerHeight });

/** Taille de la fenêtre du navigateur, quelle que soit la résolution. */
export const browserSize = (): ScreenSize => viewSize();

/** Position à donner à un événement fabriqué : elle sera convertie à la lecture, comme celle de la souris. */
export const eventPosition = (x: number, y: number): { clientX: number; clientY: number } => {
  const [clientX, clientY] = placement ? toView(placement, x, y) : [x, y];
  return { clientX, clientY };
};

/** Remplace la lecture d'une propriété, d'après sa valeur d'origine. */
const convert = <T extends object>(target: T, key: keyof T & string, read: (original: number, owner: T) => number): (() => number) => {
  const original = Object.getOwnPropertyDescriptor(target, key)!;
  const valueOf = (owner: T): number => (original.get ? (original.get.call(owner) as number) : (original.value as number));
  Object.defineProperty(target, key, {
    ...('set' in original && { set: original.set }),
    configurable: true,
    enumerable: original.enumerable,
    get(this: T) {
      return read(valueOf(this), this);
    },
  });
  return () => valueOf(target);
};

const install = (): void => {
  isInstalled = true;
  const width = convert(window, 'innerWidth', (value) => size?.width ?? value);
  const height = convert(window, 'innerHeight', (value) => size?.height ?? value);
  viewSize = () => ({ width: width(), height: height() });

  // La page ne défile pas : `pageX` et `clientX` se valent.
  for (const key of ['clientX', 'pageX', 'x'] as const) convert(MouseEvent.prototype, key, (value) => (placement ? toScreen(placement, value, 0)[0] : value));
  for (const key of ['clientY', 'pageY', 'y'] as const) convert(MouseEvent.prototype, key, (value) => (placement ? toScreen(placement, 0, value)[1] : value));

  for (const prototype of [Element.prototype, Range.prototype]) {
    const { getBoundingClientRect, getClientRects } = prototype;
    prototype.getBoundingClientRect = function (this: Element & Range) {
      return rect(getBoundingClientRect.call(this));
    };
    prototype.getClientRects = function (this: Element & Range) {
      const boxes = getClientRects.call(this);
      return placement ? ([...boxes].map(rect) as unknown as DOMRectList) : boxes;
    };
  }
  const { elementFromPoint } = Document.prototype;
  Document.prototype.elementFromPoint = function (this: Document, x, y) {
    return elementFromPoint.call(this, ...(placement ? toView(placement, x, y) : ([x, y] as const)));
  };
  // Avant tout le monde : les autres lisent des positions à jour.
  window.addEventListener('resize', place, { capture: true });
};

function place(): void {
  const { style, dataset } = document.documentElement;
  if (!size) {
    placement = null;
    delete dataset.screen;
    for (const name of ['--screen-width', '--screen-height', '--screen-place']) style.removeProperty(name);
    return;
  }
  placement = placeScreen(size, viewSize());
  dataset.screen = `${size.width}x${size.height}`;
  style.setProperty('--screen-width', `${size.width}px`);
  style.setProperty('--screen-height', `${size.height}px`);
  style.setProperty('--screen-place', `translate(${placement.left}px, ${placement.top}px) scale(${placement.scale})`);
}

/** Change la résolution ; `null` rend à la page la taille de la fenêtre. */
export const setScreenSize = (next: ScreenSize | null): void => {
  if (next?.width === size?.width && next?.height === size?.height) return;
  if (!isInstalled) install();
  size = next;
  place();
  window.dispatchEvent(new Event('resize'));
};
