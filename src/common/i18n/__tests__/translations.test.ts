import { describe, expect, it } from 'vitest';

type Tree = { [key: string]: string | Tree };

const files = import.meta.glob<Tree>(['/src/**/i18n/**/*.json', '/src/**/texts/*.json'], { eager: true, import: 'default' });

const flatten = (tree: Tree, prefix = ''): Record<string, string> =>
  Object.entries(tree).reduce<Record<string, string>>(
    (flat, [key, value]) =>
      typeof value === 'string' ? { ...flat, [prefix + key]: value } : { ...flat, ...flatten(value, `${prefix}${key}.`) },
    {}
  );

const variables = (text: string) => (text.match(/{{\w+/g) ?? []).sort();

const frenchFiles = Object.keys(files).filter((path) => path.endsWith('/fr.json'));

describe.each(frenchFiles)('%s', (path) => {
  const english = files[path.replace('/fr/fr.json', '/en/en.json').replace(/\/fr\.json$/, '/en.json')];
  const fr = flatten(files[path]);
  const en = flatten(english ?? {});

  it('a les mêmes clés que sa version anglaise', () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  });

  it('emploie les mêmes variables que sa version anglaise', () => {
    for (const key of Object.keys(fr)) {
      // « Un programme » peut se passer du nombre.
      if (!key.endsWith('_one')) expect([key, variables(fr[key])]).toEqual([key, variables(en[key] ?? '')]);
    }
  });
});
