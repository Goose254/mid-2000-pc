/** Dispositions du Clavier visuel, et frappe dans l'élément qui a le focus. */

export interface Key {
  /** Touche au sens de `KeyboardEvent.key`. */
  key: string;
  /** Avec MAJ. */
  shifted?: string;
  /** Avec ALT GR. */
  alt?: string;
  label?: string;
  /** Largeur, en pixels. */
  width?: number;
  /** Vide avant la touche, en pixels. */
  gap?: number;
  /** Sur deux rangées. */
  isTall?: boolean;
}

const letters = (text: string): Key[] => [...text].map((letter) => ({ key: letter, shifted: letter.toUpperCase() }));
const pairs = (plain: string, shifted: string, alt = ''): Key[] =>
  [...plain].map((key, index) => ({ key, shifted: shifted[index], alt: alt[index] === ' ' ? undefined : alt[index] }));

/** Touches de même taille, à la suite. */
const row = (...keys: (Key | string)[]): Key[] =>
  keys.map((key) => (typeof key === 'string' ? { key, label: key.length === 1 ? undefined : key } : key));
const functionKeys = (from: number, gap: number): Key[] =>
  Array.from({ length: 4 }, (_, index) => ({ key: `F${from + index}`, gap: index === 0 ? gap : undefined }));

const FUNCTION_ROW: Key[] = [{ key: 'Escape', label: 'esc' }, ...functionKeys(1, 27), ...functionKeys(5, 15), ...functionKeys(9, 15)];
const BACKSPACE: Key = { key: 'Backspace', label: 'bksp', width: 54 };
const TAB: Key = { key: 'Tab', label: 'tab', width: 39 };
const LOCK: Key = { key: 'CapsLock', label: 'lock', width: 51 };
const ENTER: Key = { key: 'Enter', label: 'ent', width: 54 };
const SHIFT: Key = { key: 'Shift', label: 'shft' };
const WINDOWS: Key = { key: 'Meta', label: 'win' };
const bottomRow = (rightAlt: Key): Key[] => [
  { key: 'Control', label: 'ctrl', width: 39 },
  WINDOWS,
  { key: 'Alt', label: 'alt', width: 39 },
  { key: ' ', label: '', width: 156 },
  { ...rightAlt, width: 39 },
  WINDOWS,
  { key: 'ContextMenu', label: 'menu' },
  { key: 'Control', label: 'ctrl', width: 39 },
];

/** Bloc principal, puis touches de déplacement et pavé numérique, communs à toutes les langues. */
export const LAYOUTS: Record<'fr' | 'en', Key[][]> = {
  fr: [
    FUNCTION_ROW,
    [...pairs('²&é"\'(-è_çà)=', ' 1234567890°+', '  ~#{[|`\\^@]}'), BACKSPACE],
    [TAB, ...letters('azertyuiop'), ...pairs('^$', '¨£', ' ¤'), { key: '*', shifted: 'µ', width: 39 }],
    [LOCK, ...letters('qsdfghjklm'), ...pairs('ù', '%'), ENTER],
    [{ ...SHIFT, width: 36 }, ...pairs('<', '>'), ...letters('wxcvbn'), ...pairs(',;:!', '?./§'), { ...SHIFT, width: 69 }],
    bottomRow({ key: 'AltGraph', label: 'altgr' }),
  ],
  en: [
    FUNCTION_ROW,
    [...pairs('`1234567890-=', '~!@#$%^&*()_+'), BACKSPACE],
    [TAB, ...letters('qwertyuiop'), ...pairs('[]', '{}'), { key: '\\', shifted: '|', width: 39 }],
    [LOCK, ...letters('asdfghjkl'), ...pairs(";'", ':"'), ENTER],
    [{ ...SHIFT, width: 63 }, ...letters('zxcvbnm'), ...pairs(',./', '<>?'), { ...SHIFT, width: 69 }],
    bottomRow({ key: 'Alt', label: 'alt' }),
  ],
};

/** Nombre de touches du clavier dessiné. */
export type KeyCount = 101 | 102 | 106;

const isShift = ({ key }: Key) => key === 'Shift';
const EXTRA_KEY: Key = { key: '<', shifted: '>' };

/**
 * Bloc principal d'un clavier de 101, 102 ou 106 touches : le deuxième a une touche de plus
 * à gauche du bas, le troisième y ajoute celles du japonais autour de la barre d'espace.
 */
export const mainBlock = (language: 'fr' | 'en', count: KeyCount): Key[][] => {
  const rows = LAYOUTS[language];
  const hasExtraKey = rows[4].some(({ key }) => key === '<');
  const letterRow = rows[4].flatMap((key, index): Key[] => {
    if (index === 0 && isShift(key)) return count === 101 ? [{ ...key, width: 63 }] : [{ ...key, width: 36 }, ...(hasExtraKey ? [] : [EXTRA_KEY])];
    return key.key === '<' && count === 101 ? [] : [key];
  });
  const bottom = rows[5].flatMap((key): Key[] =>
    count === 106 && key.key === ' '
      ? [{ key: 'NonConvert', label: '無' }, { ...key, width: 75 }, { key: 'Convert', label: '変' }, { key: 'KanaMode', label: 'カナ' }]
      : [key]
  );
  return [...rows.slice(0, 4), letterRow, bottom];
};

/** « Disposition en bloc » : des touches carrées en colonnes, sans décalage d'une rangée à l'autre. */
export const inBlock = (rows: Key[][]): Key[][] => {
  const columns = Math.max(...rows.map((keys) => keys.length));
  return rows.map((keys) => {
    const squares = keys.map((key): Key => ({ ...key, width: undefined, gap: undefined }));
    // La barre d'espace prend la place qui reste.
    const space = squares.find(({ key }) => key === ' ');
    if (space) space.width = KEY_WIDTH + (columns - keys.length) * (KEY_WIDTH + KEY_GAP);
    return squares;
  });
};

export const NAVIGATION: Key[][] = [
  [{ key: 'PrintScreen', label: 'psc' }, { key: 'ScrollLock', label: 'slk' }, { key: 'Pause', label: 'brk' }],
  [{ key: 'Insert', label: 'ins' }, { key: 'Home', label: 'hm' }, { key: 'PageUp', label: 'pup' }],
  [{ key: 'Delete', label: 'del' }, { key: 'End', label: 'end' }, { key: 'PageDown', label: 'pdn' }],
  [],
  [{ key: 'ArrowUp', label: '↑', gap: 27 }],
  [{ key: 'ArrowLeft', label: '←' }, { key: 'ArrowDown', label: '↓' }, { key: 'ArrowRight', label: '→' }],
];

export const NUMBER_PAD: Key[][] = [
  [],
  row({ key: 'NumLock', label: 'nlk' }, '/', '*', '-'),
  row('7', '8', '9', { key: '+', isTall: true }),
  row('4', '5', '6'),
  row('1', '2', '3', { key: 'Enter', label: 'ent', isTall: true }),
  row({ key: '0', width: 51 }, '.'),
];

/** Largeur d'une touche ordinaire et écart entre deux touches, en pixels. */
export const KEY_WIDTH = 24;
export const KEY_GAP = 3;

export interface Modifiers {
  shift: boolean;
  caps: boolean;
  ctrl: boolean;
  alt: boolean;
  altGr: boolean;
}

/** Caractère que donne une touche avec les touches de contrôle enfoncées. */
export const characterOf = ({ key, shifted, alt }: Key, { shift, caps, altGr }: Modifiers): string => {
  if (altGr) return alt ?? '';
  const isLetter = shifted !== undefined && shifted === key.toUpperCase() && shifted !== key;
  return (isLetter ? shift !== caps : shift) ? shifted ?? key : key;
};

/** Ce que ferait le navigateur d'une vraie frappe : un événement synthétique ne modifie pas le texte. */
const applyDefault = (target: HTMLElement, key: string) => {
  const isField = target.matches('input, textarea, [contenteditable="true"]');
  if (!isField) {
    if ((key === 'Enter' || key === ' ') && target.matches('button, [role="button"]')) target.click();
    return;
  }
  if (key === 'Backspace') document.execCommand('delete');
  else if (key === 'Delete') document.execCommand('forwardDelete');
  else if (key === 'Enter') {
    if (target instanceof HTMLInputElement) target.form?.requestSubmit();
    else document.execCommand(target.isContentEditable ? 'insertParagraph' : 'insertText', false, '\n');
  } else if (key.startsWith('Arrow') || key === 'Home' || key === 'End') moveCaret(target, key);
  else if (key.length === 1) document.execCommand('insertText', false, key);
};

const moveCaret = (target: HTMLElement, key: string) => {
  const isToLineEnd = key === 'Home' || key === 'End';
  const isForward = key === 'ArrowRight' || key === 'ArrowDown' || key === 'End';
  const isVertical = key === 'ArrowUp' || key === 'ArrowDown';
  if (target.isContentEditable) {
    window.getSelection()?.modify('move', isForward ? 'forward' : 'backward', isToLineEnd ? 'lineboundary' : isVertical ? 'line' : 'character');
    return;
  }
  const field = target as HTMLInputElement;
  // Certains champs (nombre, date) n'ont pas de curseur accessible.
  if (field.selectionStart === null || isVertical) return;
  if (isToLineEnd) {
    const { value, selectionStart } = field;
    const end = value.indexOf('\n', selectionStart);
    const edge = isForward ? (end < 0 ? value.length : end) : value.lastIndexOf('\n', selectionStart - 1) + 1;
    field.setSelectionRange(edge, edge);
    return;
  }
  const position = Math.min(field.value.length, Math.max(0, field.selectionStart + (isForward ? 1 : -1)));
  field.setSelectionRange(position, position);
};

/** Frappe une touche dans l'élément qui a le focus. */
export const typeKey = (key: string, { shift, ctrl, alt }: Modifiers): void => {
  const target = (document.activeElement as HTMLElement | null) ?? document.body;
  const init: KeyboardEventInit = { key, shiftKey: shift, ctrlKey: ctrl, altKey: alt, bubbles: true, cancelable: true };
  if (target.dispatchEvent(new KeyboardEvent('keydown', init)) && !ctrl && !alt) applyDefault(target, key);
  target.dispatchEvent(new KeyboardEvent('keyup', init));
};
