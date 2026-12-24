import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FILES = ['controls-art.css', 'schemes/olive-art.css', 'schemes/silver-art.css'];

const variables = (file: string): Map<string, string> =>
  new Map(
    [...readFileSync(join(__dirname, '..', file), 'utf8').matchAll(/^\s*--(start-[\w-]+): (.+);\r?$/gm)].map(([, name, value]) => [name, value])
  );

describe('menu Démarrer des trois modèles', () => {
  const [blue, olive, silver] = FILES.map(variables);

  it('chaque modèle a toutes les images', () => {
    expect(blue.size).toBeGreaterThan(0);
    expect([...olive.keys()]).toEqual([...blue.keys()]);
    expect([...silver.keys()]).toEqual([...blue.keys()]);
  });

  it('le cadre et le survol des sous-menus changent avec le modèle', () => {
    for (const name of ['start-group', 'start-group-hot']) {
      expect(new Set([blue, olive, silver].map((scheme) => scheme.get(name))).size, name).toBe(3);
    }
  });
});
