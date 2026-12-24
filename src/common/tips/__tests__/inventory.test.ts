import { beforeAll, describe, expect, it } from 'vitest';

import i18n from '@/i18n';
import { fetchPage, inspectAddress, PAGES } from '@/apps/InternetExplorer/sites';
import { pickTips, richHtml, TIP_CATEGORIES, TIPS_PAGES } from '@/apps/InternetExplorer/tipsSite';
import { APP_REGISTRY } from '@/apps/registry';
import { BY_PAGE, BY_PROGRAM } from '../detect';
import { Inventory, loadInventory, parseInventory } from '../inventory';
import { useTriedStore } from '../triedStore';

const markdown = import.meta.glob<string>('/A-ESSAYER*.md', { query: '?raw', import: 'default', eager: true });
const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/__tests__/**'], { query: '?raw', import: 'default', eager: true });

let inventory: Inventory;
beforeAll(async () => {
  await i18n.changeLanguage('fr');
  inventory = await loadInventory('fr');
});

const ids = () => inventory.tips.map(({ id }) => id);
const shown = () => new Set(inventory.tips.flatMap(({ shows }) => shows));

/** Astuces citées par les appels à `tried` : `tried(a ? 'x' : 'y')` en cite deux. */
const detected = (): Set<string> => {
  const calls = Object.entries(sources)
    .filter(([path]) => !path.startsWith('/src/common/tips/'))
    .flatMap(([, code]) => [...code.matchAll(/\btried\(([^;\n]*)\)/g)].map(([, argument]) => argument.replace(/^[^?]*\?/, '')));
  return new Set([...calls.flatMap((argument) => [...argument.matchAll(/'([a-z0-9-]+)'/g)].map(([, id]) => id)), ...Object.values(BY_PROGRAM), ...Object.values(BY_PAGE)]);
};

describe('inventaire', () => {
  it('dit la même chose en français et en anglais', async () => {
    const english = await loadInventory('en');
    const outline = ({ categories, tips }: Inventory) => [categories.map(({ id }) => id), tips.map(({ id, category, shows }) => ({ id, category, shows }))];
    expect(outline(english)).toEqual(outline(inventory));
  });

  it('n’a que des fiches complètes', () => {
    for (const [path, text] of Object.entries(markdown)) {
      const { categories, tips } = parseInventory(text);
      expect(tips.length + categories.length, path).toBe(text.match(/^<!-- /gm)?.length);
      expect(new Set(tips.map(({ id }) => id)).size, path).toBe(tips.length);
      for (const { id, title, where, how, what, category } of tips) expect([title, where, how, what, category].every(Boolean), `${path} ${id}`).toBe(true);
    }
  });

  it('a une fiche pour chaque programme', () => {
    const missing = APP_REGISTRY.map(({ id }) => id).filter((id) => !shown().has(id));
    expect(missing).toEqual([]);
  });

  it('a une fiche pour chaque page du Web', () => {
    const missing = Object.keys(PAGES).filter((address) => (address === 'www.astuces-xp.pc/' || !(address in TIPS_PAGES)) && !shown().has(address));
    expect(missing).toEqual([]);
  });

  it('ne montre que ce qui existe', () => {
    const known = new Set([...APP_REGISTRY.map(({ id }) => id), ...Object.keys(PAGES)]);
    expect([...shown()].filter((name) => !known.has(name))).toEqual([]);
  });

  it('sait quand chaque astuce est essayée, et n’en coche aucune qui n’existe pas', () => {
    const found = detected();
    expect(ids().filter((id) => !found.has(id))).toEqual([]);
    expect([...found].filter((id) => !ids().includes(id))).toEqual([]);
  });

  it('ne donne que de bonnes adresses', async () => {
    const addresses = new Set(Object.values(markdown).flatMap((text) => [...text.matchAll(/(?<![\w@.-])(?:[\w-]+\.)+pc(?:\/[\w-]+)*\/?/g)].map(([address]) => address)));
    expect(addresses.size).toBeGreaterThan(5);
    for (const address of addresses) expect((await inspectAddress(`http://${address}`)).kind, address).not.toBe('unreachable');
  });
});

describe('site « Astuces XP »', () => {
  it('a une page par rubrique', () => {
    expect(TIP_CATEGORIES).toEqual(inventory.categories.map(({ id }) => id));
  });

  it.each(['fr', 'en'])('affiche toutes les fiches, sans valeur oubliée (%s)', async (language) => {
    await i18n.changeLanguage(language);
    const { tips } = await loadInventory(language);
    const pages = await Promise.all([...Object.keys(TIPS_PAGES), 'www.astuces-xp.pc/recherche?q=windows', 'www.astuces-xp.pc/recherche?q=zzz'].map((address) => fetchPage(`http://${address}`)));
    const all = pages.map((page) => (page.kind === 'html' ? page.html : '')).join('\n');
    expect(all).not.toMatch(/\{\{|undefined|InternetExplorer:|tips\./);
    for (const { id } of tips) expect(all, id).toContain(`<article id="${id}"`);
    await i18n.changeLanguage('fr');
  });

  it('coche ce qui a été essayé', async () => {
    useTriedStore.getState().change({ tried: { 'winver-proprietaire': 1 } });
    const page = await fetchPage('http://www.astuces-xp.pc/coulisses');
    const html = page.kind === 'html' ? page.html : '';
    expect(html).toContain('<article id="winver-proprietaire" data-tip="winver-proprietaire" data-tried>');
    expect(html).toContain('<b data-count="coulisses">1</b>');
    useTriedStore.getState().change({ tried: {} });
  });

  it('propose des astuces de rubriques différentes, les mêmes pour un même tirage', () => {
    const picked = pickTips(inventory.tips, 'jeudi 0', 3);
    expect(new Set(picked.map(({ category }) => category)).size).toBe(3);
    expect(pickTips(inventory.tips, 'jeudi 0', 3)).toEqual(picked);
    const seeds = Array.from({ length: 20 }, (_, draw) => pickTips(inventory.tips, `jeudi ${draw}`, 3).map(({ id }) => id).join());
    expect(new Set(seeds).size).toBeGreaterThan(15);
    const games = inventory.tips.filter(({ category }) => category === 'jeux');
    expect(pickTips(games, 'jeudi 0', 3)).toHaveLength(3);
    expect(pickTips(games.slice(0, 2), 'jeudi 0', 3)).toHaveLength(2);
  });

  it('met en forme les adresses, les touches et les espaces, et rien d’autre', () => {
    expect(richHtml('Aller sur www.toile2000.pc/recherche : « demineur » (F2, Ctrl+Alt+Suppr)')).toBe(
      'Aller sur <a href="http://www.toile2000.pc/recherche">www.toile2000.pc/recherche</a>&nbsp;: «&nbsp;demineur&nbsp;» (<kbd>F2</kbd>, <kbd>Ctrl+Alt+Suppr</kbd>)'
    );
    expect(richHtml('josette@toile2000.pc <b>')).toBe('josette@toile2000.pc &#60;b&#62;');
  });
});
