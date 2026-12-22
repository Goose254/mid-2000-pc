/** Ordinateurs que l'on peut joindre. Tout est joué ici : rien ne part sur le vrai réseau. */

/** L'autre ordinateur de la maison, dans le même groupe de travail. */
export const REMOTE = { name: 'SALON', address: '192.168.1.11' };
/** Adresses de cet ordinateur et de la « box », celles que donne `ipconfig`. */
const OWN_ADDRESSES = ['localhost', '127.0.0.1', '192.168.1.10'];
const ROUTER_ADDRESS = '192.168.1.1';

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

export const connect = (address: string, localName: string, hasNetwork: boolean): Outcome => {
  const host = hostOf(address).toLowerCase();
  if (host === localName.toLowerCase() || OWN_ADDRESSES.includes(host)) return 'self';
  if (!hasNetwork) return 'missing';
  if (host === REMOTE.name.toLowerCase() || host === REMOTE.address) return 'connected';
  return host === ROUTER_ADDRESS ? 'refused' : 'missing';
};
