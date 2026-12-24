import { afterEach, describe, expect, it, vi } from 'vitest';
import { SCHEME_COLORS, useDisplayStore, withScheme } from '../displayStore';

describe('withScheme', () => {
  it('apporte la couleur du Bureau du nouveau modèle', () => {
    expect(withScheme({ scheme: 'blue', color: SCHEME_COLORS.blue }, 'silver')).toEqual({ scheme: 'silver', color: SCHEME_COLORS.silver });
  });

  it("garde la couleur choisie par l'utilisateur", () => {
    expect(withScheme({ scheme: 'blue', color: '#123456' }, 'olive').color).toBe('#123456');
  });
});

describe('papier peint d’un autre bureau du Cube', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    useDisplayStore.setState({ aside: null });
  });

  it('ne remplace jamais, sur le disque, celui de Windows', () => {
    const stored = new Map<string, string>();
    vi.stubGlobal('window', { localStorage: { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => stored.set(key, value) } });
    const own = { wallpaper: 'bliss', position: 'stretch' } as const;
    useDisplayStore.setState(({ settings }) => ({ settings: { ...settings, wallpaper: 'autumn', position: 'tile' }, aside: own }));
    useDisplayStore.getState().change({ screensaverDelay: 3 });
    expect(useDisplayStore.getState().settings.wallpaper).toBe('autumn');
    expect(JSON.parse([...stored.values()][0])).toMatchObject({ ...own, screensaverDelay: 3 });
  });
});
