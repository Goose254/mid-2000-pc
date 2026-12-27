/** Quitter l'ordinateur de quelqu'un d'autre. */
import { showComputer } from '@/apps/HomeComputers/computers';
import { flushFs } from '@/common/fs';

/** La page devient un autre ordinateur, une fois celui-ci bien enregistré. */
export const switchTo = async (search: string): Promise<void> => {
  await flushFs();
  window.location.assign(`${window.location.pathname}${search}`);
};

/**
 * Retour chez soi : à l'onglet qui montre déjà l'ordinateur, sinon ici même. Un
 * onglet ouvert à la main ne se ferme pas tout seul : il faut alors le dire.
 */
export const goHome = async (isOwnLit: boolean): Promise<'closeTab' | null> => {
  if (!isOwnLit) {
    await switchTo('');
    return null;
  }
  await flushFs();
  showComputer('bureau');
  window.close();
  return 'closeTab';
};
