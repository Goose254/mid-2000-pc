import { currentMachine, MachineId } from '../network/machine';
import { tried } from '../tips/triedStore';
import { createSettingsStore } from './settingsStore';
import { logEvent } from './eventLogStore';

export type StartupType = 'auto' | 'manual' | 'disabled';

interface ServiceDefinition {
  startup: StartupType;
  isRunning: boolean;
  /** Windows a besoin de lui : on ne l'arrête pas. */
  isVital?: boolean;
  account?: 'network' | 'local';
}

const auto: ServiceDefinition = { startup: 'auto', isRunning: true };
const manual: ServiceDefinition = { startup: 'manual', isRunning: false };

/** Services de Windows, par nom interne ; leur nom et leur description sont dans `Administration:service.<id>`. */
export const SERVICES = {
  ALG: { startup: 'manual', isRunning: true, account: 'local' },
  AudioSrv: auto,
  BITS: manual,
  Browser: auto,
  CryptSvc: auto,
  Dhcp: auto,
  Dnscache: { ...auto, account: 'network' },
  Eventlog: { ...auto, isVital: true },
  helpsvc: auto,
  lanmanserver: auto,
  lanmanworkstation: auto,
  Messenger: { startup: 'disabled', isRunning: false },
  PlugPlay: { ...auto, isVital: true },
  RpcSs: { ...auto, isVital: true, account: 'network' },
  Schedule: auto,
  SharedAccess: auto,
  Spooler: auto,
  srservice: auto,
  TermService: manual,
  Themes: auto,
  TlntSvr: { startup: 'disabled', isRunning: false },
  W32Time: auto,
  wscsvc: auto,
  wuauserv: auto,
  WZCSVC: auto,
} satisfies Record<string, ServiceDefinition>;
export type ServiceId = keyof typeof SERVICES;

interface ServiceState {
  startup: StartupType;
  isRunning: boolean;
}

/**
 * L'Affichage des messages est désactivé depuis le Service Pack 2 ; SALON,
 * installé avant lui, l'a gardé, et accepte le Bureau à distance.
 */
const SALON_SERVICES: Partial<Record<ServiceId, ServiceState>> = {
  Messenger: { startup: 'auto', isRunning: true },
  TermService: { startup: 'manual', isRunning: true },
};

export const defaultService = (id: ServiceId, machine: MachineId = currentMachine()): ServiceState =>
  (machine === 'salon' ? SALON_SERVICES[id] : undefined) ?? SERVICES[id];

export const useServicesStore = createSettingsStore<{ states: Partial<Record<ServiceId, ServiceState>> }>('mid-2000-pc-services-v1', { states: {} });

export const serviceState = (id: ServiceId, states = useServicesStore.getState().settings.states): ServiceState => states[id] ?? defaultService(id);

export const changeService = (id: ServiceId, changes: Partial<ServiceState>): void => {
  const { settings, change } = useServicesStore.getState();
  const before = serviceState(id);
  const next = { startup: before.startup, isRunning: before.isRunning, ...changes };
  change({ states: { ...settings.states, [id]: next } });
  if (id === 'AudioSrv' && !next.isRunning) tried('couper-le-son-par-les-services');
  if (next.isRunning !== before.isRunning) logEvent('system', 'info', 'Service Control Manager', 7036, next.isRunning ? 'serviceStarted' : 'serviceStopped', { service: id });
};

/** Au démarrage de Windows : les services automatiques partent, les désactivés non. */
export const startServices = (): void => {
  const { settings, change } = useServicesStore.getState();
  const states = Object.fromEntries(
    (Object.entries(settings.states) as [ServiceId, ServiceState][]).map(([id, state]) => [id, { ...state, isRunning: state.startup === 'auto' || (state.startup === 'manual' && defaultService(id).isRunning) }])
  );
  change({ states });
};
