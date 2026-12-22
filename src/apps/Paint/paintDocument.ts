import {
  Bitmap,
  cloneBitmap,
  Color,
  createBitmap,
  cropBitmap,
  getPixel,
  pasteBitmap,
  Point,
  Rect,
  resizeCanvas,
  setPixel,
  Transform,
  transformBitmap,
} from './bitmap';
import { boundsOf, isInsidePolygon } from './shapes';

const MAX_UNDO = 20;

/** Morceau sélectionné. Tant qu'il n'a pas bougé, l'image le contient encore. */
export interface Selection extends Point {
  pixels: Bitmap;
  isFloating: boolean;
}

/** Le Presse-papiers de Paint, commun à toutes ses fenêtres. */
let clipboard: Bitmap | null = null;

/**
 * Image ouverte dans Paint : la feuille, la sélection et l'historique. Les
 * composants s'y abonnent et la redessinent à chaque changement.
 */
export class PaintDocument {
  bitmap: Bitmap;
  selection: Selection | null = null;
  /** Tracé en cours, montré par-dessus la feuille sans y être encore. */
  preview: ((bitmap: Bitmap) => void) | null = null;
  background: Color = [255, 255, 255, 255];
  /** La couleur de fond d'une sélection laisse voir ce qu'il y a dessous. */
  isTransparent = false;
  isModified = false;

  private past: Bitmap[] = [];
  private future: Bitmap[] = [];
  private listeners = new Set<() => void>();
  private version = 0;

  constructor(bitmap: Bitmap) {
    this.bitmap = bitmap;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getVersion = (): number => this.version;

  refresh(): void {
    this.version += 1;
    this.listeners.forEach((listener) => listener());
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  static get hasClipboard(): boolean {
    return clipboard !== null;
  }

  /** Le Presse-papiers déborde de la feuille. */
  outgrows(pixels = clipboard): boolean {
    return pixels !== null && (pixels.width > this.bitmap.width || pixels.height > this.bitmap.height);
  }

  /** Remplace l'image par une autre, sans historique. */
  open(bitmap: Bitmap): void {
    this.bitmap = bitmap;
    this.selection = null;
    this.preview = null;
    this.past = [];
    this.future = [];
    this.isModified = false;
    this.refresh();
  }

  markSaved(): void {
    this.isModified = false;
    this.refresh();
  }

  /** Garde l'état présent pour « Annuler » ; à appeler avant de dessiner sur `bitmap`. */
  remember(): void {
    this.past = [...this.past, this.bitmap].slice(-MAX_UNDO);
    this.future = [];
    this.bitmap = cloneBitmap(this.bitmap);
    this.isModified = true;
  }

  /** Dessine en une fois, avec annulation. */
  draw(paint: (bitmap: Bitmap) => void): void {
    this.deselect();
    this.remember();
    paint(this.bitmap);
    this.preview = null;
    this.refresh();
  }

  undo(): void {
    const previous = this.past[this.past.length - 1];
    if (!previous) return;
    this.past = this.past.slice(0, -1);
    this.future = [...this.future, this.bitmap];
    this.show(previous);
  }

  redo(): void {
    const next = this.future[this.future.length - 1];
    if (!next) return;
    this.future = this.future.slice(0, -1);
    this.past = [...this.past, this.bitmap];
    this.show(next);
  }

  private show(bitmap: Bitmap): void {
    this.bitmap = bitmap;
    this.selection = null;
    this.preview = null;
    this.isModified = true;
    this.refresh();
  }

  // --- Sélection -------------------------------------------------------------

  select({ x, y, width, height }: Rect): void {
    this.deselect();
    const left = Math.max(0, x);
    const top = Math.max(0, y);
    const rect = {
      x: left,
      y: top,
      width: Math.min(this.bitmap.width, x + width) - left,
      height: Math.min(this.bitmap.height, y + height) - top,
    };
    if (rect.width > 0 && rect.height > 0) {
      this.selection = { x: left, y: top, pixels: cropBitmap(this.bitmap, rect), isFloating: false };
    }
    this.refresh();
  }

  /** Sélection à main levée : hors du tracé, les points restent sur la feuille. */
  selectShape(points: Point[]): void {
    this.select(boundsOf(points));
    const { selection } = this;
    if (!selection) return;
    for (let y = 0; y < selection.pixels.height; y += 1) {
      for (let x = 0; x < selection.pixels.width; x += 1) {
        if (!isInsidePolygon(points, selection.x + x, selection.y + y)) setPixel(selection.pixels, x, y, [0, 0, 0, 0]);
      }
    }
    this.refresh();
  }

  selectAll(): void {
    this.select({ x: 0, y: 0, width: this.bitmap.width, height: this.bitmap.height });
  }

  isInSelection({ x, y }: Point): boolean {
    const { selection } = this;
    return (
      selection !== null &&
      x >= selection.x &&
      y >= selection.y &&
      x < selection.x + selection.pixels.width &&
      y < selection.y + selection.pixels.height
    );
  }

  /** Détache la sélection de la feuille, qui montre alors la couleur de fond. */
  private lift(): void {
    const { selection } = this;
    if (!selection || selection.isFloating) return;
    this.remember();
    const { pixels } = selection;
    for (let y = 0; y < pixels.height; y += 1) {
      for (let x = 0; x < pixels.width; x += 1) {
        if (getPixel(pixels, x, y)[3] > 0) setPixel(this.bitmap, selection.x + x, selection.y + y, this.background);
      }
    }
    this.selection = { ...selection, isFloating: true };
  }

  moveSelection({ x, y }: Point): void {
    this.lift();
    if (this.selection) this.selection = { ...this.selection, x, y };
    this.refresh();
  }

  /** Laisse une copie de la sélection à sa place (Ctrl + glisser). */
  stampSelection(): void {
    const { selection } = this;
    if (!selection) return;
    this.remember();
    if (selection.isFloating) this.paste(this.bitmap, selection);
    else this.selection = { ...selection, isFloating: true };
    this.refresh();
  }

  private paste(bitmap: Bitmap, selection: Selection): void {
    pasteBitmap(bitmap, selection.pixels, selection, this.isTransparent ? this.background : undefined);
  }

  /** Pose la sélection sur la feuille et l'abandonne. */
  deselect(): void {
    if (this.selection?.isFloating) {
      const { selection } = this;
      this.bitmap = cloneBitmap(this.bitmap);
      this.paste(this.bitmap, selection);
    }
    this.selection = null;
    this.refresh();
  }

  deleteSelection(): void {
    this.lift();
    this.selection = null;
    this.refresh();
  }

  copySelection(): Bitmap | null {
    if (this.selection) clipboard = this.selection.pixels;
    return clipboard;
  }

  /** Colle en haut à gauche, en agrandissant la feuille si l'image n'y tient pas. */
  pasteImage(pixels = clipboard, at: Point = { x: 0, y: 0 }, canGrow = true): void {
    if (!pixels) return;
    this.deselect();
    this.remember();
    const width = Math.max(this.bitmap.width, pixels.width);
    const height = Math.max(this.bitmap.height, pixels.height);
    if (canGrow && (width > this.bitmap.width || height > this.bitmap.height)) {
      this.bitmap = resizeCanvas(this.bitmap, width, height, this.background);
    }
    this.selection = { ...at, pixels, isFloating: true };
    this.refresh();
  }

  // --- Image entière, ou sélection -------------------------------------------

  /** Transforme la sélection s'il y en a une, sinon toute l'image. */
  apply(change: (bitmap: Bitmap) => Bitmap): void {
    if (this.selection) {
      this.lift();
      this.selection = { ...this.selection, pixels: change(this.selection.pixels) };
    } else {
      this.remember();
      this.bitmap = change(this.bitmap);
    }
    this.refresh();
  }

  transform(transform: Transform): void {
    this.apply((bitmap) => transformBitmap(bitmap, transform));
  }

  resize(width: number, height: number): void {
    this.deselect();
    this.remember();
    this.bitmap = resizeCanvas(this.bitmap, width, height, this.background);
    this.refresh();
  }

  clear(): void {
    this.deselect();
    this.remember();
    this.bitmap = createBitmap(this.bitmap.width, this.bitmap.height, this.background);
    this.refresh();
  }

  /** La feuille telle qu'on la voit : tracé en cours et sélection compris. */
  render(): Bitmap {
    if (!this.preview && !this.selection?.isFloating) return this.bitmap;
    const bitmap = cloneBitmap(this.bitmap);
    if (this.selection?.isFloating) this.paste(bitmap, this.selection);
    this.preview?.(bitmap);
    return bitmap;
  }
}
