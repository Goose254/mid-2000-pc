import { create } from 'zustand';

import { tried } from '@/common/tips/triedStore';
import { getWorkArea } from '@/common/utils/workArea';
import { Coffee } from './coffee';
import { Floater } from './floater';
import { PlaceId, PLACES, pullOf } from './places';
import { landing, liftOff, pour, slurp, thud } from './sounds';

/** Une tasse, en rayon de goutte. */
const CUP = 36;
/** À la souris comme au doigt, une petite goutte s'attrape sans viser. */
const MOUTH = 8;
/** Devant les fenêtres et la barre des tâches, comme Pixel. */
const FRONT = 12000;
const areaOf = (radius: number): number => Math.PI * radius ** 2;

interface FlightState {
  place: PlaceId;
  /** Part de café qui reste à boire ; `null` tant qu'on n'en a pas versé. */
  coffee: number | null;
}

/** Un vol, du décollage à l'atterrissage : ce qui flotte, le café renversé et les bruits. */
export class Flight {
  readonly useState = create<FlightState>(() => ({ place: 'station', coffee: null }));
  private readonly canvas = document.createElement('canvas');
  private readonly floater: Floater;
  private poured = 0;

  constructor() {
    const { canvas } = this;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = `position:fixed;inset:0;width:100%;height:100%;z-index:${FRONT};pointer-events:none`;
    document.querySelector('[data-desktop]')?.append(canvas);
    window.addEventListener('resize', this.fit);
    this.fit();
    const context = canvas.getContext('2d');
    const painter = new Coffee();
    this.floater = new Floater(
      (step, bumps) => {
        thud(bumps, performance.now() / 1000);
        if (context) painter.draw(context, this.floater.world, step);
      },
      (at) => this.drink(at)
    );
    liftOff();
  }

  go(place: PlaceId): void {
    const { gravity } = PLACES.find(({ id }) => id === place)!;
    this.floater.world.gravity = pullOf(gravity);
    this.useState.setState({ place });
    if (gravity !== 0) tried('apesanteur-planetes');
  }

  /** Une tasse arrive par un côté de l'écran. */
  spill(): void {
    const { width, height } = getWorkArea();
    const way = Math.random() < 0.5 ? 1 : -1;
    this.floater.world.spill(way > 0 ? 60 : width - 60, height * (0.25 + Math.random() * 0.3), way * (150 + Math.random() * 90), (Math.random() - 0.5) * 90, CUP);
    this.poured += areaOf(CUP);
    this.measure();
    pour();
  }

  stop(): void {
    window.removeEventListener('resize', this.fit);
    this.floater.stop();
    this.canvas.remove();
    landing();
  }

  /** Une goutte sous la souris se boit. */
  private drink({ x, y }: { x: number; y: number }): boolean {
    const { world } = this.floater;
    const drop = world.drops.find((each) => Math.hypot(each.x - x, each.y - y) < each.halfWidth + MOUTH);
    if (!drop) return false;
    world.remove(drop.id);
    slurp();
    if (this.measure() === 0) {
      this.poured = 0;
      tried('apesanteur-cafe');
    }
    return true;
  }

  private measure(): number {
    const coffee = this.floater.world.drops.reduce((sum, { halfWidth }) => sum + areaOf(halfWidth), 0) / this.poured;
    this.useState.setState({ coffee });
    return coffee;
  }

  private readonly fit = (): void => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(window.innerWidth * ratio);
    this.canvas.height = Math.round(window.innerHeight * ratio);
  };
}
