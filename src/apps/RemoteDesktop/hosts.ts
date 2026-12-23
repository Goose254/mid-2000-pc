/** Ordinateurs que l'on peut joindre. Rien ne part sur le vrai réseau. */
import { allowsRemoteDesktop, findHost, Host, isReachable, ROUTER_ADDRESS, visibleHosts } from '@/common/network/hosts';
import { currentMachine } from '@/common/network/machine';
import { isOnline } from '@/common/stores/networkStore';

/**
 * Issue d'une connexion : `connected`, ou la raison de l'échec.
 * - `self` : c'est cet ordinateur ;
 * - `refused` : il répond, mais n'accepte pas le Bureau à distance ;
 * - `missing` : personne à ce nom.
 */
export type Outcome = 'connected' | 'self' | 'refused' | 'missing';

/** Nom sans espaces ni port. */
export const hostOf = (address: string): string => address.trim().replace(/:\d+$/, '');

/** Le nom vide et les caractères interdits sont refusés avant toute connexion. */
export const addressError = (address: string): 'empty' | 'badCharacters' | null => {
  const host = hostOf(address);
  if (host === '') return 'empty';
  return /[\s"*+,/:;<=>?[\\\]|]/.test(host) ? 'badCharacters' : null;
};

export const connect = (address: string): Outcome => {
  const host = findHost(hostOf(address));
  if (!host) return hostOf(address) === ROUTER_ADDRESS && isOnline() ? 'refused' : 'missing';
  if (host.id === currentMachine()) return 'self';
  if (!isReachable(host)) return 'missing';
  return allowsRemoteDesktop(host) ? 'connected' : 'refused';
};

/** Ordinateurs du groupe de travail où l'on peut se connecter. */
export const remoteDesktopHosts = (): Host[] => visibleHosts().filter((host) => host.id !== currentMachine() && allowsRemoteDesktop(host));
