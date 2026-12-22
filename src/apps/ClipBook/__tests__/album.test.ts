import { describe, expect, it } from 'vitest';

import { findPage, formatClip, isValidPageName, MAX_PAGES, MAX_SIZE, parseClip, pasteInto, type Content, type Page } from '../album';
import { cascade, resize, tile } from '../mdi';

const text = (value: string): Content => ({ kind: 'text', text: value });

describe('pages de l’Album', () => {
  it('refuse les noms que Windows refuse', () => {
    expect(['Courses', 'Été 2005 (suite)'].every(isValidPageName)).toBe(true);
    expect(['', '  ', 'a=b', 'a,b', 'a\\b'].some(isValidPageName)).toBe(false);
  });

  it('ajoute par ordre alphabétique et remplace la page du même nom', () => {
    let pages: Page[] = [];
    for (const name of ['Zoo', 'Adresse', ' Musique ']) pages = pasteInto(pages, name, text(name))!;
    expect(pages.map(({ name }) => name)).toEqual(['Adresse', 'Musique', 'Zoo']);

    pages = pasteInto(
      pages.map((page) => ({ ...page, isShared: true })),
      'ZOO',
      text('neuf')
    )!;
    expect(pages).toHaveLength(3);
    expect(findPage(pages, 'zoo')).toEqual({ name: 'Zoo', content: text('neuf'), isShared: true });
  });

  it('dit quand l’Album est plein', () => {
    const full: Page[] = Array.from({ length: MAX_PAGES }, (_, index) => ({ name: `p${index}`, content: text(''), isShared: false }));
    expect(pasteInto(full, 'une de trop', text(''))).toBeNull();
    expect(pasteInto(full, 'p3', text('remplacée'))).toHaveLength(MAX_PAGES);
    expect(pasteInto([], 'énorme', text('x'.repeat(MAX_SIZE + 1)))).toBeNull();
  });

  it('relit un fichier .clp', () => {
    const contents: Content[] = [text('Bonjour\nà tous'), { kind: 'image', url: 'data:image/png;base64,AA' }, { kind: 'files', paths: ['C:\\a.txt', 'C:\\b.txt'] }];
    for (const content of contents) {
      const { text: body, image } = formatClip(content);
      expect(parseClip(body, image ?? null)).toEqual(content);
    }
  });
});

describe('fenêtres internes', () => {
  const area = { width: 501, height: 300 };

  it('couvre toute la surface en mosaïque', () => {
    const [left, right] = tile(2, area, 'vertical');
    expect(left.width + right.width).toBe(501);
    expect(right.x).toBe(left.width);
    expect(tile(2, area, 'horizontal').map(({ y, height }) => [y, height])).toEqual([[0, 150], [150, 150]]);
  });

  it('décale en cascade', () => {
    expect(cascade(2, area).map(({ x, y }) => [x, y])).toEqual([[0, 0], [30, 30]]);
  });

  it('garde le bord opposé en place, même à la taille minimale', () => {
    const rect = { x: 100, y: 50, width: 200, height: 100 };
    expect(resize(rect, 'se', 10, 20)).toEqual({ x: 100, y: 50, width: 210, height: 120 });
    const small = resize(rect, 'nw', 500, 500);
    expect([small.x + small.width, small.y + small.height]).toEqual([300, 150]);
  });
});
