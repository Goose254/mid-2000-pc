/** Dispositions du Clavier visuel, et frappe dans l'élément qui a le focus. */

export interface Key {
  /** Touche au sens de `KeyboardEvent.key`. */
  key: string;
  /** Avec MAJ. */
  shifted?: string;
  /** Avec ALT GR. */
  alt?: string;
  label?: string;
  /** Largeur, en touches. */
  width?: number;
}

const letters = (text: string): Key[] => [...text].map((letter) => ({ key: letter, shifted: letter.toUpperCase() }));
const pairs = (plain: string, shifted: string, alt = ''): Key[] =>
  [...plain].map((key, index) => ({ key, shifted: shifted[index], alt: alt[index] === ' ' ? undefined : alt[index] }));

const FUNCTION_ROW: Key[] = [
  { key: 'Escape', label: 'esc' },
  ...Array.from({ length: 12 }, (_, index) => ({ key: `F${index + 1}` })),
  { key: 'Delete', label: 'del', width: 2 },
];
const BACKSPACE: Key = { key: 'Backspace', label: 'bksp', width: 2 };
const TAB: Key = { key: 'Tab', label: 'tab', width: 1.5 };
const LOCK: Key = { key: 'CapsLock', label: 'lock', width: 1.75 };
const SHIFT: Key = { key: 'Shift', label: 'shft' };
const BOTTOM_ROW: Key[] = [
  { key: 'Control', label: 'ctrl', width: 1.5 },
  { key: 'Alt', label: 'alt', width: 1.5 },
  { key: ' ', label: '', width: 6 },
  { key: 'AltGraph', label: 'alt gr', width: 1.5 },
  { key: 'ArrowUp', label: '↑' },
  { key: 'ArrowDown', label: '↓' },
  { key: 'ArrowLeft', label: '←' },
  { key: 'ArrowRight', label: '→' },
];

export const LAYOUTS: Record<'fr' | 'en', Key[][]> = {
  fr: [
    FUNCTION_ROW,
    [...pairs('²&é"\'(-è_çà)=', ' 1234567890°+', '  ~#{[|`\\^@]}'), BACKSPACE],
    [TAB, ...letters('azertyuiop'), ...pairs('^$', '¨£', ' ¤'), { key: '*', shifted: 'µ', width: 1.5 }],
    [LOCK, ...letters('qsdfghjklm'), ...pairs('ù', '%'), { key: 'Enter', label: 'ent', width: 2.25 }],
    [{ ...SHIFT, width: 1.5 }, ...pairs('<', '>'), ...letters('wxcvbn'), ...pairs(',;:!', '?./§'), { ...SHIFT, width: 2.5 }],
    BOTTOM_ROW,
  ],
  en: [
    FUNCTION_ROW,
    [...pairs('`1234567890-=', '~!@#$%^&*()_+'), BACKSPACE],
    [TAB, ...letters('qwertyuiop'), ...pairs('[]', '{}'), { key: '\\', shifted: '|', width: 1.5 }],
    [LOCK, ...letters('asdfghjkl'), ...pairs(";'", ':"'), { key: 'Enter', label: 'ent', width: 2.25 }],
    [{ ...SHIFT, width: 2 }, ...letters('zxcvbnm'), ...pairs(',./', '<>?'), { ...SHIFT, width: 3 }],
    BOTTOM_ROW,
  ],
};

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
  } else if (key.startsWith('Arrow')) moveCaret(target, key);
  else if (key.length === 1) document.execCommand('insertText', false, key);
};

const moveCaret = (target: HTMLElement, key: string) => {
  const isForward = key === 'ArrowRight' || key === 'ArrowDown';
  const isVertical = key === 'ArrowUp' || key === 'ArrowDown';
  if (target.isContentEditable) {
    window.getSelection()?.modify('move', isForward ? 'forward' : 'backward', isVertical ? 'line' : 'character');
    return;
  }
  const field = target as HTMLInputElement;
  // Certains champs (nombre, date) n'ont pas de curseur accessible.
  if (field.selectionStart === null || isVertical) return;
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
