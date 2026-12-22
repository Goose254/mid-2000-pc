import { describe, expect, it } from 'vitest';

import { clampThickness, dockAt, focusPoint, lensRect, overlaps, viewOrigin } from '../geometry';

const AREA = { width: 1024, height: 738 };
const SCREEN = { width: 1024, height: 768 };
const FLOATING = { x: 900, y: 700, width: 320, height: 160 };

describe('place de la Loupe', () => {
  it('occupe toute la longueur du bord où elle est ancrée', () => {
    expect(lensRect({ dock: 'top', thickness: 110, floating: FLOATING }, AREA)).toEqual({ x: 0, y: 0, width: 1024, height: 110 });
    expect(lensRect({ dock: 'bottom', thickness: 110, floating: FLOATING }, AREA)).toEqual({ x: 0, y: 628, width: 1024, height: 110 });
    expect(lensRect({ dock: 'right', thickness: 200, floating: FLOATING }, AREA)).toEqual({ x: 824, y: 0, width: 200, height: 738 });
  });

  it('flottante, reste entière à l’écran', () => {
    expect(lensRect({ dock: 'none', thickness: 110, floating: FLOATING }, AREA)).toEqual({ x: 704, y: 578, width: 320, height: 160 });
  });

  it('ne dépasse pas la moitié de l’écran', () => {
    expect(clampThickness(5000, 'top', AREA)).toBe(369);
    expect(clampThickness(1, 'left', AREA)).toBe(32);
  });

  it('s’ancre au bord le plus proche, sinon flotte', () => {
    expect(dockAt({ x: 500, y: 6 }, AREA, 16)).toBe('top');
    expect(dockAt({ x: 1020, y: 300 }, AREA, 16)).toBe('right');
    expect(dockAt({ x: 500, y: 760 }, AREA, 16)).toBe('bottom');
    expect(dockAt({ x: 500, y: 300 }, AREA, 16)).toBe('none');
  });
});

describe('partie montrée', () => {
  const lens = { width: 1016, height: 102 };

  it('centre le point suivi', () => {
    expect(viewOrigin({ x: 500, y: 400 }, 2, lens, SCREEN)).toEqual({ x: 246, y: 375 });
  });

  it('s’arrête aux bords de l’écran', () => {
    expect(viewOrigin({ x: 0, y: 0 }, 4, lens, SCREEN)).toEqual({ x: 0, y: 0 });
    expect(viewOrigin({ x: 1023, y: 767 }, 4, lens, SCREEN)).toEqual({ x: 770, y: 743 });
  });

  it('montre tout l’écran s’il tient dans la Loupe', () => {
    expect(viewOrigin({ x: 10, y: 10 }, 1, { width: 1200, height: 100 }, SCREEN).x).toBe(-88);
  });

  it('suit le milieu d’un contrôle, ou son début s’il est trop grand', () => {
    expect(focusPoint({ x: 100, y: 100, width: 75, height: 23 }, 2, lens)).toEqual({ x: 137.5, y: 111.5 });
    expect(focusPoint({ x: 0, y: 100, width: 900, height: 600 }, 2, lens)).toEqual({ x: 254, y: 125.5 });
  });

  it('reconnaît ce qu’elle montre', () => {
    expect(overlaps({ x: 0, y: 0, width: 10, height: 10 }, { x: 9, y: 9, width: 5, height: 5 })).toBe(true);
    expect(overlaps({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 0, width: 5, height: 5 })).toBe(false);
  });
});
