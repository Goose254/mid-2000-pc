/** Ce dont on se sert dans v86, l'émulateur de PC (`programs/kolibrios/v86`), et rien de plus. */

export interface V86Options {
  wasm_fn: (imports: WebAssembly.Imports) => Promise<WebAssembly.Exports>;
  memory_size: number;
  vga_memory_size: number;
  screen: { container: HTMLElement; use_graphical_text: boolean };
  bios: { buffer: ArrayBuffer };
  vga_bios: { buffer: ArrayBuffer };
  fda?: { buffer: ArrayBuffer };
  boot_order: number;
  fastboot: boolean;
  disable_keyboard: boolean;
  disable_mouse: boolean;
  autostart: boolean;
}

export interface FloppyDrive {
  readonly curr_track: number;
  readonly curr_head: number;
}

/** Signaux de la machine, et ce qu'ils portent. */
export interface V86Events {
  'emulator-loaded': undefined;
  /** Le processeur s'arrête pour de bon : l'ordinateur s'est éteint. */
  'cpu-event-halt': undefined;
  /** Largeur, hauteur, et bits par point ; zéro bit : du texte. */
  'screen-set-size': [width: number, height: number, depth: number];
  'screen-put-char': [row: number, column: number, code: number];
}

export interface V86Emulator {
  v86: {
    cpu: {
      reboot_internal: () => void;
      devices: {
        rtc: { rtc_time: number };
        fdc: { drives: FloppyDrive[] };
        /** Vrai une fois que le système écoute la souris. */
        ps2: { enable_mouse_stream: boolean };
      };
    };
    next_tick: (milliseconds: number) => void;
  };
  bus: { send: (name: string, value: unknown) => void };
  speaker_adapter?: { audio_context: AudioContext; mixer: { node_merger: AudioNode } };
  add_listener: <Name extends keyof V86Events>(name: Name, listener: (value: V86Events[Name]) => void) => void;
  run: () => Promise<void>;
  stop: () => Promise<void>;
  destroy: () => Promise<void>;
  read_memory: (address: number, length: number) => Uint8Array;
  write_memory: (bytes: Uint8Array, address: number) => void;
  /** Octets de la disquette, tels qu'ils sont à l'instant. */
  get_disk_fda: () => Uint8Array | null;
  set_fda: (image: { buffer: ArrayBuffer }) => Promise<void>;
  eject_fda: () => void;
}

export type V86Constructor = new (options: V86Options) => V86Emulator;
