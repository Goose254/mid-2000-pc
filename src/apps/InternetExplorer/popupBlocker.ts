/** Le bloqueur de fenêtres publicitaires intempestives du Service Pack 2 : ce qu'il laisse passer. */
import type { WebOptions } from './webOptions';

/** Site d'une adresse tapée ou visitée, sans protocole ni chemin. */
export const siteOf = (address: string): string => address.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/:?#\s].*$/, '');

/** Un site de la liste vaut pour ses sous-domaines : `toile2000.pc` autorise `membres.toile2000.pc`. */
export const isAllowedSite = (site: string, sites: readonly string[]): boolean =>
  sites.some((allowed) => {
    const name = allowed.replace(/^\*\./, '');
    return site === name || site.endsWith(`.${name}`);
  });

/** Au niveau « Bas », les sites sécurisés font ce qu'ils veulent. */
export const blocksPopup = ({ blocksPopups, popupLevel, popupSites }: WebOptions, url: string, temporary: readonly string[] = []): boolean =>
  blocksPopups && !(popupLevel === 'low' && url.startsWith('https:')) && !isAllowedSite(siteOf(url), [...popupSites, ...temporary]);
