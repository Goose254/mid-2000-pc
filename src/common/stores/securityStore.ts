import { createSettingsStore } from './settingsStore';

export type UpdateMode = 'automatic' | 'download' | 'notify' | 'off';

export type FirewallProgram = 'remoteAssistance' | 'remoteDesktop' | 'upnp' | 'fileSharing' | 'messenger';

export interface SecuritySettings {
  isFirewallOn: boolean;
  /** « Ne pas autoriser d'exceptions ». */
  blocksAll: boolean;
  exceptions: Record<FirewallProgram, boolean>;
  updates: UpdateMode;
  /** L'utilisateur surveille lui-même son antivirus. */
  hasOwnAntivirus: boolean;
  /** Prévenir dans la zone de notification. */
  warnsFirewall: boolean;
  warnsUpdates: boolean;
  warnsVirus: boolean;
}

export const useSecurityStore = createSettingsStore<SecuritySettings>('mid-2000-pc-security-v1', {
  isFirewallOn: true,
  blocksAll: false,
  exceptions: { remoteAssistance: true, remoteDesktop: false, upnp: false, fileSharing: false, messenger: true },
  updates: 'automatic',
  hasOwnAntivirus: false,
  warnsFirewall: true,
  warnsUpdates: true,
  warnsVirus: true,
});

/** L'ordinateur mérite-t-il le bouclier rouge ? */
export const isAtRisk = (settings: SecuritySettings): boolean =>
  (!settings.isFirewallOn && settings.warnsFirewall) ||
  (settings.updates === 'off' && settings.warnsUpdates) ||
  (!settings.hasOwnAntivirus && settings.warnsVirus);
