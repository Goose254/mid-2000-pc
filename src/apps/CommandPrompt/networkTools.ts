/** `net.exe` et `shutdown.exe` : ce qu'un ordinateur demande à l'autre. Textes de `netmsg.dll` et de `shutdown.exe`. */
import i18n from 'i18next';

import { useAppsStore } from '@/common/stores/appsStore';
import { changeService, serviceState, ServiceId, SERVICES } from '@/common/stores/servicesStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { systemNow } from '@/common/utils/systemClock';
import { findHost, Host, hostInfo, isReachable, isRemoteAdmin, visibleHosts } from '@/common/network/hosts';
import { currentMachine } from '@/common/network/machine';
import { sendMessage } from '@/common/network/messages';
import type { PendingShutdown } from '@/common/network/power';
import { abortShutdown, scheduleShutdown } from '@/common/network/shutdown';
import type { CommandResult } from './shell';

const t = (key: string, options: Record<string, unknown> = {}): string =>
  i18n.t(`CommandPrompt:${key}`, { ...options, interpolation: { escapeValue: false } });

const serviceName = (id: ServiceId): string => i18n.t(`Administration:service.${id}.name`);

/** Erreurs expliquées par `net helpmsg`. */
const NET_ERRORS = [5, 53, 1058, 2182, 2185, 2191, 2273, 3521, 3722];

const failure = (lines: string[]): CommandResult => ({ text: lines.join('\n\n'), failed: true });

/** Erreur du réseau, et le numéro qui en dit plus. */
const netError = (code: number, ...before: string[]): CommandResult =>
  failure([...before, t(`net.error.${code}`, { name: '' }), t('net.more', { code })]);

/** Erreur de Windows, donnée par son numéro. */
const systemError = (code: number): CommandResult => failure([t('net.system', { code }), t(`net.error.${code}`)]);

const usage = (key: string): CommandResult => ({ text: `${t('net.usage')}\n\n${t(`net.syntax.${key}`)}` });

const findService = (name: string): ServiceId | undefined =>
  (Object.keys(SERVICES) as ServiceId[]).find((id) => [id, serviceName(id)].some((known) => known.toLowerCase() === name.toLowerCase()));

const send = (args: string[], rest: string): CommandResult => {
  const [target] = args;
  const text = rest.replace(/^\s*("[^"]*"|\S+)\s*/, '').replace(/^"([\s\S]*)"$/, '$1');
  if (!target || text === '') return usage('send');
  const message = (host: Host) => ({ from: hostInfo(currentMachine()).name, to: host.name, text, time: systemNow() });
  // « * » : tout le groupe de travail ; qui n'écoute pas ne reçoit rien.
  if (target === '*') {
    visibleHosts().filter(({ id }) => id !== currentMachine()).forEach((host) => sendMessage(host, message(host)));
    return { text: t('net.sentToAll') };
  }
  const host = findHost(target);
  const name = host?.name ?? target.replace(/^\\\\/, '').toUpperCase();
  if (!host || !sendMessage(host, message(host))) return netError(2273, t('net.error.3722', { name }));
  return { text: t('net.sent', { name }) };
};

const start = (name: string): CommandResult => {
  if (name === '') {
    const running = (Object.keys(SERVICES) as ServiceId[]).filter((id) => serviceState(id).isRunning).map(serviceName).sort((a, b) => a.localeCompare(b));
    return { text: `${t('net.running')}\n\n${running.map((service) => `   ${service}`).join('\n')}\n\n${t('net.done')}` };
  }
  const id = findService(name);
  if (!id) return netError(2185);
  if (serviceState(id).isRunning) return netError(2182);
  if (serviceState(id).startup === 'disabled') return systemError(1058);
  changeService(id, { isRunning: true });
  return { timed: [{ text: t('net.starting', { name: serviceName(id) }), delay: 0 }, { text: t('net.started', { name: serviceName(id) }), delay: 900 }] };
};

const stop = (name: string): CommandResult => {
  if (name === '') return usage('stop');
  const id = findService(name);
  if (!id) return netError(2185);
  if (!serviceState(id).isRunning) return failure([t('net.error.3521', { name: serviceName(id) }), t('net.more', { code: 3521 })]);
  if ('isVital' in SERVICES[id]) return netError(2191);
  changeService(id, { isRunning: false });
  return { timed: [{ text: t('net.stopping', { name: serviceName(id) }), delay: 0 }, { text: t('net.stopped', { name: serviceName(id) }), delay: 900 }] };
};

const view = (target: string): CommandResult => {
  if (target !== '') {
    const host = findHost(target);
    return host && isReachable(host) ? { text: t('net.empty') } : systemError(53);
  }
  const rows = visibleHosts().map(({ name, description }) => `\\\\${name}`.padEnd(23) + description);
  return { text: [t('net.servers'), '', '-'.repeat(79), ...rows, t('net.done')].join('\n') };
};

export const net = (args: string[], rest: string): CommandResult => {
  const [verb = '', ...others] = args;
  const after = rest.replace(/^\s*\S+\s*/, '');
  // « net help send » vaut « net send /? ».
  const asksHelp = verb.toLowerCase() === 'help' || others.some((arg) => arg === '/?' || arg.toLowerCase() === '/help');
  const topic = (verb.toLowerCase() === 'help' ? others[0] ?? '' : verb).toLowerCase();
  if (asksHelp) return usage(['send', 'start', 'stop', 'view', 'helpmsg'].includes(topic) ? topic : 'net');
  const name = after.trim().replace(/^"|"$/g, '');
  switch (verb.toLowerCase()) {
    case 'send': return send(others, after);
    case 'start': return start(name);
    case 'stop': return stop(name);
    case 'view': return view(name);
    case 'helpmsg': {
      const code = Number(others[0]);
      if (!others[0]) return usage('helpmsg');
      return NET_ERRORS.includes(code) ? { text: `\n${t(`net.error.${code}`, { name: '***' })}` } : failure([t('net.noMessage', { code: others[0] })]);
    }
    default: return usage('net');
  }
};

/** Le délai de `shutdown`, s'il n'est pas donné, et le plus long qu'il accepte. */
const DEFAULT_DELAY = 30;
const MAX_DELAY = 315_360_000;
const MAX_COMMENT = 127;

/** Options de `shutdown` ; `null` si l'une d'elles n'a pas de sens. */
export const parseShutdown = (args: string[]) => {
  const options = { action: null as 'i' | 'l' | 's' | 'r' | 'a' | null, target: '', delay: DEFAULT_DELAY, comment: '', isForced: false };
  for (let index = 0; index < args.length; index += 1) {
    const option = args[index].match(/^[-/]([a-z])$/i)?.[1].toLowerCase();
    if (option === 'f') options.isForced = true;
    else if (option && 'mtcd'.includes(option)) {
      index += 1;
      const value = args[index];
      if (value === undefined) return null;
      if (option === 'm') options.target = value;
      if (option === 'c') options.comment = value.slice(0, MAX_COMMENT);
      if (option === 't') {
        if (!/^\d+$/.test(value) || Number(value) > MAX_DELAY) return null;
        options.delay = Number(value);
      }
    } else if (option && 'ilsra'.includes(option) && options.action === null) options.action = option as 'i' | 'l' | 's' | 'r' | 'a';
    else return null;
  }
  if (options.action === null || (options.action === 'l' && options.target !== '')) return null;
  return options;
};

/** Demande un arrêt, ou son annulation ; rend le numéro de l'erreur, ou `null`. */
export const requestRemoteShutdown = (host: Host | null, request: { action: 's' | 'r' | 'a'; delay: number; comment: string; isForced: boolean }): number | null => {
  if (!host || !isReachable(host)) return 53;
  if (!isRemoteAdmin(host)) return 5;
  if (request.action === 'a') return abortShutdown(host) ? null : 1116;
  const { users, currentUserId } = useUsersStore.getState();
  const shutdown: PendingShutdown = {
    action: request.action === 'r' ? 'restart' : 'shutdown',
    deadline: Date.now() + request.delay * 1000,
    comment: request.comment,
    by: `${hostInfo(currentMachine()).name}\\${users.find(({ id }) => id === currentUserId)?.name ?? ''}`,
    isForced: request.isForced,
  };
  return scheduleShutdown(host, shutdown) ? null : 1115;
};

export const shutdown = (args: string[]): CommandResult => {
  const options = parseShutdown(args);
  if (!options) return { text: t('shutdown.usage'), failed: args.length > 0 };
  const { action, target } = options;
  if (action === 'i') {
    void useAppsStore.getState().launchApp('shutdown.exe');
    return {};
  }
  if (action === 'l') {
    useSystemStore.getState().requestLogoff();
    return {};
  }
  const host = target === '' ? hostInfo(currentMachine()) : findHost(target);
  const code = requestRemoteShutdown(host, { ...options, action: action! });
  if (code === null) return {};
  const message = `${t(`net.error.${code}`)}(${code})`;
  return failure([target === '' ? message : `${host?.name ?? target.replace(/^\\\\/, '').toUpperCase()}: ${message}`]);
};

