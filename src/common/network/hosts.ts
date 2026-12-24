/** Ce qu'un ordinateur voit de l'autre à travers le réseau. */
import i18n from 'i18next';
import { useComputerStore } from '../stores/computerStore';
import { isOnline } from '../stores/networkStore';
import { defaultService, serviceState, ServiceId } from '../stores/servicesStore';
import { FIREWALL_DEFAULTS, FirewallSettings } from '../stores/securityStore';
import type { UserAccount } from '../stores/usersStore';
import { useUsersStore } from '../stores/usersStore';
import { readStored } from '../utils/storage';
import { currentMachine, MachineId, MACHINES, otherMachine } from './machine';
import { machinePower } from './power';

export const ROUTER_ADDRESS = '192.168.1.1';

export interface Host {
  id: MachineId;
  name: string;
  address: string;
  description: string;
}

const settingsOf = (key: string, machine: MachineId): Record<string, unknown> =>
  (readStored(key, machine) as Record<string, unknown> | null) ?? {};

/** « Édition familiale » ou « Professionnel ». */
export const editionName = (): string => i18n.t(`common:network.edition.${MACHINES[currentMachine()].isProfessional ? 'professional' : 'home'}`);

const isSelf = (host: Host): boolean => host.id === currentMachine();

export const hostInfo = (id: MachineId): Host => {
  const { name, description } = id === currentMachine() ? useComputerStore.getState() : settingsOf('mid-2000-pc-computer-v1', id);
  return { id, name: (name as string | undefined) ?? MACHINES[id].name, address: MACHINES[id].address, description: (description as string | undefined) ?? '' };
};

/** Ordinateur de ce nom ou de cette adresse, avec ou sans `\\`. */
export const findHost = (target: string): Host | null => {
  const wanted = target.trim().replace(/^\\\\/, '').toLowerCase();
  if (['localhost', '127.0.0.1', '.'].includes(wanted)) return hostInfo(currentMachine());
  return [currentMachine(), otherMachine()].map(hostInfo).find(({ name, address }) => wanted === name.toLowerCase() || wanted === address) ?? null;
};

/** Répond-il ? Les deux doivent avoir leur connexion au réseau local, et Windows doit tourner. */
export const isReachable = (host: Host): boolean =>
  isSelf(host) || (isOnline() && settingsOf('mid-2000-pc-network-v1', host.id).isLanEnabled !== false && machinePower(host.id) === 'up');

/** Ordinateurs du groupe de travail qui répondent, celui-ci compris. */
export const visibleHosts = (): Host[] => [currentMachine(), otherMachine()].map(hostInfo).filter(isReachable).sort((a, b) => a.name.localeCompare(b.name));

export const hasService = (host: Host, id: ServiceId): boolean => {
  if (isSelf(host)) return serviceState(id).isRunning;
  const states = settingsOf('mid-2000-pc-services-v1', host.id).states as Partial<Record<ServiceId, { isRunning: boolean }>> | undefined;
  return (states?.[id] ?? defaultService(id, host.id)).isRunning;
};

/** Son Pare-feu Windows laisse-t-il passer « Partage de fichiers et d'imprimantes » ? */
const acceptsFiles = (host: Host): boolean => {
  const firewall = { ...FIREWALL_DEFAULTS, ...settingsOf('mid-2000-pc-security-v1', host.id) } as FirewallSettings;
  return !firewall.isFirewallOn || !firewall.protectsLan || (!firewall.blocksAll && firewall.exceptions.fileSharing);
};

/** Peut-on ouvrir ses dossiers partagés ? */
export const sharesFiles = (host: Host): boolean =>
  isReachable(host) && hasService(host, 'lanmanserver') && (isSelf(host) || (serviceState('lanmanworkstation').isRunning && acceptsFiles(host)));

export const allowsRemoteDesktop = (host: Host): boolean =>
  MACHINES[host.id].isProfessional && hasService(host, 'TermService') && settingsOf('mid-2000-pc-system-v1', host.id).allowsRemoteDesktop !== false;

/** Ses comptes ; un ordinateur jamais ouvert n'a que celui d'origine. */
const accountsOf = (host: Host): Pick<UserAccount, 'name' | 'password' | 'isAdmin'>[] => {
  if (isSelf(host)) return useUsersStore.getState().users;
  const { users } = settingsOf('mid-2000-pc-users-v1', host.id);
  return Array.isArray(users) && users.length > 0 ? users : [{ name: i18n.t('defaultUser'), isAdmin: true }];
};

/** Le compte, si le mot de passe est le bon. */
export const checkAccount = (host: Host, name: string, password: string): Pick<UserAccount, 'name' | 'isAdmin'> | null =>
  accountsOf(host).find((user) => user.name.toLowerCase() === name.trim().toLowerCase() && (user.password ?? '') === password) ?? null;

/** Peut-on l'arrêter d'ici ? Il faut y avoir un compte d'administrateur au même nom et au même mot de passe. */
export const isRemoteAdmin = (host: Host): boolean => {
  if (isSelf(host)) return true;
  const { users, currentUserId } = useUsersStore.getState();
  const user = users.find(({ id }) => id === currentUserId);
  if (!user || !MACHINES[host.id].isProfessional) return false;
  return accountsOf(host).some(({ name, password, isAdmin }) => isAdmin && name.toLowerCase() === user.name.toLowerCase() && (password ?? '') === (user.password ?? ''));
};
