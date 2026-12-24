import { useShallow } from 'zustand/react/shallow';

import { HomePageState, useHomePageStore } from '../../store';

/**
 * La partie, pour dessiner la page. Le compteur bouge dix fois par seconde :
 * la page ne se redessine que si quelque chose de visible a changé.
 */
export const useSiteState = (): HomePageState => {
  useHomePageStore(
    useShallow(({ game, season, world }) => [
      game.adds, game.upgrades, game.trophies, game.look, game.title, game.fooled, game.rebuilds, game.hasCheated, season, world.tips,
      game.popups > 0, game.visits > 4_144, Math.floor(Math.log10(game.visits + 1) * 2),
    ])
  );
  return useHomePageStore.getState();
};

export const useVisits = (): number => useHomePageStore(({ game }) => Math.floor(game.visits));
