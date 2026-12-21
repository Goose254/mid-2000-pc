/** Règles du Solitaire (« Klondike »), sans affichage. */

/** Carte de 0 à 51 : treize trèfles, treize carreaux, treize cœurs, treize piques. */
export type Card = number;

export const suitOf = (card: Card): number => Math.floor(card / 13);
/** 1 pour l'as, 13 pour le roi. */
export const rankOf = (card: Card): number => (card % 13) + 1;
export const isRed = (card: Card): boolean => suitOf(card) === 1 || suitOf(card) === 2;

export type Scoring = 'standard' | 'vegas' | 'none';

export interface GameRules {
  drawCount: 1 | 3;
  scoring: Scoring;
  isTimed: boolean;
}

interface Column {
  /** Cartes retournées, la dernière au-dessus. */
  down: Card[];
  up: Card[];
}

export interface Game {
  rules: GameRules;
  stock: Card[];
  waste: Card[];
  /** Cartes du talon encore étalées depuis le dernier tirage. */
  fanned: number;
  foundations: Card[][];
  tableau: Column[];
  score: number;
  /** Fois où le talon a été remis en pioche. */
  passes: number;
  seconds: number;
  /** Le chronomètre part à la première carte jouée. */
  isStarted: boolean;
}

export type Pile = { kind: 'waste' } | { kind: 'foundation' | 'tableau'; index: number };

const VEGAS_STAKE = 52;

export const shuffledDeck = (random: () => number = Math.random): Card[] => {
  const deck = Array.from({ length: 52 }, (_, index) => index);
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return deck;
};

/** Distribue. `carried` est le score de Las Vegas conservé de la partie précédente. */
export const deal = (rules: GameRules, deck: Card[] = shuffledDeck(), carried = 0): Game => {
  const stock = [...deck];
  const tableau = Array.from({ length: 7 }, (_, index): Column => {
    const cards = stock.splice(-(index + 1));
    return { down: cards.slice(0, -1), up: cards.slice(-1) };
  });
  return {
    rules,
    stock,
    waste: [],
    fanned: 0,
    foundations: [[], [], [], []],
    tableau,
    score: rules.scoring === 'vegas' ? carried - VEGAS_STAKE : 0,
    passes: 0,
    seconds: 0,
    isStarted: false,
  };
};

const replaceAt = <T>(list: T[], index: number, value: T): T[] => list.map((entry, at) => (at === index ? value : entry));

const addPoints = (game: Game, standard: number, vegas = 0): number => {
  if (game.rules.scoring === 'vegas') return game.score + vegas;
  if (game.rules.scoring === 'none') return 0;
  return Math.max(0, game.score + standard);
};

/** À Las Vegas, le talon ne resservira qu'autant de fois que l'on tire de cartes. */
export const canRecycle = ({ rules, waste, passes }: Game): boolean =>
  waste.length > 0 && (rules.scoring !== 'vegas' || passes + 1 < rules.drawCount);

/** Tire du talon, ou le reconstitue s'il est épuisé. */
export const draw = (game: Game): Game | null => {
  const { stock, waste, rules, passes } = game;
  if (stock.length > 0) {
    const drawn = stock.slice(-rules.drawCount).reverse();
    return {
      ...game,
      isStarted: true,
      stock: stock.slice(0, -drawn.length),
      waste: [...waste, ...drawn],
      fanned: drawn.length,
    };
  }
  if (!canRecycle(game)) return null;
  // Une carte à la fois : chaque nouveau passage coûte 100 points ; par trois, 20 à partir du quatrième.
  const isFree = rules.drawCount === 3 && passes < 3;
  return {
    ...game,
    isStarted: true,
    stock: [...waste].reverse(),
    waste: [],
    fanned: 0,
    passes: passes + 1,
    score: addPoints(game, isFree ? 0 : rules.drawCount === 1 ? -100 : -20),
  };
};

/** Retourne la carte découverte d'une colonne. */
export const turnUp = (game: Game, index: number): Game | null => {
  const { down, up } = game.tableau[index];
  if (up.length > 0 || down.length === 0) return null;
  return {
    ...game,
    isStarted: true,
    tableau: replaceAt(game.tableau, index, { down: down.slice(0, -1), up: down.slice(-1) }),
    score: addPoints(game, 5),
  };
};

const cardsOf = (game: Game, pile: Pile): Card[] => {
  if (pile.kind === 'waste') return game.waste;
  return pile.kind === 'foundation' ? game.foundations[pile.index] : game.tableau[pile.index].up;
};

const accepts = (game: Game, cards: Card[], to: Pile): boolean => {
  const [first] = cards;
  if (first === undefined || to.kind === 'waste') return false;
  const target: Card | undefined = cardsOf(game, to).slice(-1)[0];
  if (to.kind === 'foundation') {
    if (cards.length !== 1) return false;
    return target === undefined ? rankOf(first) === 1 : suitOf(first) === suitOf(target) && rankOf(first) === rankOf(target) + 1;
  }
  if (target === undefined) return game.tableau[to.index].down.length === 0 && rankOf(first) === 13;
  return isRed(first) !== isRed(target) && rankOf(first) === rankOf(target) - 1;
};

const withCards = (game: Game, pile: Pile, cards: Card[]): Game => {
  if (pile.kind === 'waste') return { ...game, waste: cards, fanned: Math.max(1, game.fanned - 1) };
  if (pile.kind === 'foundation') return { ...game, foundations: replaceAt(game.foundations, pile.index, cards) };
  return { ...game, tableau: replaceAt(game.tableau, pile.index, { ...game.tableau[pile.index], up: cards }) };
};

/** Déplace les `count` dernières cartes d'une pile, ou `null` si la règle l'interdit. */
export const move = (game: Game, from: Pile, count: number, to: Pile): Game | null => {
  const source = cardsOf(game, from);
  if (count < 1 || count > source.length || (from.kind !== 'tableau' && count > 1)) return null;
  if (from.kind === to.kind && 'index' in from && 'index' in to && from.index === to.index) return null;
  const cards = source.slice(-count);
  if (!accepts(game, cards, to)) return null;

  const isHome = to.kind === 'foundation';
  const wasHome = from.kind === 'foundation';
  const points = isHome ? (wasHome ? 0 : 10) : wasHome ? -15 : from.kind === 'waste' ? 5 : 0;
  const taken = withCards(game, from, source.slice(0, -count));
  return {
    ...withCards(taken, to, [...cardsOf(taken, to), ...cards]),
    isStarted: true,
    score: addPoints(game, points, isHome === wasHome ? 0 : isHome ? 5 : -5),
  };
};

/** Envoie la dernière carte d'une pile sur une couleur (double-clic). */
export const sendHome = (game: Game, from: Pile): Game | null => {
  if (from.kind === 'foundation') return null;
  for (let index = 0; index < 4; index++) {
    const next = move(game, from, 1, { kind: 'foundation', index });
    if (next) return next;
  }
  return null;
};

/** Envoie sur les couleurs tout ce qui peut y aller (clic droit). */
export const sendAllHome = (game: Game): Game | null => {
  const piles: Pile[] = [{ kind: 'waste' }, ...game.tableau.map((_, index): Pile => ({ kind: 'tableau', index }))];
  let current: Game | null = null;
  for (;;) {
    const from: Game = current ?? game;
    const next: Game | null = piles.reduce<Game | null>((found, pile) => found ?? sendHome(from, pile), null);
    if (!next) return current;
    current = next;
  }
};

/** Une seconde passe : en partie standard chronométrée, deux points de moins toutes les dix secondes. */
export const tick = (game: Game): Game => {
  if (!game.isStarted || !game.rules.isTimed) return game;
  const seconds = game.seconds + 1;
  return { ...game, seconds, score: seconds % 10 === 0 ? addPoints(game, -2) : game.score };
};

export const isWon = ({ foundations }: Game): boolean => foundations.every((cards) => cards.length === 13);

/** Prime de rapidité d'une partie standard chronométrée. */
export const timeBonus = ({ rules, seconds }: Game): number =>
  rules.scoring === 'standard' && rules.isTimed && seconds >= 30 ? Math.floor(20_000 / seconds) * 35 : 0;
