import { beforeEach, describe, expect, it } from 'vitest';

import { createInitialFs, useFsStore } from '@/common/fs';
import { COLOR_SCHEMES, useDisplayStore } from '@/common/stores/displayStore';
import { useEventLogStore } from '@/common/stores/eventLogStore';
import { archiveFiles, STYLE_ARCHIVES, styleContent, styleOfContent, VISUAL_STYLES } from '../catalog';
import { isPatched, listStyles, patchSignatures, restoreFromDisc, restoreSignatures, startVisualStyles, styleAt } from '../visualStyles';

const THEMES = 'C:\\WINDOWS\\Resources\\Themes';
const fs = () => useFsStore.getState();
const put = (id: string, folder: string, file: string): string => {
  const path = `${THEMES}\\${folder}\\${file}`;
  fs().mkdir(`${THEMES}\\${folder}`, { recursive: true });
  fs().writeFile(path, styleContent(VISUAL_STYLES.find((style) => style.id === id)!));
  return path;
};
const names = () => listStyles().map(({ style }) => style.id);

beforeEach(() => {
  if (fs().exists(THEMES)) fs().deletePermanently(THEMES);
  restoreSignatures();
  startVisualStyles();
  useDisplayStore.getState().change({ scheme: 'blue', styleFile: null });
});

describe('catalogue', () => {
  it('chaque modèle de couleurs ajouté vient d’un style', () => {
    const found = new Set(VISUAL_STYLES.flatMap(({ schemes }) => schemes.map(({ id }) => id)));
    expect([...found].sort()).toEqual(COLOR_SCHEMES.filter((id) => !['blue', 'olive', 'silver'].includes(id)).sort());
  });

  it('un fichier garde le nom de son style et sa vraie taille', () => {
    for (const style of VISUAL_STYLES) expect(styleOfContent(styleContent(style))).toBe(style);
    expect(fs().stat(put('zune', 'Zune', 'Zune.msstyles'))?.size).toBe(1_343_632);
    expect(styleOfContent('autre chose')).toBeUndefined();
  });

  it('chaque archive contient des styles connus', () => {
    for (const archive of Object.values(STYLE_ARCHIVES)) {
      const folders = archiveFiles(archive, null, 0);
      expect(folders).toHaveLength(Object.keys(archive.folders).length);
      for (const folder of folders) expect(folder.type === 'folder' && folder.children[0].name).toMatch(/\.msstyles$/);
    }
  });
});

describe('styles installés', () => {
  it('un disque neuf a déjà les styles officiels', () => {
    const { root } = createInitialFs();
    const windows = root.children.find(({ name }) => name === 'WINDOWS');
    expect(JSON.stringify(windows)).toContain(styleContent(VISUAL_STYLES[0]));
    expect(JSON.stringify(windows)).not.toContain('inspirat');
  });


  it('Windows ne trouve que `Nom\\Nom.msstyles`', () => {
    put('royale', 'Royale', 'Royale.msstyles');
    put('zune', 'Autre nom', 'Zune.msstyles');
    expect(names()).toEqual(['royale']);
  });

  it('un style non signé attend la modification, puis le redémarrage', () => {
    put('inspirat-aqua', 'LunaInsp', 'LunaInsp.msstyles');
    expect(names()).toEqual([]);
    patchSignatures();
    expect(isPatched()).toBe(true);
    expect(names()).toEqual([]);
    startVisualStyles();
    expect(names()).toEqual(['inspirat-aqua']);
  });

  it('au démarrage, un style supprimé ou refusé laisse la place à Luna', () => {
    const { change } = useDisplayStore.getState();
    const royale = put('royale', 'Royale', 'Royale.msstyles');
    change({ scheme: 'royale', styleFile: royale });
    startVisualStyles();
    expect(useDisplayStore.getState().settings.scheme).toBe('royale');
    fs().deletePermanently(royale);
    startVisualStyles();
    expect(useDisplayStore.getState().settings).toMatchObject({ scheme: 'blue', styleFile: null });

    const inspirat = put('inspirat-typha', 'LunaInsp', 'LunaInsp.msstyles');
    expect(styleAt(inspirat)?.style.id).toBe('inspirat-typha');
    change({ scheme: 'inspirat-typha', styleFile: inspirat });
    startVisualStyles();
    expect(useDisplayStore.getState().settings).toMatchObject({ scheme: 'blue', styleFile: null });
  });

  it('sans le CD de Windows, l’original ne revient pas ; avec, si', () => {
    patchSignatures();
    expect(restoreFromDisc()).toBe(false);
    expect(isPatched()).toBe(true);
    const disc = fs().media.find(({ kind }) => kind === 'system')!;
    fs().insertMedium(disc.id);
    expect(restoreFromDisc()).toBe(true);
    expect(isPatched()).toBe(false);
    expect(useEventLogStore.getState().settings.events[0]).toMatchObject({ code: 64002, message: 'fileRestored' });
  });
});
