import { beforeAll, describe, expect, it } from 'vitest';

import i18n from '@/i18n';
import { ADDS, LOOKS, SKILLS, UPGRADES } from '../engine/catalog';
import { newGame } from '../engine/game';
import { ALL_TROPHIES } from '../engine/trophies';
import { trophyGoal, trophyName, upgradeName, upgradeNote } from '../names';
import { counterText, guestsOf, pageTitle, rankingOf, RIVALS, serverDate, stageOf, tickerOf, windowTitle, writtenTitle } from '../page';
import { gameText, linkOf, quantity } from '../texts';

const page = (changes = {}) => ({ ...newGame(0), title: 'Ma page', ...changes });
const everything = Object.fromEntries(ADDS.map(({ id }) => [id, 50]));
const isWritten = (text: string) => text.length > 0 && !/^HomePage:|\b(add|upgrade|trophy|goal|effect|tier)\.\w|{{|undefined/.test(text);

beforeAll(() => i18n.changeLanguage('fr'));

describe('page perso : ce que voient les visiteurs', () => {
  it('se remplit par étapes', () => {
    expect([{}, { star: 1 }, { star: 9 }, { star: 1, guestbook: 1, midi: 1 }, everything].map((adds) => stageOf(page({ adds })))).toEqual([0, 1, 1, 2, 4]);
  });

  it('écrit son titre comme son époque', () => {
    const adds = { star: 1, guestbook: 1, construction: 1, midi: 1, snow: 1 };
    expect(writtenTitle(page())).toBe('Ma page');
    expect(windowTitle(page({ adds }))).toBe('~*~ MA PAGE ~*~');
    expect(writtenTitle(page({ adds, upgrades: ['title'] }))).toBe('Ma PaGe');
    expect(windowTitle(page({ adds, look: 'web2' }))).toBe('ma page');
    expect(pageTitle({ title: null })).not.toMatch(/{{|HomePage/);
  });

  it('se trompe de siècle comme les serveurs de 1999', () => {
    expect(serverDate(new Date(2026, 11, 24))).toBe('24/12/19126');
    expect(serverDate(new Date(2000, 0, 1))).toBe('01/01/19100');
  });

  it('garde six chiffres au compteur, puis les nomme', () => {
    expect([0, 1234.9, 1e6].map(counterText)).toEqual(['000000', '001234', '1000000']);
    expect(counterText(2e18)).toBe('2\u00a0trillions');
  });

  it('se classe entre celui de devant et celui de derrière', () => {
    expect(rankingOf(5_000).map(({ id }) => id)).toEqual(['bidouille', 'me', 'kevin']);
    expect(rankingOf(0).map(({ rank, id }) => [rank, id])).toEqual([[RIVALS.length, 'julien'], [RIVALS.length + 1, 'me']]);
    expect(rankingOf(1e60).map(({ rank, id }) => [rank, id])).toEqual([[1, 'me'], [2, 'atoms']]);
  });

  it('ne garde que les derniers mots du livre d’or', () => {
    const facts = { game: page({ adds: everything, visits: 2e6, allTime: 2e6 }), season: null };
    expect(guestsOf(facts)).toHaveLength(6);
    expect(guestsOf({ ...facts, game: page() })).toHaveLength(1);
    expect(tickerOf({ ...facts, world: { tips: 3, boosts: 0, isSeason: false } }).every(isWritten)).toBe(true);
  });
});

describe.each(['fr', 'en'])('textes du jeu (%s)', (language) => {
  it('nomme chaque amélioration, compétence, allure et trophée', async () => {
    const before = i18n.language;
    await i18n.changeLanguage(language);
    const texts = [
      ...UPGRADES.flatMap((upgrade) => [upgradeName(upgrade), upgradeNote(upgrade)]),
      ...SKILLS.flatMap(({ id }) => [gameText(`skill.${id}.name`), gameText(`skill.${id}.note`)]),
      ...LOOKS.map((id) => gameText(`look.${id}`)),
      ...ALL_TROPHIES.map(trophyName),
      ...ALL_TROPHIES.filter((id) => /-\d+$/.test(id)).map(trophyGoal),
    ];
    await i18n.changeLanguage(before);
    expect(texts.filter((text) => !isWritten(text))).toEqual([]);
  });
});

describe('nombres dans une phrase', () => {
  it('met « de » après un nom de nombre, en français seulement', async () => {
    const before = i18n.language;
    await i18n.changeLanguage('fr');
    expect([quantity(12), quantity(2.5e6)]).toEqual(['12', '2,5\u00a0millions de']);
    await i18n.changeLanguage('en');
    expect(linkOf('2.5 million')).toBe('');
    await i18n.changeLanguage(before);
  });

  it('s’accorde avec un seul visiteur, une seule astuce', () => {
    expect(gameText('news.away', { count: 1 })).toBe('Pendant votre absence\u00a0: +1 visite.');
    expect(gameText('news.away', { count: 2, visits: '12' })).toBe('Pendant votre absence\u00a0: +12 visites.');
    expect([1, 2].map((count) => gameText('ticker.tips', { count }))).toEqual(['1 ASTUCE ESSAYÉE EN VRAI SUR MON PC', '2 ASTUCES ESSAYÉES EN VRAI SUR MON PC']);
    expect([1, 235].map((count) => gameText('tips.progress', { count, total: 235 }))).toEqual(['1 astuce essayée sur 235', '235 astuces essayées sur 235']);
  });
});
