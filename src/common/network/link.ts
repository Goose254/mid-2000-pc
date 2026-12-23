/**
 * Le réseau de la maison. Les deux ordinateurs partagent le navigateur : chacun
 * écrit dans le stockage de l'autre, qui en est prévenu aussitôt s'il est
 * ouvert, et le trouvera à son réveil sinon. Rien ne part sur le vrai réseau.
 */
import { readStored } from '../utils/storage';
import { localKey } from './machine';

/** Hors du préfixe des réglages : ni la Restauration du système ni une réinstallation ne s'en occupent. */
export const LINK = {
  power: 'pc-link-power',
  remote: 'pc-link-remote',
  session: 'pc-link-session',
  shutdown: 'pc-link-shutdown',
  message: 'pc-link-message-',
} as const;

/** Une autre page a changé cette clé (ou l'une de celles qui commencent ainsi) de cet ordinateur. */
export const onLinkChange = (key: string, listener: () => void): (() => void) => {
  const handle = (event: StorageEvent) => {
    if (event.key !== null && localKey(event.key)?.startsWith(key)) listener();
  };
  window.addEventListener('storage', handle);
  return () => window.removeEventListener('storage', handle);
};

/** Quelqu'un s'est connecté à cet ordinateur par le Bureau à distance. */
export interface RemoteConnection {
  userName: string;
  /** Ordinateur d'où l'on se connecte. */
  client: string;
  since: number;
  hasWallpaper: boolean;
  hasSound: boolean;
  /** L'image de l'ordinateur est chez le client. */
  isConnected?: boolean;
  /** Son propre écran reprend la session. */
  isReclaimed?: boolean;
}

export const readRemote = (): RemoteConnection | null => readStored(LINK.remote) as RemoteConnection | null;

let isRemote = false;

/** Cette page est l'image de l'ordinateur, dans la fenêtre de l'autre. */
export const isRemoteSession = (): boolean => isRemote;
export const setRemoteSession = (): void => {
  isRemote = true;
};
