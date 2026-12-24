import { beforeEach, describe, expect, it } from 'vitest';

import { isSameSize, isSupportedRate, screenModes } from '../screenModes';
import { changeScreen, keepScreen, revertScreen, useScreenStore, useScreenTrialStore } from '../screenStore';
import { placeScreen, toScreen, toView } from '../virtualScreen';

const size = (width: number, height: number) => ({ width, height });

describe('écran agrandi', () => {
  it('garde ses proportions, entre deux bandes noires', () => {
    expect(placeScreen(size(800, 600), size(1600, 900))).toEqual({ scale: 1.5, left: 200, top: 0 });
    expect(placeScreen(size(1600, 1200), size(400, 800))).toEqual({ scale: 0.25, left: 0, top: 250 });
  });

  it('convertit une position dans les deux sens', () => {
    const placement = placeScreen(size(1024, 768), size(1366, 768));
    expect(toScreen(placement, ...toView(placement, 321, 654))).toEqual([321, 654]);
  });
});

describe('résolutions proposées', () => {
  it('rangent celle du navigateur parmi les autres', () => {
    const modes = screenModes(size(1366, 768));
    const index = modes.indexOf(null);
    expect(modes[index - 1]).toEqual(size(1152, 864));
    expect(modes[index + 1]).toEqual(size(1280, 960));
    // Pas deux fois la même.
    expect(screenModes(size(1024, 768)).filter((mode) => isSameSize(mode, size(1024, 768)))).toHaveLength(0);
  });

  it('n’ont les écrans larges qu’avec un pilote récent', () => {
    const hasWide = (isWide: boolean) => screenModes(size(800, 500), isWide).some((mode) => isSameSize(mode, size(1680, 1050)));
    expect(hasWide(false)).toBe(false);
    expect(hasWide(true)).toBe(true);
  });

  it('ne vont pas avec toutes les fréquences', () => {
    expect(isSupportedRate(75)).toBe(true);
    expect(isSupportedRate(120)).toBe(false);
  });
});

describe('changement à l’essai', () => {
  beforeEach(() => {
    revertScreen();
    useScreenStore.getState().change({ size: null, bits: 32, refresh: 60, hidesUnsupported: true });
  });

  it('revient à l’écran d’avant s’il n’est pas confirmé', () => {
    changeScreen({ size: size(800, 600) });
    changeScreen({ bits: 16 });
    revertScreen();
    expect(useScreenStore.getState().settings).toMatchObject({ size: null, bits: 32 });
    expect(useScreenTrialStore.getState().trial).toBeNull();
  });

  it('se garde une fois confirmé', () => {
    changeScreen({ size: size(800, 600) });
    keepScreen();
    revertScreen();
    expect(useScreenStore.getState().settings.size).toEqual(size(800, 600));
  });

  it('ne demande rien quand l’écran ne change pas', () => {
    changeScreen({ hidesUnsupported: false });
    expect(useScreenTrialStore.getState().trial).toBeNull();
  });
});
