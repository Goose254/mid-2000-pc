import { createSettingsStore } from './settingsStore';

export type UpdateMode = 'automatic' | 'download' | 'notify' | 'off';

export type FirewallProgram = 'remoteAssistance' | 'remoteDesktop' | 'upnp' | 'fileSharing' | 'messenger';

/** Ordinateurs admis : tous, ceux du réseau, ou une liste d'adresses. */
export interface FirewallScope {
  kind: 'any' | 'subnet' | 'custom';
  addresses: string;
}

/** Programme ou port ajouté à la main aux exceptions. */
export interface FirewallException {
  id: string;
  name: string;
  isOn: boolean;
  scope: FirewallScope;
  /** Chemin d'un programme... */
  path?: string;
  /** ... ou numéro et protocole d'un port. */
  port?: number;
  protocol?: 'TCP' | 'UDP';
}

/** Demandes ICMP auxquelles l'ordinateur peut répondre. */
export const ICMP_REQUESTS = ['echo', 'timestamp', 'mask', 'router', 'unreachable', 'quench', 'parameter', 'timeExceeded', 'redirect', 'tooBig'] as const;
export type IcmpRequest = (typeof ICMP_REQUESTS)[number];

/** Services que les utilisateurs d'Internet peuvent joindre, avec leur port. */
export const FIREWALL_SERVICES = { desktop: 3389, ftp: 21, imap3: 220, imap4: 143, smtp: 25, pop3: 110, https: 443, telnet: 23, http: 80 } as const;
export type FirewallService = keyof typeof FIREWALL_SERVICES;

/** Réglages du Pare-feu Windows. */
export interface FirewallSettings {
  isFirewallOn: boolean;
  /** « Ne pas autoriser d'exceptions ». */
  blocksAll: boolean;
  exceptions: Record<FirewallProgram, boolean>;
  added: FirewallException[];
  notifiesBlocks: boolean;
  /** Le pare-feu protège « Connexion au réseau local ». */
  protectsLan: boolean;
  services: FirewallService[];
  icmp: IcmpRequest[];
  logsDropped: boolean;
  logsConnections: boolean;
  logPath: string;
  logSize: number;
}

export const FIREWALL_DEFAULTS: FirewallSettings = {
  isFirewallOn: true,
  blocksAll: false,
  exceptions: { remoteAssistance: true, remoteDesktop: false, upnp: false, fileSharing: false, messenger: true },
  added: [],
  notifiesBlocks: true,
  protectsLan: true,
  services: [],
  icmp: [],
  logsDropped: false,
  logsConnections: false,
  logPath: 'C:\\WINDOWS\\pfirewall.log',
  logSize: 4096,
};

export interface SecuritySettings extends FirewallSettings {
  updates: UpdateMode;
  /** Installation automatique : zéro pour tous les jours, sinon du dimanche (1) au samedi (7). */
  updatesDay: number;
  updatesHour: number;
  /** L'utilisateur surveille lui-même son antivirus. */
  hasOwnAntivirus: boolean;
  /** ... ou son pare-feu. */
  hasOwnFirewall: boolean;
  /** Prévenir dans la zone de notification. */
  warnsFirewall: boolean;
  warnsUpdates: boolean;
  warnsVirus: boolean;
}

export const useSecurityStore = createSettingsStore<SecuritySettings>('mid-2000-pc-security-v1', {
  ...FIREWALL_DEFAULTS,
  updates: 'automatic',
  updatesDay: 0,
  updatesHour: 3,
  hasOwnAntivirus: false,
  hasOwnFirewall: false,
  warnsFirewall: true,
  warnsUpdates: true,
  warnsVirus: true,
});

/** L'ordinateur mérite-t-il le bouclier rouge ? */
export const isAtRisk = (settings: SecuritySettings): boolean =>
  (!settings.isFirewallOn && !settings.hasOwnFirewall && settings.warnsFirewall) ||
  (settings.updates === 'off' && settings.warnsUpdates) ||
  (!settings.hasOwnAntivirus && settings.warnsVirus);
