/** Ce que se disent un programme (dans son Web Worker) et Windows. */

/** Contrôles, dans l'ordre de `Kind` (`programs/sdk`). */
export const CONTROL_KINDS = ['label', 'button', 'checkbox', 'radio', 'input', 'textarea', 'list', 'combo', 'slider', 'progress', 'group', 'surface'] as const;
export type ControlKind = (typeof CONTROL_KINDS)[number];

export const MESSAGE_ICONS = ['info', 'warning', 'error', 'question'] as const;
export const MESSAGE_BUTTONS = ['ok', 'okCancel', 'yesNo', 'yesNoCancel'] as const;
export type MessageButtons = (typeof MESSAGE_BUTTONS)[number];
export const ANSWERS = ['ok', 'cancel', 'yes', 'no'] as const;
export type Answer = (typeof ANSWERS)[number];

/** Ce que devient un fichier demandé, dans l'ordre de `xp.h`. */
export const IMPORTS = ['cancelled', 'done', 'tooBig', 'failed'] as const;

export type Draw =
  | { op: 'rect'; x: number; y: number; w: number; h: number; color: number }
  | { op: 'line'; x1: number; y1: number; x2: number; y2: number; color: number; width: number }
  | { op: 'ellipse'; x: number; y: number; w: number; h: number; color: number; width: number }
  | { op: 'text'; x: number; y: number; color: number; style: number; text: string }
  | { op: 'pixels'; x: number; y: number; w: number; h: number; data: Uint8ClampedArray };

/** Appel d'un programme à Windows. */
export type Call =
  | { name: 'window'; title: string; width: number; height: number }
  | { name: 'title'; title: string }
  | { name: 'quit' }
  | { name: 'menu'; text: string }
  | { name: 'menuState'; id: number; isEnabled?: boolean; isChecked?: boolean }
  | { name: 'control'; id: number; kind: ControlKind; box: [number, number, number, number]; text: string }
  | { name: 'text'; id: number; text: string }
  | { name: 'items'; id: number; items: string[] }
  | { name: 'value'; id: number; value: number }
  | { name: 'range'; id: number; min: number; max: number }
  | { name: 'state'; id: number; isEnabled?: boolean; isVisible?: boolean }
  | { name: 'focus'; id: number }
  | { name: 'status'; text: string }
  | { name: 'draw'; id: number; draw: Draw }
  | { name: 'message'; id: number; icon: number; buttons: number; text: string }
  | { name: 'chooseFile'; id: number; isSave: boolean; fileName: string; filter: string }
  | { name: 'readFile'; id: number; path: string }
  | { name: 'writeFile'; id: number; path: string; data: Uint8Array }
  | { name: 'deleteFile'; path: string }
  /** Fichier du vrai ordinateur, demandé à l'utilisateur ; `most` octets au plus. */
  | { name: 'importFile'; id: number; extension: string; text: string; most: number }
  | { name: 'restart' }
  | { name: 'setting'; key: string; value: string }
  | { name: 'sound'; icon: number }
  // Jeux.
  | { name: 'gameKeys'; isOn: boolean }
  | { name: 'captureMouse'; id: number; isOn: boolean }
  | { name: 'frame'; id: number; width: number; height: number; data: Uint8ClampedArray }
  | { name: 'fullScreen'; id: number; isOn: boolean }
  /** Son 16 bits, gauche puis droite. */
  | { name: 'audio'; rate: number; data: Int16Array };

/** Numéros des événements, ceux de `dispatch` (`programs/sdk`) et de `xp.h`. */
export const EVENTS = {
  command: 1,
  click: 2,
  change: 3,
  doubleClick: 4,
  timer: 5,
  mouse: 6,
  key: 7,
  answer: 8,
  chosen: 9,
  read: 10,
  written: 11,
  close: 12,
  press: 13,
  release: 14,
  motion: 15,
  imported: 16,
} as const;

/** Ce qui arrive à un programme : jusqu'à quatre nombres, et des octets. */
export interface ProgramEvent {
  kind: keyof typeof EVENTS;
  id?: number;
  b?: number;
  c?: number;
  d?: number;
  data?: string | Uint8Array;
}

export type FaultKind = 'accessViolation' | 'divideByZero' | 'overflow' | 'breakpoint' | 'stackOverflow' | 'missingImport';

/** Plantage : ce que le processeur a refusé, et où dans le fichier. */
export interface Fault {
  kind: FaultKind;
  address: number;
  detail: string;
}

export type ToWorker =
  | { type: 'load'; bytes: Uint8Array; document: string; isFrench: boolean; settings: Record<string, string> }
  | { type: 'event'; seq: number; event: ProgramEvent }
  | { type: 'ping' };

export type FromWorker =
  | { type: 'calls'; calls: Call[] }
  /** L'événement numéro `seq` est traité (0 : le démarrage). */
  | { type: 'done'; seq: number }
  | { type: 'crash'; fault: Fault }
  /** Mémoire en octets, et temps de calcul depuis le départ. */
  | { type: 'pong'; memory: number; busy: number };
