/** Noms à l'écran des améliorations et des trophées, d'après leur identifiant. */
import { ADDS, Upgrade } from './engine/catalog';
import { COLLECTIONS, THRESHOLDS } from './engine/trophies';
import { gameText, quantity } from './texts';

export const addName = (id: string): string => gameText(`add.${id}.name`);

export const upgradeName = (upgrade: Upgrade): string =>
  upgrade.type === 'tier' ? gameText('tier.name', { add: addName(upgrade.add), tier: gameText(`tier.${upgrade.tier}`) }) : gameText(`upgrade.${upgrade.id}.name`);

/** Ce que fait l'amélioration, puis sa petite phrase. */
export const upgradeNote = (upgrade: Upgrade): string => {
  const effect = ((): string => {
    switch (upgrade.type) {
      case 'tier':
        return gameText('effect.tier', { add: addName(upgrade.add) });
      case 'global':
        return gameText('effect.global', { bonus: Math.round(upgrade.bonus * 100) });
      case 'pair':
        return gameText('effect.pair', { first: addName(upgrade.adds[0]), second: addName(upgrade.adds[1]) });
      case 'popups':
        return gameText(`effect.${upgrade.what}`);
      case 'auto':
        return gameText('effect.auto', { count: upgrade.clicks });
      default:
        return gameText(`effect.${upgrade.type}`);
    }
  })();
  return upgrade.type === 'tier' ? effect : `${effect}\n${gameText(`upgrade.${upgrade.id}.note`)}`;
};

/** Genre et rang d'un trophée numéroté ; `null` pour un trophée de geste. */
const partsOf = (id: string): { kind: string; rank: number } | null => {
  const [, kind, rank] = /^(\w+)-(\d+)$/.exec(id) ?? [];
  return rank === undefined ? null : { kind, rank: Number(rank) };
};
const isAdd = (kind: string): boolean => ADDS.some(({ id }) => id === kind);

export const trophyName = (id: string): string => {
  const parts = partsOf(id);
  if (!parts) return gameText(`trophy.${id}`);
  return isAdd(parts.kind) ? gameText(`trophy.collection.${parts.rank}`, { add: addName(parts.kind) }) : gameText(`trophy.${parts.kind}.${parts.rank}`);
};

/** Ce qu'il a fallu atteindre ; rien pour un geste, dont le nom suffit. */
export const trophyGoal = (id: string): string => {
  const parts = partsOf(id);
  if (!parts) return '';
  if (isAdd(parts.kind)) return gameText('goal.collection', { number: COLLECTIONS[parts.rank] });
  const goal = THRESHOLDS[parts.kind as keyof typeof THRESHOLDS][parts.rank];
  return gameText(`goal.${parts.kind}`, { count: Math.min(goal, 2), number: quantity(goal, 1) });
};
