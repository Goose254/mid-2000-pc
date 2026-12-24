/** Ce que la page montre d'après la partie : des listes et des textes, les dessins sont dans `components/site`. */
import i18n from 'i18next';

import { currentUserName } from './address';
import { AddId, ADDS } from './engine/catalog';
import { countOf, Game } from './engine/game';
import type { HomePageState } from './store';
import { amount, gameText } from './texts';

/** Allure de la page selon le nombre d'ajouts différents : 0 toute blanche, 4 surchargée. */
export const stageOf = (game: Game): number => {
  const kinds = ADDS.filter(({ id }) => countOf(game, id) > 0).length;
  return [1, 3, 5, 10].filter((needed) => kinds >= needed).length;
};

/** Titre de la page : celui qu'on a choisi, ou « Le site de … ». */
export const pageTitle = ({ title }: Pick<Game, 'title'>): string => {
  if (title) return title;
  const user = currentUserName();
  return gameText(/^[aeiouyâàäéèêëîïôöûüœæ]/i.test(user) ? 'siteVowel' : 'site', { user });
};

const alternate = (text: string): string => {
  let isUpper = true;
  return [...text].map((letter) => {
    if (letter.toLowerCase() === letter.toUpperCase()) return letter;
    isUpper = !isUpper;
    return isUpper ? letter.toLowerCase() : letter.toUpperCase();
  }).join('');
};

/** Titre tel que la page l'écrit : il gagne des majuscules avec le reste. */
export const writtenTitle = (game: Game): string => {
  const title = pageTitle(game);
  if (game.look === 'web2') return title.toLowerCase();
  if (game.upgrades.includes('title')) return alternate(title);
  return game.look === 'personal' && stageOf(game) >= 3 ? title.toLocaleUpperCase(i18n.language) : title;
};

/** Titre de la fenêtre. */
export const windowTitle = (game: Game): string =>
  game.look === 'personal' && stageOf(game) >= 3 ? `~*~ ${writtenTitle(game)} ~*~` : writtenTitle(game);

/** Date d'un serveur qui compte les années depuis 1900 et colle « 19 » devant. */
export const serverDate = (date: Date): string => {
  const day = new Intl.DateTimeFormat(i18n.language, { day: '2-digit', month: '2-digit' }).format(date);
  return `${day}/19${date.getFullYear() - 1900}`;
};

/** Le compteur a six chiffres au moins et quinze au plus. */
export const counterText = (visits: number): string => (visits < 1e15 ? String(Math.floor(visits)).padStart(6, '0') : amount(visits));

/** Classes des paliers atteints : chacun ajoute un effet aux précédents. */
export const tierClasses = (tier: number): string => Array.from({ length: tier }, (_, index) => `t${index + 1}`).join(' ');

/** Sites à dépasser, puis tout le reste. */
export const RIVALS = [
  ['julien', 812], ['sophie', 2_087], ['kevin', 4_144], ['bidouille', 96_418], ['try', 731_204], ['toile', 88e6], ['minitel', 2.3e9], ['television', 41e9],
  ['internet', 9e12], ['ants', 2e16], ['sand', 7.5e18], ['stars', 2e23], ['drops', 2.7e25], ['bacteria', 5e30], ['atoms', 1.3e50],
] as const;

export interface Row {
  rank: number;
  id: (typeof RIVALS)[number][0] | 'me';
  visits: number;
}

/** Celui de devant, la page, celui de derrière. */
export const rankingOf = (visits: number): Row[] => {
  const behind = RIVALS.filter(([, count]) => count < visits).length;
  const rows: (Row | false)[] = [
    behind < RIVALS.length && { rank: RIVALS.length - behind, id: RIVALS[behind][0], visits: RIVALS[behind][1] },
    { rank: RIVALS.length - behind + 1, id: 'me', visits },
    behind > 0 && { rank: RIVALS.length - behind + 2, id: RIVALS[behind - 1][0], visits: RIVALS[behind - 1][1] },
  ];
  return rows.filter((row): row is Row => row !== false);
};

type Facts = Pick<HomePageState, 'game' | 'season'>;
const has = (id: AddId, count = 1) => ({ game }: Facts): boolean => countOf(game, id) >= count;

/** Messages du livre d'or, du plus ancien au plus récent, et ce qui les a fait écrire. */
const GUESTS: [id: string, isThere: (facts: Facts) => boolean][] = [
  ['kevin1', () => true],
  ['josette1', has('guestbook', 2)],
  ['star', has('star', 5)],
  ['sophie1', has('guestbook', 3)],
  ['construction', has('construction')],
  ['kevin2', has('guestbook', 5)],
  ['midi', has('midi')],
  ['snow', has('snow')],
  ['stars', has('star', 25)],
  ['julien1', has('guestbook', 10)],
  ['midis', has('midi', 10)],
  ['popup', ({ game }) => game.popups > 0],
  ['kevinPassed', ({ game }) => game.allTime > 4_144 && game.visits > 4_144],
  ['snows', has('snow', 15)],
  ['glitter', has('glitter')],
  ['poll', has('poll')],
  ['banners', has('banners')],
  ['ring', has('ring')],
  ['fooled', ({ game }) => game.fooled > 0],
  ['million', ({ game }) => game.visits >= 1e6],
  ['keywords', has('keywords')],
  ['keywordss', has('keywords', 10)],
  ['forum', has('forum')],
  ['lab', has('lab')],
  ['labs', has('lab', 14)],
  ['frontpage', has('frontpage')],
  ['garage', has('garage')],
  ['garages', has('garage', 10)],
  ['cable', has('cable')],
  ['satellite', has('satellite')],
  ['y2k', has('y2k')],
  ['internet2', has('internet2')],
  ['rebuilt', ({ game }) => game.rebuilds > 0 && game.visits < 1e5],
  ['flash', ({ game }) => game.look === 'flash'],
  ['cheat', ({ game }) => game.hasCheated],
  ['christmas', ({ season }) => season === 'christmas'],
];

/** Derniers messages du livre d'or, le plus récent en tête. */
export const guestsOf = (facts: Facts): { id: string; who: string; text: string }[] => {
  const shown = Math.min(6, 2 + countOf(facts.game, 'guestbook'));
  const values = { user: currentUserName() };
  return GUESTS.filter(([, isThere]) => isThere(facts))
    .slice(-shown)
    .reverse()
    .map(([id]) => ({ id, who: gameText(`guest.${id}.who`, values), text: gameText(`guest.${id}.text`, values) }));
};

const BULLETINS: AddId[] = ['star', 'guestbook', 'construction', 'snow', 'poll', 'ring', 'keywords', 'lab', 'garage', 'cable', 'satellite', 'y2k', 'internet2'];

/** Bandeau défilant : la saison, l'essentiel, puis les dernières nouvelles. */
export const tickerOf = ({ game, season, world }: Facts & Pick<HomePageState, 'world'>): string[] => {
  const lines = [
    ...BULLETINS.filter((id) => countOf(game, id) > 0),
    ...(countOf(game, 'midi') > 0 ? ['sound'] : []),
    ...(game.visits > 4_144 ? ['kevin', 'sister'] : []),
    ...(game.visits >= 1e6 ? ['josette'] : []),
  ].slice(-5);
  return [
    ...(season && season !== 'y2k' ? [gameText(`ticker.${season}`)] : []),
    ...(world.tips > 0 ? [gameText('ticker.tips', { count: world.tips })] : []),
    gameText('ticker.best'),
    ...lines.map((id) => gameText(`ticker.${id}`)),
  ];
};

/** Sites vers lesquels la page fait des liens. */
export const LINKS = {
  toile: 'http://www.toile2000.pc/',
  kevin: 'http://membres.toile2000.pc/kevin/',
  bidouille: 'http://www.bidouille.pc/',
  tips: 'http://www.astuces-xp.pc/',
  try: 'http://www.essayez-moi.pc/',
  drivers: 'http://www.pilotes.pc/',
  styles: 'http://www.habillage-xp.pc/',
  downloads: 'http://www.telecharge.pc/',
} as const;
