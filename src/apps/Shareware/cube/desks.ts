/** Quatre bureaux : à qui est chaque fenêtre, et le papier peint de chacun. */
import { flushSync } from 'react-dom';

import { Backdrop, useDisplayStore } from '@/common/stores/displayStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useSharewareStore } from '../settings';
import { DESKS } from './motion';

/** Papiers peints des bureaux que Windows ne connaissait pas. */
const NEW_WALLS = ['autumn', 'azul', 'red-moon-desert', 'tulips'];

const currentWall = (): Backdrop => {
  const { wallpaper, position } = useDisplayStore.getState().settings;
  return { wallpaper, position };
};

export class Desks {
  /** Bureau à l'écran. */
  desk = 0;
  private readonly places = new Map<string, number>();
  private readonly walls: Backdrop[];
  private readonly forget: () => void;
  private isBusy = false;

  /** `onCall` : une fenêtre d'un autre bureau vient d'être demandée. */
  constructor(private readonly onCall: (desk: number) => void) {
    const mine = currentWall();
    const others = NEW_WALLS.filter((id) => id !== mine.wallpaper).map((wallpaper): Backdrop => ({ wallpaper, position: 'stretch' }));
    const saved = useSharewareStore.getState().settings.cubeWalls;
    this.walls = [mine, ...Array.from({ length: DESKS - 1 }, (_, index) => saved[index] ?? others[index])];
    this.follow();
    this.forget = useWindowsStore.subscribe(() => this.follow());
  }

  /** Une fenêtre qui s'ouvre est du bureau où l'on est. */
  private follow(): void {
    if (this.isBusy) return;
    const { windows } = useWindowsStore.getState();
    for (const { id } of windows) if (!this.places.has(id)) this.places.set(id, this.desk);
    for (const id of this.places.keys()) if (!windows.some((window) => window.id === id)) this.places.delete(id);
    const called = windows.find(({ isActive, isElsewhere }) => isActive && isElsewhere);
    if (called) this.onCall(this.places.get(called.id)!);
  }

  deskOf(windowId: string): number | undefined {
    return this.places.get(windowId);
  }

  count(desk: number): number {
    return [...this.places.values()].filter((place) => place === desk).length;
  }

  move(windowId: string, desk: number): void {
    this.places.set(windowId, desk);
  }

  /** Affiche un bureau, tout de suite : sa photo peut être prise à la ligne suivante. */
  show(desk: number): void {
    this.isBusy = true;
    this.keepWall();
    this.desk = desk;
    flushSync(() => {
      useWindowsStore.getState().showOnly((id) => (this.places.get(id) ?? desk) === desk);
      useDisplayStore.setState(({ settings }) => ({ settings: { ...settings, ...this.walls[desk] }, aside: desk === 0 ? null : this.walls[0] }));
    });
    this.isBusy = false;
  }

  /** Le papier peint choisi ici reste à ce bureau. */
  private keepWall(): void {
    const { wallpaper, position } = currentWall();
    const known = this.walls[this.desk];
    if (known.wallpaper === wallpaper && known.position === position) return;
    this.walls[this.desk] = { wallpaper, position };
    if (this.desk > 0) useSharewareStore.getState().change({ cubeWalls: this.walls.slice(1) });
  }

  /** Un seul bureau de nouveau, avec toutes les fenêtres. */
  release(): void {
    this.forget();
    this.places.clear();
    this.show(0);
  }
}
