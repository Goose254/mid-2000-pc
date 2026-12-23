import { createSettingsStore } from './settingsStore';

export type DumpKind = 'none' | 'small' | 'kernel' | 'full';
export type PageFileMode = 'custom' | 'managed' | 'none';

/** Réglages de « Propriétés système », hors nom de l'ordinateur et mises à jour. */
export interface SystemSettings {
  // Matériel
  driverSigning: 'ignore' | 'warn' | 'block';
  isSigningDefault: boolean;
  /** Profils matériels ; le premier est celui que Windows utilise. */
  hardwareProfiles: string[];
  waitsForProfile: boolean;
  profileDelay: number;
  // Avancé
  processorFor: 'programs' | 'services';
  memoryFor: 'programs' | 'cache';
  pageFile: PageFileMode;
  pageMin: number;
  pageMax: number;
  showsRecovery: boolean;
  recoveryDelay: number;
  logsFailure: boolean;
  alertsAdmin: boolean;
  restarts: boolean;
  dump: DumpKind;
  overwritesDump: boolean;
  reportsErrors: boolean;
  warnsCritical: boolean;
  reportsWindows: boolean;
  reportsPrograms: boolean;
  userVariables: Record<string, string>;
  systemVariables: Record<string, string>;
  // Restauration du système : part du disque, en pour cent.
  restoreShare: number;
  // Bureau à distance ; seule l'Édition professionnelle le propose.
  allowsRemoteDesktop: boolean;
  // Assistance à distance
  allowsControl: boolean;
  invitationLength: number;
  invitationUnit: 'minutes' | 'hours' | 'days';
}

export const useSystemSettingsStore = createSettingsStore<SystemSettings>('mid-2000-pc-system-v1', {
  driverSigning: 'warn',
  isSigningDefault: true,
  hardwareProfiles: [],
  waitsForProfile: false,
  profileDelay: 30,
  processorFor: 'programs',
  memoryFor: 'programs',
  pageFile: 'custom',
  pageMin: 1536,
  pageMax: 3072,
  showsRecovery: false,
  recoveryDelay: 30,
  logsFailure: true,
  alertsAdmin: true,
  restarts: true,
  dump: 'small',
  overwritesDump: true,
  reportsErrors: true,
  warnsCritical: true,
  reportsWindows: true,
  reportsPrograms: true,
  userVariables: {
    TEMP: '%USERPROFILE%\\Local Settings\\Temp',
    TMP: '%USERPROFILE%\\Local Settings\\Temp',
  },
  systemVariables: {
    ComSpec: '%SystemRoot%\\system32\\cmd.exe',
    FP_NO_HOST_CHECK: 'NO',
    NUMBER_OF_PROCESSORS: '1',
    OS: 'Windows_NT',
    Path: '%SystemRoot%\\system32;%SystemRoot%;%SystemRoot%\\System32\\Wbem',
    PATHEXT: '.COM;.EXE;.BAT;.CMD;.VBS;.VBE;.JS;.JSE;.WSF;.WSH',
    PROCESSOR_ARCHITECTURE: 'x86',
    PROCESSOR_IDENTIFIER: 'x86 Family 15 Model 47 Stepping 0, AuthenticAMD',
    PROCESSOR_LEVEL: '15',
    PROCESSOR_REVISION: '2f00',
    TEMP: '%SystemRoot%\\TEMP',
    TMP: '%SystemRoot%\\TEMP',
    windir: '%SystemRoot%',
  },
  restoreShare: 12,
  allowsRemoteDesktop: true,
  allowsControl: true,
  invitationLength: 30,
  invitationUnit: 'days',
});
