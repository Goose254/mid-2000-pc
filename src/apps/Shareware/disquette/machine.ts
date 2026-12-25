/**
 * Un vrai PC, émulé, qui démarre sur la disquette : écran, souris, clavier,
 * lecteur et haut-parleur sont branchés sur ceux de la simulation.
 */
import { masterVolume, useSoundStore } from '@/common/sound/soundStore';
import { systemDate } from '@/common/utils/systemClock';
import { emulatorParts } from './assets';
import type { FloppyDrive, V86Emulator } from './v86';

/** Bien plus qu'il n'en faut à KolibriOS, et assez peu pour un téléphone. */
const MEMORY = 64 * 1024 ** 2;
const VIDEO_MEMORY = 8 * 1024 ** 2;
/** Au-delà, l'émulateur ne démarrera plus : il n'a pas eu sa mémoire. */
const LONGEST_START_MS = 30_000;
/** Le lecteur de disquettes, et lui seul. */
const FLOPPY_ONLY = 0x001;

/**
 * Où le noyau de cette disquette range la souris : deux nombres de 16 bits, X
 * puis Y. Trouvé en la poussant dans deux coins et en comparant la mémoire. Y
 * écrire pose le pointeur sous la vraie souris, sans la capturer.
 */
const POINTER = 0x4f36a;

/** Titre de KolibriOS sur son écran de démarrage : avant lui, c'est encore le BIOS de l'émulateur. */
const TITLE = { row: 2, column: 2, code: 'K'.charCodeAt(0) };

/** Une face de piste passe sous la tête en vingt-cinq millisecondes : huit fois plus vite qu'en 2005, qui aurait pris une minute. */
const SIDE_MS = 25;
const LONGEST_SEEK_MS = 400;

/** Un programme regarde la souris de temps en temps : un doigt trop bref passerait inaperçu. */
const SHORTEST_CLICK_MS = 90;

export interface MachineEvents {
  /** KolibriOS prend l'écran, d'abord en texte, puis avec son bureau. */
  onScreen: (kind: 'text' | 'desktop') => void;
  onReboot: () => void;
  onPowerOff: () => void;
  /** La tête du lecteur parcourt des pistes, en tant de secondes. */
  onSeek: (tracks: number, seconds: number) => void;
}

export class Machine {
  private emulator: V86Emulator | null = null;
  private volume: GainNode | null = null;
  private readonly forgetVolume: () => void;
  private buttons = [false, false, false];
  private pressedAt = 0;
  private lift: number | undefined;
  private isGraphic = false;
  private isDestroyed = false;
  private side = 0;

  constructor(private readonly container: HTMLElement, private readonly events: MachineEvents) {
    this.forgetVolume = useSoundStore.subscribe(() => this.applyVolume());
  }

  /** Allume, avec cette disquette dans le lecteur ; lève une erreur si la machine ne se monte pas. */
  async start(floppy: Uint8Array): Promise<void> {
    const { V86, bios, vgaBios, wasm } = await emulatorParts();
    if (this.isDestroyed) return;
    let fail: (error: unknown) => void = () => undefined;
    const emulator = new V86({
      wasm_fn: async (imports) => {
        try {
          return (await WebAssembly.instantiate(wasm, imports)).instance.exports;
        } catch (error) {
          fail(error);
          throw error;
        }
      },
      memory_size: MEMORY,
      vga_memory_size: VIDEO_MEMORY,
      screen: { container: this.container, use_graphical_text: true },
      bios: { buffer: bios },
      vga_bios: { buffer: vgaBios },
      fda: { buffer: floppy.slice().buffer },
      boot_order: FLOPPY_ONLY,
      fastboot: true,
      disable_keyboard: true,
      disable_mouse: true,
      autostart: false,
    });
    emulator.add_listener('cpu-event-halt', () => this.events.onPowerOff());
    emulator.add_listener('screen-put-char', ([row, column, code]) => {
      if (row === TITLE.row && column === TITLE.column && code === TITLE.code) this.events.onScreen('text');
    });
    emulator.add_listener('screen-set-size', ([, , depth]) => {
      this.isGraphic = depth > 8;
      if (this.isGraphic) this.events.onScreen('desktop');
    });
    await new Promise<void>((resolve, reject) => {
      fail = reject;
      emulator.add_listener('emulator-loaded', () => resolve());
      window.setTimeout(() => reject(new Error("L'émulateur ne démarre pas")), LONGEST_START_MS);
    });
    if (this.isDestroyed) {
      void emulator.destroy();
      return;
    }
    this.emulator = emulator;
    this.wire(emulator);
    void emulator.run();
  }

  /** Branche ce que l'émulateur laisse de côté : l'heure, le redémarrage, le lecteur, le volume. */
  private wire(emulator: V86Emulator): void {
    const { v86, speaker_adapter: speaker } = emulator;
    const { cpu } = v86;
    const now = systemDate();
    // L'horloge d'un PC donne l'heure locale, sans fuseau.
    cpu.devices.rtc.rtc_time = now.getTime() - now.getTimezoneOffset() * 60_000;
    cpu.reboot_internal = () => {
      void emulator.stop();
      this.events.onReboot();
    };
    const nextTick = v86.next_tick.bind(v86);
    v86.next_tick = (milliseconds) => nextTick(Math.max(milliseconds, this.seek(cpu.devices.fdc.drives[0])));
    if (!speaker) return;
    const { audio_context: audio, mixer } = speaker;
    this.volume = audio.createGain();
    mixer.node_merger.disconnect();
    mixer.node_merger.connect(this.volume).connect(audio.destination);
    this.applyVolume();
  }

  private applyVolume(): void {
    if (this.volume) this.volume.gain.value = masterVolume();
  }

  /** Temps que le lecteur demande depuis la dernière fois, en millisecondes. */
  private seek({ curr_track: track, curr_head: head }: FloppyDrive): number {
    const side = track * 2 + head;
    const distance = Math.abs(side - this.side);
    this.side = side;
    if (distance === 0) return 0;
    const time = Math.min(LONGEST_SEEK_MS, distance * SIDE_MS);
    this.events.onSeek(Math.ceil(distance / 2), time / 1000);
    return time;
  }

  pause(): void {
    void this.emulator?.stop();
  }

  resume(): void {
    void this.emulator?.run();
  }

  /** Une touche du clavier d'un PC, enfoncée ou relâchée. */
  readonly key = (code: number): void => this.emulator?.bus.send('keyboard-code', code);

  /** Le système dessine son propre pointeur, là où on le lui dit. */
  get hasPointer(): boolean {
    return this.isGraphic && Boolean(this.emulator?.v86.cpu.devices.ps2.enable_mouse_stream);
  }

  /** Pose le pointeur ; `x` et `y` vont de 0 à 1. */
  point(x: number, y: number): void {
    const canvas = this.container.querySelector('canvas');
    if (!this.emulator || !this.hasPointer || !canvas) return;
    const { width, height } = canvas;
    const memory = this.emulator.read_memory(POINTER, 4);
    const [currentX, currentY] = [memory[0] | (memory[1] << 8), memory[2] | (memory[3] << 8)];
    // Le noyau n'est pas encore en place : ce n'est pas la souris qu'il y a là.
    if (currentX >= width || currentY >= height) return;
    const [newX, newY] = [Math.min(width - 1, Math.max(0, Math.round(x * width))), Math.min(height - 1, Math.max(0, Math.round(y * height)))];
    this.emulator.write_memory(new Uint8Array([newX & 0xff, newX >> 8, newY & 0xff, newY >> 8]), POINTER);
    // Un paquet sans mouvement : le système redessine le pointeur.
    this.emulator.bus.send('mouse-click', this.buttons);
  }

  /** Bouton de la souris, numéroté comme dans le navigateur. */
  click(button: number, isDown: boolean): void {
    if (button > 2) return;
    const set = () => {
      this.buttons = this.buttons.map((wasDown, index) => (index === button ? isDown : wasDown));
      this.emulator?.bus.send('mouse-click', this.buttons);
    };
    window.clearTimeout(this.lift);
    const since = performance.now() - this.pressedAt;
    if (isDown) this.pressedAt = performance.now();
    if (isDown || since >= SHORTEST_CLICK_MS) set();
    else this.lift = window.setTimeout(set, SHORTEST_CLICK_MS - since);
  }

  /** Molette : -1 vers le bas, 1 vers le haut. */
  wheel(direction: number): void {
    this.emulator?.bus.send('mouse-wheel', [direction, 0]);
  }

  /** Octets de la disquette, avec ce que le système y a écrit. */
  get floppy(): Uint8Array | null {
    return this.emulator?.get_disk_fda() ?? null;
  }

  insert(floppy: Uint8Array): void {
    void this.emulator?.set_fda({ buffer: floppy.slice().buffer });
  }

  eject(): void {
    this.emulator?.eject_fda();
  }

  destroy(): void {
    this.isDestroyed = true;
    this.forgetVolume();
    window.clearTimeout(this.lift);
    void this.emulator?.destroy();
    this.emulator = null;
  }
}
