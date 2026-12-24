import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { COLOR_SCHEMES } from '@/common/stores/displayStore';

const read = (file: string) => readFileSync(join(__dirname, '..', file), 'utf8');
const names = (css: string) => new Set([...css.matchAll(/^\s*--([\w-]+): /gm)].map(([, name]) => name));

/** Ce que remplit la feuille d'un style : au moins ce que remplit celle de Luna. */
const required = names(read('controls-art.css'));

describe('feuilles des styles visuels', () => {
  const styles = COLOR_SCHEMES.filter((id) => !['blue', 'olive', 'silver'].includes(id));

  it.each(styles)('%s a toutes ses images, et rien de transparent en magenta', (id) => {
    const css = read(`schemes/${id}.css`);
    expect(css).toContain(`[data-color-scheme='${id}']`);
    expect([...required].filter((name) => !names(css).has(name))).toEqual([]);
    expect(css).not.toMatch(/#ff00ff/i);
  });

  it('ce qu’un style est seul à définir est effacé pour les autres', () => {
    const reset = names(read('frames.css'));
    const known = new Set([...required, ...reset]);
    for (const id of styles) expect([...names(read(`schemes/${id}.css`))].filter((name) => !known.has(name)), id).toEqual([]);
  });
});
