/** Une séance de KolibriOS : la machine, et le lecteur A: qu'elle partage avec la simulation. */
import { FsMedium, isKolibriDisk, mediumIn, useFsStore } from '@/common/fs';
import { FLOPPY_SECTORS } from '@/common/fs/fat12';
import { tried } from '@/common/tips/triedStore';
import { kolibriImage } from './assets';
import { changedFiles, imageOf, mergeImage, Originals, originalsOf } from './floppy';
import { Machine, MachineEvents } from './machine';

/** Le système a fini d'écrire quand la disquette ne change plus d'une fois sur l'autre. */
const CHECK_EVERY = 1500;

/** Empreinte d'une disquette, le temps de voir si elle a changé. */
const printOf = (image: Uint8Array): number => new Uint32Array(image.buffer, image.byteOffset, image.byteLength >> 2).reduce((sum, word) => (Math.imul(sum, 31) + word) | 0, 7);

export class Session {
  readonly machine: Machine;
  private original: Uint8Array | null = null;
  private originals: Originals = new Map();
  /** Disquette dans le lecteur de la machine, et ce qu'elle portait la dernière fois qu'on l'a gardée. */
  private inserted: { id: string; print: number } | null = null;
  private lastPrint = 0;
  private timer: number | undefined;
  private forgetDrive: (() => void) | undefined;
  private isEnded = false;

  constructor(container: HTMLElement, events: MachineEvents) {
    this.machine = new Machine(container, events);
  }

  /** Charge KolibriOS et démarre ; lève une erreur si ses fichiers n'arrivent pas, ou si sa disquette n'est plus là. */
  async start(): Promise<void> {
    this.original = await kolibriImage();
    this.originals = originalsOf(this.original);
    const medium = mediumIn(useFsStore.getState().media, 'A:');
    if (this.isEnded) return;
    if (!medium || !isKolibriDisk(medium)) throw new Error('Pas de système dans le lecteur A:');
    const image = this.read(medium);
    await this.machine.start(image);
    if (this.isEnded) return;
    this.timer = window.setInterval(() => this.keepWrites(), CHECK_EVERY);
    this.forgetDrive = useFsStore.subscribe(() => this.followDrive());
    // Changée pendant le chargement.
    this.followDrive();
  }

  /** Image d'une disquette ; jamais formatée, ou trop pleine pour en être une, elle est vide. */
  private read(medium: FsMedium): Uint8Array {
    let image: Uint8Array | null = null;
    try {
      image = imageOf(medium, this.original!, this.originals);
    } catch {
      // Trop de noms longs pour sa racine : aucun système ne la lirait.
    }
    image ??= new Uint8Array(FLOPPY_SECTORS * 512);
    this.lastPrint = printOf(image);
    this.inserted = { id: medium.id, print: this.lastPrint };
    return image;
  }

  /** On a sorti la disquette, ou on en a mis une autre : le système continue, il est en mémoire. */
  private followDrive(): void {
    const medium = mediumIn(useFsStore.getState().media, 'A:');
    if (medium?.id === this.inserted?.id) return;
    this.save();
    tried('disquette-en-memoire');
    if (medium) this.machine.insert(this.read(medium));
    else {
      this.inserted = null;
      this.machine.eject();
    }
  }

  private keepWrites(): void {
    const image = this.machine.floppy;
    if (!image || !this.inserted) return;
    const print = printOf(image);
    if (print === this.lastPrint && print !== this.inserted.print) this.save();
    this.lastPrint = print;
  }

  /** Rend à la simulation ce que KolibriOS a écrit sur la disquette. */
  private save(): void {
    const image = this.machine.floppy;
    if (!image || !this.inserted) return;
    const { id, print } = this.inserted;
    const now = printOf(image);
    if (now === print) return;
    this.inserted = { id, print: now };
    const { media, rewriteMedium } = useFsStore.getState();
    const before = media.find((medium) => medium.id === id)?.root;
    if (!before) return;
    const after = mergeImage(before, image, this.originals);
    if (after === before) return;
    rewriteMedium(id, after);
    if (changedFiles(before, after).length > 0) tried('disquette-echange');
  }

  end(): void {
    if (this.isEnded) return;
    this.isEnded = true;
    window.clearInterval(this.timer);
    this.forgetDrive?.();
    this.save();
    this.machine.destroy();
  }
}
