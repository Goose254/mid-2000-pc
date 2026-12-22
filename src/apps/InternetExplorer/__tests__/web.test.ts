import { beforeAll, describe, expect, it } from 'vitest';

import i18n from '@/i18n';
import { useFsStore } from '@/common/fs';
import { BLANK_URL, HOME_URL, pathOfUrl, readShortcut, resolveLink, shortcutContent, urlOfInput, urlOfPath } from '../address';
import { favoriteName, listFavorites } from '../favorites';
import { fetchPage, inspectAddress, searchPages } from '../sites';
import { travelReducer } from '../useBrowser';

const pages = import.meta.glob<string>('../pages/*/*.html', { query: '?raw', import: 'default', eager: true });

beforeAll(async () => {
  await i18n.changeLanguage('fr');
});

describe('adresses', () => {
  it('complète ce qui est tapé', () => {
    expect(urlOfInput('')).toBe(BLANK_URL);
    expect(urlOfInput('www.toile2000.pc')).toBe(HOME_URL);
    expect(urlOfInput('C:\\Mes documents\\page.htm')).toBe('file:///C:/Mes%20documents/page.htm');
    expect(urlOfInput('écran bleu')).toBe(`${HOME_URL}recherche?q=%C3%A9cran%20bleu`);
  });

  it('passe d’un chemin à son adresse et retour', () => {
    const path = 'C:\\Mes documents\\100 % #1.htm';
    expect(pathOfUrl(urlOfPath(path))).toBe(path);
    expect(pathOfUrl(HOME_URL)).toBeNull();
  });

  it('suit un lien relatif, du Web ou du disque', () => {
    expect(resolveLink('sujet/2', 'http://www.bidouille.pc/')).toBe('http://www.bidouille.pc/sujet/2');
    expect(pathOfUrl(resolveLink('suite.htm', urlOfPath('C:\\Site\\index.htm')))).toBe('C:\\Site\\suite.htm');
  });

  it('lit un raccourci Internet', () => {
    useFsStore.getState().writeFile('C:\\essai.url', shortcutContent(HOME_URL));
    expect(readShortcut('C:\\essai.url')).toBe(HOME_URL);
    expect(readShortcut('C:\\absent.url')).toBeNull();
  });
});

describe('sites', () => {
  const names = (language: string) =>
    Object.keys(pages)
      .filter((path) => path.includes(`/${language}/`))
      .map((path) => path.split('/').pop())
      .sort();
  const links = (path: string) => [...pages[path].matchAll(/(?:href|action)="([^"]+)"/g)].map(([, url]) => url).filter((url) => !url.startsWith('#'));

  it('existent en français et en anglais, avec les mêmes liens', () => {
    expect(names('en')).toEqual(names('fr'));
    for (const path of Object.keys(pages).filter((key) => key.includes('/fr/'))) {
      expect(links(path.replace('/fr/', '/en/')), path).toEqual(links(path));
    }
  });

  it('n’ont aucun lien mort', async () => {
    for (const url of new Set(Object.keys(pages).flatMap(links))) {
      expect((await inspectAddress(url)).kind, url).not.toBe('unreachable');
    }
  });

  it('se trouvent par leur contenu, sans tenir compte des accents', async () => {
    const found = await searchPages('demineur');
    expect(found.map(({ url }) => url)).toContain('http://www.astuces-xp.pc/');
    expect(await searchPages('zzz')).toEqual([]);
  });

  it('neutralisent ce qui vient de l’utilisateur', async () => {
    const page = await fetchPage(`${HOME_URL}recherche?q=${encodeURIComponent('<b>x</b>')}`);
    expect(page.kind === 'html' && page.html).not.toContain('<b>x</b>');
  });

  it('un même message ne s’inscrit qu’une fois au livre d’or', async () => {
    const url = 'http://membres.toile2000.pc/kevin/?pseudo=Zoé&message=Coucou';
    await fetchPage(url);
    const page = await fetchPage(url);
    expect(page.kind === 'html' && page.html.split('Coucou').length - 1).toBeLessThanOrEqual(1);
  });

  it('un dossier du disque revient à l’Explorateur', async () => {
    expect(await inspectAddress('file:///C:/WINDOWS')).toEqual({ kind: 'folder', path: 'C:\\WINDOWS' });
    expect(await fetchPage('http://www.example.com/')).toEqual({ kind: 'unreachable' });
  });
});

describe('navigation', () => {
  it('suivre un lien efface les pages suivantes', () => {
    let state = travelReducer({ entries: [{ url: 'a', title: 'a' }], index: 0 }, { type: 'visit', url: 'b' });
    state = travelReducer(state, { type: 'visit', url: 'c' });
    state = travelReducer(state, { type: 'travel', steps: -2 });
    expect(state.index).toBe(0);
    state = travelReducer(state, { type: 'visit', url: 'd' });
    expect(state.entries.map(({ url }) => url)).toEqual(['a', 'd']);
    expect(travelReducer(state, { type: 'travel', steps: 5 }).index).toBe(1);
  });
});

describe('favoris', () => {
  it('sont les raccourcis du dossier Favoris', () => {
    expect(listFavorites()).toContainEqual(expect.objectContaining({ name: 'Toile 2000', url: HOME_URL }));
    expect(favoriteName('A/B : "C" ?')).toBe('A B C');
  });
});
