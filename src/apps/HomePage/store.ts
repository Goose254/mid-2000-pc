/** La partie en cours. Elle avance tant qu'une fenêtre montre la page, et un peu quand aucune ne la montre. */
import i18n from 'i18next';
import { create } from 'zustand';

import { findTip } from '@/common/tips/inventory';
import { hearFrom } from '@/apps/Messenger/messengerStore';
import { lastTried, tried, useTriedStore } from '@/common/tips/triedStore';
import { useFsStore } from '@/common/fs';
import { readStored, writeStored } from '@/common/utils/storage';
import { systemDate } from '@/common/utils/systemClock';
import { HOME_PAGE_KEY } from './address';
import { addedByHand, resumeCounter, writeCounter } from './counterFile';
import { award as awardTrophies, Deed, earnedTrophies } from './engine/trophies';
import { click, closedShare, gain, Game, newGame, parseGame, pass, Rates, ratesOf, tipGift, welcome, World } from './engine/game';
import { answerPopup, drawPopup, nextWait, Outcome, PopupKind, seeThroughAlert } from './engine/popups';
import { gameText, quantity } from './texts';
import { addName, trophyName } from './names';
import { Weather, weatherOf } from './world';

/** Durée d'un pas, en millisecondes. */
const STEP = 100;
const SAVE_EVERY = 10_000;
const COUNTER_EVERY = 30_000;
/** Secondes au-delà desquelles l'ordinateur dormait : la page a continué sans son auteur. */
const ASLEEP = 120;
/** Première annonce : une minute après la centième visite. */
const POPUP_VISITS = 100;
const FIRST_POPUP = 60;
const NEWS_LIFE = 9_000;

export interface News {
  id: number;
  text: string;
  until: number;
}

export interface HomePageState extends Weather {
  game: Game;
  rates: Rates;
  news: News[];
  /** Annonce que la page veut montrer. */
  due: PopupKind | null;
  /** Fenêtres qui montrent la page ; la première s'occupe des annonces. */
  views: string[];
}

const start = (game: Game, now: number): Pick<HomePageState, 'game' | 'rates' | 'world' | 'boosts' | 'season'> => {
  const weather = weatherOf(game, now);
  return { game, ...weather, rates: ratesOf(game, weather.world, now) };
};

export const useHomePageStore = create<HomePageState>(() => ({
  ...start(parseGame(readStored(HOME_PAGE_KEY), Date.now()) ?? newGame(Date.now()), Date.now()),
  news: [],
  due: null,
  views: [],
}));

const { getState, setState } = useHomePageStore;

const show = (game: Game): void => {
  const { world } = getState();
  setState({ game, rates: ratesOf(game, world, Date.now()) });
};

let lastNews = 0;
export const announce = (text: string): void => {
  const now = Date.now();
  setState(({ news }) => ({ news: [...news.filter(({ until }) => until > now), { id: ++lastNews, text, until: now + NEWS_LIFE }].slice(-3) }));
};

export const saveGame = (): void => {
  const game = { ...getState().game, savedAt: Date.now() };
  setState({ game });
  writeStored(HOME_PAGE_KEY, game);
};

/** Applique un achat ou un geste ; `false` s'il était impossible. */
export const change = (update: (game: Game, world: World, now: number) => Game | null): boolean => {
  const { game, world } = getState();
  const next = update(game, world, Date.now());
  if (!next) return false;
  show(next);
  return true;
};

const announceTrophies = (ids: string[]): void => {
  ids.forEach((id) => GOSSIP[id] && hearFrom(...GOSSIP[id]));
  if (ids.length > 3) announce(gameText('news.trophies', { count: ids.length }));
  else ids.forEach((id) => announce(gameText('news.trophy', { name: trophyName(id) })));
};

/** Trophée d'un geste : voter, déranger le requin... */
export const reward = (deed: Deed): void => {
  const { game, news } = awardTrophies(getState().game, [deed]);
  if (news.length === 0) return;
  show(game);
  announceTrophies(news);
};

/** « Actualiser » : une visite de plus, au moins. Rend ce que le clic a rapporté. */
export const refreshPage = (): number => {
  const { game, world, rates } = getState();
  show(click(game, world, Date.now()));
  return rates.perClick;
};

/** Sans fenêtre qui montre la page, rien d'autre ne l'enregistrera. */
const settle = ({ game, visits }: Outcome, key: string): void => {
  show(game);
  announce(gameText(key, { visits: quantity(visits ?? 0) }));
  if (getState().views.length === 0) saveGame();
};

/** Publicité cliquée : ce qu'elle apporte, et la ligne qui le dit. */
export const answerAd = (kind: PopupKind, link: number): void => {
  tried(kind === 'alert' ? 'page-perso-fausse-alerte' : 'page-perso-pop-ups');
  const { game, rates } = getState();
  const outcome = answerPopup(game, kind, rates, Date.now(), Math.random(), link);
  const { effect } = outcome;
  if (!effect) {
    settle(outcome, 'news.visits');
    return;
  }
  const values = { factor: Math.round(effect.factor * 10) / 10, seconds: Math.round((effect.until - effect.from) / 1000), add: effect.add ? addName(effect.add) : '' };
  show(outcome.game);
  announce(gameText(`news.${effect.type}`, values));
  if (getState().views.length === 0) saveGame();
};

/** Fausse alerte refermée par la vraie croix. */
export const dismissAlert = (): void => {
  const { game, rates } = getState();
  settle(seeThroughAlert(game, rates), 'news.seen');
};

/** La publicité attendue passe à la fenêtre qui l'ouvrira. */
export const takeDue = (): void => setState({ due: null });

export const eraseGame = (): void => {
  show(newGame(Date.now()));
  setState({ news: [], due: null });
  resumeCounter(0);
  saveGame();
  writeCounter(0);
};

/** Chaque astuce essayée depuis la dernière fois amène ses visiteurs. */
const publishTips = (): void => {
  const { game, rates, world } = getState();
  const count = world.tips - game.published;
  if (count === 0) return;
  // Un inventaire réinitialisé en a moins qu'avant : la page repart de là.
  const visits = tipGift(rates) * Math.max(0, count);
  show({ ...gain(game, visits), published: world.tips });
  if (count < 0) return;
  const title = count === 1 ? findTip(lastTried()[0])?.title : undefined;
  announce(title ? gameText('news.tip', { title, visits: quantity(visits) }) : gameText('news.tips', { count, visits: quantity(visits) }));
};

/** Les amis à qui l'adresse a été donnée, par Messenger ou par courrier. */
const welcomeGuests = (): void => {
  const { guests } = useTriedStore.getState().settings;
  if (guests.length === 0) return;
  useTriedStore.getState().change({ guests: [] });
  for (const friend of guests) {
    const { game, rates } = getState();
    const next = welcome(game, friend, rates);
    if (!next) continue;
    show(next);
    announce(gameText('news.link', { friend: i18n.t(`contacts.${friend}`), visits: quantity(tipGift(rates)) }));
    reward('link');
    tried('page-perso-amis');
  }
};

/** Ce dont les amis parlent d'eux-mêmes dans Messenger, au moment d'un trophée. */
const GOSSIP: Partial<Record<string, Parameters<typeof hearFrom>>> = {
  'visits-3': ['kevin', 'overtaken'],
  'visits-6': ['josette', 'million'],
  'visits-9': ['julien', 'everyone'],
  'rebuilds-0': ['sophie', 'rebuilt'],
};

const believeCounter = (): void => {
  const { game } = getState();
  const visits = addedByHand(game.visits);
  if (visits === 0) return;
  show({ ...gain(game, visits), hasCheated: true });
  announce(gameText('news.cheat'));
  reward('cheat');
  tried('page-perso-compteur');
};

const checkTrophies = (): void => {
  const { game, world, rates, season, boosts } = getState();
  const deeds: Deed[] = [];
  if (season) {
    deeds.push(`season-${season}`);
    tried('page-perso-saison');
  }
  if (boosts.some(({ id }) => id !== 'start' && id !== 'tasks')) tried('page-perso-coup-de-pouce');
  if (boosts.some(({ id }) => id === 'home')) deeds.push('homepage');
  const hour = systemDate().getHours();
  if (hour >= 2 && hour < 5) deeds.push('late');
  const { game: next, news } = awardTrophies(game, [...earnedTrophies(game, world, rates.usual), ...deeds]);
  if (news.length === 0) return;
  show(next);
  announceTrophies(news);
};

const comeBack = (seconds: number): void => {
  const { game, rates } = getState();
  const visits = Math.floor(rates.usual * closedShare(game) * seconds);
  if (visits < 1) return;
  show(gain(game, visits));
  if (seconds >= 60) announce(gameText('news.away', { count: Math.min(visits, 2), visits: quantity(visits) }));
};

let timer: number | undefined;
let last = 0;
let wait = FIRST_POPUP;
const nextTime = { save: 0, counter: 0, trophies: 0 };

const isDue = (what: keyof typeof nextTime, now: number, every: number): boolean => {
  if (now < nextTime[what]) return false;
  nextTime[what] = now + every;
  return true;
};

const step = (): void => {
  const now = Date.now();
  // Une horloge reculée ne reprend pas de visites.
  const seconds = Math.max(0, now - last) / 1000;
  last = now;
  const weather = weatherOf(getState().game, now);
  setState((state) => ({ ...weather, rates: ratesOf(state.game, weather.world, now), news: state.news.some(({ until }) => until <= now) ? state.news.filter(({ until }) => until > now) : state.news }));
  if (seconds > ASLEEP) comeBack(seconds);
  else show(pass(getState().game, weather.world, now, seconds));

  publishTips();
  welcomeGuests();
  if (isDue('trophies', now, 1000)) checkTrophies();
  // Derrière l'écran de veille, personne ne la verrait passer.
  const isWatched = !weather.boosts.some(({ id }) => id === 'saver');
  if (getState().game.visits >= POPUP_VISITS && isWatched && (wait -= Math.min(seconds, ASLEEP)) <= 0) {
    const { game } = getState();
    wait = nextWait(game, Math.random());
    setState({ due: drawPopup(game, Math.random()) });
  }
  if (isDue('save', now, SAVE_EVERY)) saveGame();
  if (isDue('counter', now, COUNTER_EVERY)) writeCounter(getState().game.visits);
};

let stopWatching: (() => void) | undefined;

/** Une fenêtre montre la page : le jeu avance tant que `closePage` n'est pas venu pour la dernière. */
export const openPage = (view: string): void => {
  const { views, game } = getState();
  setState({ views: [...views, view] });
  if (views.length > 0) return;
  const now = Date.now();
  last = now;
  nextTime.save = now + SAVE_EVERY;
  nextTime.counter = now + COUNTER_EVERY;
  resumeCounter(game.visits);
  setState(start(game, now));
  comeBack((now - game.savedAt) / 1000);
  believeCounter();
  writeCounter(getState().game.visits);
  // Le fichier du compteur changé pendant que la page est ouverte.
  stopWatching = useFsStore.subscribe((state, previous) => {
    if (state.root !== previous.root) believeCounter();
  });
  timer = window.setInterval(step, STEP);
  window.addEventListener('pagehide', saveGame);
};

export const closePage = (view: string): void => {
  setState(({ views }) => ({ views: views.filter((id) => id !== view) }));
  if (getState().views.length > 0) return;
  window.clearInterval(timer);
  window.removeEventListener('pagehide', saveGame);
  stopWatching?.();
  saveGame();
  writeCounter(getState().game.visits);
};
