/**
 * Clavier d'un PC de 1984 : chaque touche envoie son numéro, et celui-ci plus
 * 128 quand on la relâche. KolibriOS la croit américaine. On lui envoie donc la
 * touche américaine qui donne la lettre voulue : sur un clavier français, « a »
 * reste un « a ».
 */

/** Touches à lettres, de gauche à droite ; la seconde version est celle de Maj. */
const ROWS: [first: number, plain: string, shifted: string][] = [
  [0x02, '1234567890-=', '!@#$%^&*()_+'],
  [0x10, 'qwertyuiop[]', 'QWERTYUIOP{}'],
  [0x1e, "asdfghjkl;'`", 'ASDFGHJKL:"~'],
  [0x2b, '\\zxcvbnm,./', '|ZXCVBNM<>?'],
  [0x39, ' ', ''],
];
const LETTERS = new Map<string, { code: number; isShifted: boolean }>(
  ROWS.flatMap(([first, ...versions]) => versions.flatMap((letters, version) => [...letters].map((letter, index) => [letter, { code: first + index, isShifted: version === 1 }] as const)))
);

/** Les touches venues après le premier PC s'annoncent par `E0`. */
const EXTENDED = 0xe000;
const KEYS: Record<string, number> = {
  Escape: 0x01, Backspace: 0x0e, Tab: 0x0f, Enter: 0x1c,
  ...Object.fromEntries(Array.from({ length: 10 }, (_, index) => [`F${index + 1}`, 0x3b + index])),
  ScrollLock: 0x46, F11: 0x57, F12: 0x58,
  Home: EXTENDED | 0x47, ArrowUp: EXTENDED | 0x48, PageUp: EXTENDED | 0x49, ArrowLeft: EXTENDED | 0x4b, ArrowRight: EXTENDED | 0x4d,
  End: EXTENDED | 0x4f, ArrowDown: EXTENDED | 0x50, PageDown: EXTENDED | 0x51, Insert: EXTENDED | 0x52, Delete: EXTENDED | 0x53, ContextMenu: EXTENDED | 0x5d,
};
const MODIFIERS = { ctrl: 0x1d, shift: 0x2a, alt: 0x38 } as const;
type Modifier = keyof typeof MODIFIERS;

export type KeyInput = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'shiftKey' | 'altKey'> & { getModifierState?: (name: string) => boolean };

const letterOf = (key: string) => LETTERS.get(key) ?? LETTERS.get(key.normalize('NFD')[0]);

export class Keyboard {
  private readonly held = { ctrl: false, shift: false, alt: false };
  /** Touche envoyée pour chaque touche réelle encore enfoncée. */
  private readonly down = new Map<string, number>();

  constructor(private readonly send: (code: number) => void) {}

  private emit(code: number, isDown: boolean): void {
    if (code & EXTENDED) this.send(EXTENDED >> 8);
    this.send((code & 0xff) | (isDown ? 0 : 0x80));
  }

  private hold(modifier: Modifier, isDown: boolean): void {
    if (this.held[modifier] === isDown) return;
    this.held[modifier] = isDown;
    this.emit(MODIFIERS[modifier], isDown);
  }

  /** Accorde Ctrl, Alt et Maj à ce que l'évènement en dit ; AltGr n'est ni l'un ni l'autre. */
  private follow(event: KeyInput, isShifted = event.shiftKey): void {
    const isAltGraph = event.getModifierState?.('AltGraph') || event.key === 'AltGraph';
    this.hold('ctrl', event.ctrlKey && !isAltGraph);
    this.hold('alt', event.altKey && !isAltGraph);
    this.hold('shift', isShifted);
  }

  /** Enfonce une touche ; faux si le vieux clavier n'en a pas de semblable. */
  press(event: KeyInput): boolean {
    if (['Control', 'Shift', 'Alt', 'AltGraph'].includes(event.key)) {
      this.follow(event);
      return true;
    }
    const letter = event.key.length === 1 ? letterOf(event.key) : undefined;
    const code = KEYS[event.key] ?? letter?.code;
    if (code === undefined) return false;
    const isShortcut = (event.ctrlKey || event.altKey) && !event.getModifierState?.('AltGraph');
    // Un chiffre demande Maj sur un clavier français, pas sur l'américain. Maj reste ainsi jusqu'à ce que la touche
    // remonte : un programme regarde où elle en est un peu après.
    this.follow(event, letter && !isShortcut ? letter.isShifted : event.shiftKey);
    this.emit(code, true);
    if (event.code) this.down.set(event.code, code);
    // Un bouton à l'écran n'a pas de touche à relâcher.
    else this.emit(code, false);
    return true;
  }

  release(event: KeyInput): void {
    const code = this.down.get(event.code);
    if (code !== undefined) this.emit(code, false);
    this.down.delete(event.code);
    this.follow(event);
  }

  /** La fenêtre n'a plus le clavier : rien ne doit rester enfoncé. */
  releaseAll(): void {
    this.down.forEach((code) => this.emit(code, false));
    this.down.clear();
    (Object.keys(MODIFIERS) as Modifier[]).forEach((modifier) => this.hold(modifier, false));
  }
}
