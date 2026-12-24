/**
 * Le côté « programme » : charge le module, lui offre les fonctions de Windows
 * (`programs/sdk/src/lib.rs` et `xp.h`) et lui passe les événements. Vit dans le Worker,
 * mais n'en dépend pas : les tests l'emploient directement.
 */
import { Call, CONTROL_KINDS, ControlKind, Draw, EVENTS, Fault, FaultKind, FromWorker, ProgramEvent } from './protocol';
import { radioGroup } from './radioGroup';

interface ProgramExports {
  memory: WebAssembly.Memory;
  xp_inbox: (length: number) => number;
  xp_start: (length: number) => void;
  xp_event: (kind: number, a: number, b: number, c: number, d: number, length: number) => void;
}

/** Un long calcul montre quand même son avancement. */
const FLUSH_MS = 50;

/** Le navigateur ne donne qu'une phrase, différente dans chacun. */
const FAULTS: [RegExp, FaultKind][] = [
  [/divi(de|sion) by zero|integer divide/i, 'divideByZero'],
  [/overflow|unrepresentable|not in range/i, 'overflow'],
  [/out of bounds|out-of-bounds|out of range/i, 'accessViolation'],
];

export const faultOf = (error: unknown): Fault => {
  const { name = '', message = String(error), stack = '' } = error instanceof Error ? error : {};
  const kind =
    name === 'LinkError' || name === 'TypeError' ? 'missingImport'
    : name === 'RangeError' || name === 'InternalError' || /call stack|too much recursion/i.test(message) ? 'stackOverflow'
    : (FAULTS.find(([pattern]) => pattern.test(message))?.[1] ?? 'breakpoint');
  const address = /:0x([0-9a-f]+)/i.exec(stack)?.[1];
  return { kind, address: address ? parseInt(address, 16) : 0, detail: message };
};

export interface LoadOptions {
  bytes: Uint8Array;
  document: string;
  isFrench: boolean;
  settings: Record<string, string>;
}

export class ProgramHost {
  private program: ProgramExports | null = null;
  private calls: Call[] = [];
  private lastFlush = 0;
  private busy = 0;
  private isOver = false;
  private isFrench = true;
  private settings = new Map<string, string>();
  private timers = new Map<number, ReturnType<typeof setInterval>>();
  /** Ce que les contrôles contiennent, pour répondre sans attendre l'écran. */
  private controls = new Map<number, { kind: ControlKind; text: string; value: number }>();

  constructor(private readonly post: (message: FromWorker) => void) {}

  async load({ bytes, document, isFrench, settings }: LoadOptions): Promise<void> {
    this.isFrench = isFrench;
    this.settings = new Map(Object.entries(settings));
    try {
      const { instance } = await WebAssembly.instantiate(bytes, { xp: this.functions() });
      this.program = instance.exports as unknown as ProgramExports;
    } catch (error) {
      this.crash(error);
      return;
    }
    this.run((program) => program.xp_start(this.deliver(document)));
    this.done(0);
  }

  event(seq: number, event: ProgramEvent): void {
    this.dispatch(event);
    this.done(seq);
  }

  ping(): void {
    this.post({ type: 'pong', memory: this.program?.memory.buffer.byteLength ?? 0, busy: this.busy });
  }

  private dispatch({ kind, id = 0, b = 0, c = 0, d = 0, data }: ProgramEvent): void {
    // Ce que l'on vient de taper ou de cocher se lit aussitôt.
    const control = this.controls.get(id);
    if (control && (kind === 'click' || kind === 'change')) {
      if (kind === 'click' && control.kind === 'radio') this.choose(id);
      else control.value = b;
      if (typeof data === 'string') control.text = data;
    }
    this.run((program) => program.xp_event(EVENTS[kind], id, b, c, d, this.deliver(data)));
  }

  /** Dépose un texte ou des octets chez le programme, et rend leur longueur. */
  private deliver(data: string | Uint8Array | undefined): number {
    if (!data || !this.program) return 0;
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    const place = this.program.xp_inbox(bytes.length);
    new Uint8Array(this.program.memory.buffer).set(bytes, place >>> 0);
    return bytes.length;
  }

  private run(action: (program: ProgramExports) => void): void {
    if (!this.program || this.isOver) return;
    const start = performance.now();
    this.lastFlush = start;
    try {
      action(this.program);
    } catch (error) {
      this.crash(error);
    }
    this.busy += performance.now() - start;
    this.flush();
  }

  private done(seq: number): void {
    if (!this.isOver) this.post({ type: 'done', seq });
  }

  private crash(error: unknown): void {
    // Un programme en C s'arrête là où il a demandé à finir.
    if (this.isOver) return;
    this.flush();
    this.stop();
    this.post({ type: 'crash', fault: faultOf(error) });
  }

  private stop(): void {
    this.isOver = true;
    this.timers.forEach((timer) => clearInterval(timer));
    this.timers.clear();
  }

  private flush(): void {
    if (this.calls.length === 0) return;
    this.post({ type: 'calls', calls: this.calls });
    this.calls = [];
  }

  private send(call: Call): void {
    this.calls.push(call);
    const now = performance.now();
    if (now - this.lastFlush < FLUSH_MS) return;
    this.lastFlush = now;
    this.flush();
  }

  private choose(id: number): void {
    const ids = [...this.controls.keys()];
    radioGroup(ids.map((other) => ({ id: other, kind: this.controls.get(other)!.kind })), id).forEach((other) => {
      this.controls.get(other)!.value = other === id ? 1 : 0;
    });
  }

  private functions(): Record<string, (...args: number[]) => number | void> {
    const memory = () => this.program!.memory.buffer as ArrayBuffer;
    const bytes = (at: number, length: number) => new Uint8Array(memory(), at >>> 0, length >>> 0);
    const text = (at: number, length: number) => new TextDecoder().decode(bytes(at, length));
    const draw = (id: number, shape: Draw) => this.send({ name: 'draw', id, draw: shape });
    const flag = (value: number) => (value < 0 ? undefined : value !== 0);
    /** Texte rendu au programme : d'abord sa longueur, puis son contenu. */
    const give = (value: string, into: number, capacity: number) => {
      const encoded = new TextEncoder().encode(value);
      if (capacity > 0) bytes(into, capacity).set(encoded.subarray(0, capacity));
      return encoded.length;
    };

    return {
      window: (title, length, width, height) => this.send({ name: 'window', title: text(title, length), width, height }),
      set_title: (title, length) => this.send({ name: 'title', title: text(title, length) }),
      quit: () => {
        if (this.isOver) return;
        this.send({ name: 'quit' });
        this.stop();
      },
      restart: () => {
        this.send({ name: 'restart' });
        this.stop();
      },
      menu: (at, length) => this.send({ name: 'menu', text: text(at, length) }),
      menu_state: (id, enabled, mark) => this.send({ name: 'menuState', id, isEnabled: flag(enabled), isChecked: flag(mark) }),
      control: (id, kind, x, y, w, h, at, length) => {
        const control = { kind: CONTROL_KINDS[kind], text: text(at, length), value: CONTROL_KINDS[kind] === 'list' ? -1 : 0 };
        this.controls.set(id, control);
        this.send({ name: 'control', id, kind: control.kind, box: [x, y, w, h], text: control.text });
      },
      set_text: (id, at, length) => {
        const control = this.controls.get(id);
        if (control) control.text = text(at, length);
        this.send({ name: 'text', id, text: text(at, length) });
      },
      get_text: (id, into, capacity) => give(this.controls.get(id)?.text ?? '', into, capacity),
      set_items: (id, at, length) => this.send({ name: 'items', id, items: length ? text(at, length).split('\n') : [] }),
      set_value: (id, value) => {
        const control = this.controls.get(id);
        if (control?.kind === 'radio' && value) this.choose(id);
        else if (control) control.value = value;
        this.send({ name: 'value', id, value });
      },
      get_value: (id) => this.controls.get(id)?.value ?? 0,
      set_range: (id, min, max) => this.send({ name: 'range', id, min, max }),
      set_state: (id, enabled, visible) => this.send({ name: 'state', id, isEnabled: flag(enabled), isVisible: flag(visible) }),
      focus: (id) => this.send({ name: 'focus', id }),
      status: (at, length) => this.send({ name: 'status', text: text(at, length) }),
      timer: (id, milliseconds) => {
        clearInterval(this.timers.get(id));
        this.timers.delete(id);
        if (milliseconds > 0) this.timers.set(id, setInterval(() => this.dispatch({ kind: 'timer', id }), Math.max(10, milliseconds)));
      },
      rect: (id, x, y, w, h, color) => draw(id, { op: 'rect', x, y, w, h, color }),
      line: (id, x1, y1, x2, y2, color, width) => draw(id, { op: 'line', x1, y1, x2, y2, color, width }),
      ellipse: (id, x, y, w, h, color, width) => draw(id, { op: 'ellipse', x, y, w, h, color, width }),
      text: (id, x, y, color, style, at, length) => draw(id, { op: 'text', x, y, color, style, text: text(at, length) }),
      pixels: (id, x, y, w, h, at) => {
        if (w > 0 && h > 0) draw(id, { op: 'pixels', x, y, w, h, data: new Uint8ClampedArray(memory().slice(at >>> 0, (at >>> 0) + w * h * 4)) });
      },
      message: (id, icon, buttons, at, length) => this.send({ name: 'message', id, icon, buttons, text: text(at, length) }),
      choose_file: (id, saves, name, nameLength, filter, filterLength) =>
        this.send({ name: 'chooseFile', id, isSave: saves !== 0, fileName: text(name, nameLength), filter: text(filter, filterLength) }),
      read_file: (id, at, length) => this.send({ name: 'readFile', id, path: text(at, length) }),
      write_file: (id, at, length, data, dataLength) =>
        this.send({ name: 'writeFile', id, path: text(at, length), data: bytes(data, dataLength).slice() }),
      delete_file: (at, length) => this.send({ name: 'deleteFile', path: text(at, length) }),
      import_file: (id, extension, extensionLength, at, length, most) =>
        this.send({ name: 'importFile', id, extension: text(extension, extensionLength), text: text(at, length), most }),
      get_setting: (key, length, into, capacity) => give(this.settings.get(text(key, length)) ?? '', into, capacity),
      set_setting: (key, length, value, valueLength) => {
        this.settings.set(text(key, length), text(value, valueLength));
        this.send({ name: 'setting', key: text(key, length), value: text(value, valueLength) });
      },
      sound: (icon) => this.send({ name: 'sound', icon }),
      is_french: () => (this.isFrench ? 1 : 0),
      clock: () => performance.now(),
      random: () => Math.random(),
      game_keys: (on) => this.send({ name: 'gameKeys', isOn: on !== 0 }),
      capture_mouse: (id, on) => this.send({ name: 'captureMouse', id, isOn: on !== 0 }),
      frame: (id, width, height, at) => {
        this.calls.push({ name: 'frame', id, width, height, data: new Uint8ClampedArray(memory().slice(at >>> 0, (at >>> 0) + width * height * 4)) });
        this.flush();
      },
      full_screen: (id, on) => this.send({ name: 'fullScreen', id, isOn: on !== 0 }),
      audio: (rate, frames, at) => this.send({ name: 'audio', rate, data: new Int16Array(memory().slice(at >>> 0, (at >>> 0) + frames * 4)) }),
    };
  }
}
