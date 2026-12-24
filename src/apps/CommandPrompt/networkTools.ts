/** `net.exe` et `shutdown.exe` : ce qu'un ordinateur demande à l'autre. Textes de `netmsg.dll` et de `shutdown.exe`. */
import i18n from 'i18next';

import { useAppsStore } from '@/common/stores/appsStore';
import { changeService, serviceState, ServiceId, SERVICES } from '@/common/stores/servicesStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { systemNow } from '@/common/utils/systemClock';
import { findHost, Host, hostInfo, isReachable, isRemoteAdmin, sharesFiles, visibleHosts } from '@/common/network/hosts';
import { currentMachine } from '@/common/network/machine';
import { sendMessage } from '@/common/network/messages';
import type { PendingShutdown } from '@/common/network/power';
import { abortShutdown, scheduleShutdown } from '@/common/network/shutdown';
import { applySharing, canShare, isUsedByWindows } from '@/components/organisms/PropertiesDialog/sharing';
import { sharesOf } from '@/apps/Explorer/systemFolders';
import { findShares, NETWORK_DRIVES, NetworkLetter, sameName, useFsStore } from '@/common/fs';
import { mapDrive, unmapDrive } from '@/common/network/shares';
import { tried } from '@/common/tips/triedStore';
import type { CommandResult } from './shell';

const t = (key: string, options: Record<string, unknown> = {}): string =>
  i18n.t(`CommandPrompt:${key}`, { ...options, interpolation: { escapeValue: false } });

const serviceName = (id: ServiceId): string => i18n.t(`Administration:service.${id}.name`);

/** Erreurs expliquées par `net helpmsg`. */
const NET_ERRORS = [5, 53, 67, 85, 1058, 2116, 2118, 2250, 2310, 2182, 2185, 2191, 2273, 3521, 3722];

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
    if (!host || !sharesFiles(host)) return systemError(53);
    const { drives } = useFsStore.getState().network;
    const rows = sharesOf(host).map((share) => {
      const used = NETWORK_DRIVES.find((letter) => drives[letter] && sameName(drives[letter], `\\\\${host.name}\\${share}`)) ?? '';
      return share.padEnd(16) + t('net.disk').padEnd(9) + used;
    });
    if (rows.length === 0) return { text: t('net.empty') };
    return { text: [t('net.sharedOn', { name: `\\\\${host.name}` }), '', host.description, '', t('net.shareColumns'), '', '-'.repeat(79), ...rows, t('net.done')].join('\n') };
  }
  const rows = visibleHosts().map(({ name, description }) => `\\\\${name}`.padEnd(23) + description);
  return { text: [t('net.servers'), '', '-'.repeat(79), ...rows, t('net.done')].join('\n') };
};

/** `net use` : les lecteurs réseau. */
const networkUse = (args: string[]): CommandResult => {
  const options = args.filter((arg) => arg.startsWith('/')).map((arg) => arg.toLowerCase());
  const [device = '', path = ''] = args.filter((arg) => !arg.startsWith('/'));
  const { network, stat } = useFsStore.getState();
  const isMapped = (letter: string): letter is NetworkLetter => network.drives[letter as NetworkLetter] !== undefined;
  const isKept = !options.includes('/persistent:no');

  if (device === '') {
    const used = [...NETWORK_DRIVES].reverse().filter(isMapped);
    if (used.length === 0) return { text: [t('net.remembered'), '', t('net.empty')].join('\n') };
    const rows = used.map((letter) =>
      (stat(`${letter}\\`) ? 'OK' : t('net.unavailable')).padEnd(13) + letter.padEnd(10) + `${network.drives[letter]} `.padEnd(26) + t('net.microsoft'));
    return { text: [t('net.remembered'), '', '', t('net.useColumns'), '', '-'.repeat(79), ...rows, t('net.done')].join('\n') };
  }

  const letter = device.toUpperCase();
  if (options.some((option) => /^\/d(el(ete)?)?$/.test(option))) {
    const removed = device === '*' ? NETWORK_DRIVES.filter(isMapped) : NETWORK_DRIVES.filter((known) => isMapped(known) && (known === letter || sameName(network.drives[known]!, device)));
    if (removed.length === 0) return netError(2250);
    removed.forEach(unmapDrive);
    return { text: removed.map((known) => t('net.deleted', { name: known })).join('\n') };
  }

  const target = (path || device).replace(/\\+$/, '');
  if (!/^\\\\[^\\]+\\[^\\]/.test(target)) return usage('use');
  const host = findHost(target.slice(2).split('\\')[0]);
  if (!host || !sharesFiles(host)) return systemError(53);
  if (stat(target)?.type !== 'folder') return systemError(67);
  if (path === '') return { text: t('net.done') };
  const chosen = device === '*' ? NETWORK_DRIVES.find((known) => !isMapped(known)) : NETWORK_DRIVES.find((known) => known === letter);
  if (!chosen) return /^[a-z]:$/i.test(device) ? systemError(85) : usage('use');
  if (isMapped(chosen)) return systemError(85);
  mapDrive(chosen, target, isKept);
  return { text: device === '*' ? `${t('net.connected', { letter: chosen, path: useFsStore.getState().network.drives[chosen] })}\n\n${t('net.done')}` : t('net.done') };
};

/** `net share` : ce que cet ordinateur partage. */
const share = (args: string[], rest: string): CommandResult => {
  const shares = findShares(useFsStore.getState().root);
  const definition = rest.replace(/\s\/\S+/g, '').trim().replace(/"/g, '');
  if (definition === '') {
    const rows = shares.map(({ folder, path }) => (folder.share.name.length > 12 ? `${folder.share.name}\n${' '.repeat(13)}` : folder.share.name.padEnd(13)) + path);
    return { text: ['', t('net.ownColumns'), '', '-'.repeat(79), ...rows, t('net.done')].join('\n') };
  }
  const [name, path] = definition.split(/=(.*)/s);
  const known = shares.find(({ folder }) => sameName(folder.share.name, name));
  if (args.some((arg) => /^\/d(el(ete)?)?$/i.test(arg))) {
    if (!known) return netError(2310);
    useFsStore.getState().setShare(known.path, null);
    return { text: t('net.deleted', { name: known.folder.share.name }) };
  }
  if (path === undefined) {
    return known ? { text: `${t('net.shareName').padEnd(21)}${known.folder.share.name}\n${t('net.path').padEnd(21)}${known.path}\n${t('net.done')}` } : netError(2310);
  }
  if (known) return netError(2118);
  if (useFsStore.getState().stat(path)?.type !== 'folder') return netError(2116);
  if (!canShare(path) || isUsedByWindows(path)) return systemError(5);
  const failed = applySharing(path, { isShared: true, name, isWritable: false });
  return failed ? failure([failed]) : { text: t('net.shared', { name }) };
};

export const net = (args: string[], rest: string): CommandResult => {
  const [verb = '', ...others] = args;
  const after = rest.replace(/^\s*\S+\s*/, '');
  // « net help send » vaut « net send /? ».
  const asksHelp = verb.toLowerCase() === 'help' || others.some((arg) => arg === '/?' || arg.toLowerCase() === '/help');
  const topic = (verb.toLowerCase() === 'help' ? others[0] ?? '' : verb).toLowerCase();
  if (asksHelp) return usage(['send', 'share', 'start', 'stop', 'use', 'view', 'helpmsg'].includes(topic) ? topic : 'net');
  const name = after.trim().replace(/^"|"$/g, '');
  switch (verb.toLowerCase()) {
    case 'send': return send(others, after);
    case 'share': return share(others, after);
    case 'start': return start(name);
    case 'stop': return stop(name);
    case 'use': return networkUse(others);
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
  if (code === null) {
    if (action === 'a') tried('cmd-shutdown-annuler');
    return {};
  }
  const message = `${t(`net.error.${code}`)}(${code})`;
  return failure([target === '' ? message : `${host?.name ?? target.replace(/^\\\\/, '').toUpperCase()}: ${message}`]);
};

