import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '@/i18n';
import { fetchPage, searchPages } from '@/apps/InternetExplorer/sites';
import { HOME_URL } from '@/apps/InternetExplorer/address';
import { useTriedStore, noteGuest } from '@/common/tips/triedStore';
import { homePageUrl, HOME_PAGE_KEY, mentionsHomePage } from '../address';
import { newGame, QUIET_WORLD, ratesOf, rebuild, welcome } from '../engine/game';

const stored = new Map<string, string>();
const save = (game: object) => stored.set(HOME_PAGE_KEY, JSON.stringify({ ...newGame(0), ...game }));
const portal = async (): Promise<string> => {
  const page = await fetchPage(HOME_URL);
  return page.kind === 'html' ? page.html : '';
};

beforeAll(async () => {
  await i18n.changeLanguage('fr');
});
beforeEach(() => {
  stored.clear();
  vi.stubGlobal('window', {
    ...globalThis.window,
    localStorage: { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => stored.set(key, value), removeItem: (key: string) => stored.delete(key) },
  });
});

describe('page perso, vue d’ailleurs', () => {
  it('le portail l’annonce, puis donne son compteur', async () => {
    expect(await portal()).toContain('Nouveau');
    save({ visits: 2_500_000, title: '<Vince>' });
    const html = await portal();
    expect(html).toContain('2,5');
    expect(html).toContain(homePageUrl());
    expect(html).not.toContain('Le site du jour');
  });

  it('elle devient le site du jour quand on s’est payé la une', async () => {
    save({ visits: 10, title: '<Vince>', adds: { frontpage: 1 } });
    const html = await portal();
    expect(html).toContain('Le site du jour');
    expect(html).toContain('&#60;Vince&#62;');
    expect(html).not.toContain('<Vince>');
  });

  it('ses mots-clés blancs sur blanc la font sortir en premier pour n’importe quoi', async () => {
    const first = async (query: string) => (await searchPages(query))[0]?.url;
    save({ visits: 10 });
    expect(await first('aspirateur')).toBeUndefined();
    expect(await first('crepes')).toBe(homePageUrl());
    save({ visits: 10, adds: { keywords: 1 } });
    expect(await first('aspirateur')).toBe(homePageUrl());
    expect(await first('demineur')).toBe(homePageUrl());
  });

  it('un ami à qui on donne l’adresse vient une fois par version', () => {
    expect(mentionsHomePage(`regarde ${homePageUrl().toUpperCase()} stp`)).toBe(true);
    expect(mentionsHomePage('regarde http://membres.toile2000.pc/kevin/')).toBe(false);
    noteGuest('kevin');
    noteGuest('kevin');
    expect(useTriedStore.getState().settings.guests).toEqual(['kevin']);

    const game = newGame(0);
    const rates = ratesOf(game, QUIET_WORLD, 0);
    const visited = welcome(game, 'kevin', rates)!;
    expect(visited.visits).toBeGreaterThan(0);
    expect(welcome(visited, 'kevin', rates)).toBeNull();
    expect(welcome(rebuild(visited), 'kevin', rates)).not.toBeNull();
  });
});
