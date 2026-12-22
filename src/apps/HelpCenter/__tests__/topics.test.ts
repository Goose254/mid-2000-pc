import { describe, expect, it } from 'vitest';
import { HELP_GROUPS, helpTopics, searchHelp } from '../topics';

const links = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => href);

describe("rubriques d'aide", () => {
  it('sont les mêmes dans les deux langues, liens compris', () => {
    const outline = (language: string) => helpTopics(language).map(({ id, group, html }) => ({ id, group, links: links(html) }));
    expect(outline('en')).toEqual(outline('fr'));
    expect(helpTopics('fr').length).toBeGreaterThan(15);
  });

  it('couvrent tous les thèmes', () => {
    expect(new Set(helpTopics('fr').map(({ group }) => group))).toEqual(new Set(HELP_GROUPS));
  });

  it("se cherchent sans accents, les titres d'abord", () => {
    expect(searchHelp('demineur', 'fr')[0].id).toBe('games');
    expect(searchHelp('recycle bin', 'en').map(({ id }) => id)).toContain('recycle');
    expect(searchHelp('   ', 'fr')).toEqual([]);
    expect(searchHelp('xylophone', 'fr')).toEqual([]);
  });
});
