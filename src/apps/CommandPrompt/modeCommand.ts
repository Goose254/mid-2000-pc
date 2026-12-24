/** `mode` : l'état des ports et de la console, et les réglages d'un port série. */
import i18n from 'i18next';

import { isDeviceWorking } from '@/common/stores/devicesStore';
import { BAUD_RATES, DATA_BITS, Parity, SerialPort, STOP_BITS, usePortsStore } from '@/common/stores/portsStore';
import type { CommandResult } from './shell';

const t = (key: string, options: Record<string, unknown> = {}): string => i18n.t(`CommandPrompt:mode.${key}`, { ...options, interpolation: { escapeValue: false } });
const fail = (key: string, options?: Record<string, unknown>): CommandResult => ({ text: t(`error.${key}`, options), failed: true });

const PARITY_LETTERS: Record<string, Parity> = { n: 'none', e: 'even', o: 'odd', m: 'mark', s: 'space' };
const title = (value: string): string => value[0].toUpperCase() + value.slice(1);

/** Lignes de l'état d'un périphérique, valeurs alignées. */
const status = (device: string, facts: [key: string, value: string | number][]): string => {
  const heading = t('status', { device });
  return ['', heading, '-'.repeat(heading.length), ...facts.map(([key, value]) => `    ${t(key).padEnd(18)}${value}`)].join('\n');
};

const serialStatus = ({ number, baud, parity, data, stop, flow }: SerialPort): string => {
  const isHardware = flow === 'hardware';
  return status(`COM${number}`, [
    ['baud', baud], ['parity', title(parity)], ['data', data], ['stop', stop], ['timeout', 'OFF'],
    ['xon', flow === 'software' ? 'ON' : 'OFF'], ['cts', isHardware ? 'ON' : 'OFF'], ['dsr', 'OFF'], ['dsrSense', 'OFF'],
    ['dtr', 'ON'], ['rts', isHardware ? 'HANDSHAKE' : 'ON'],
  ]);
};
const parallelStatus = (number: number): string => `${status(`LPT${number}`, [])}\n    ${t('notRerouted')}`;
const consoleStatus = (): string =>
  status('CON', [['lines', 300], ['columns', 80], ['rate', 31], ['delay', 1], ['codePage', i18n.language.startsWith('en') ? 437 : 850]]);

/** « 96 » vaut 9600, comme du temps de MS-DOS. */
const baudOf = (text: string): number | undefined => BAUD_RATES.find((rate) => String(rate) === text || (text.length === 2 && String(rate).startsWith(text) && rate >= 110));

/** Réglages demandés : `baud=9600 parity=n`, ou `9600,n,8,1`. */
const configure = (port: SerialPort, options: string[]): SerialPort | CommandResult => {
  const next = { ...port };
  const pairs = options.flatMap((option): [string, string][] => {
    if (option.includes('=')) return [option.split('=') as [string, string]];
    return option.split(',').map((value, index): [string, string] => [['baud', 'parity', 'data', 'stop'][index] ?? '', value]);
  });
  for (const [name, value] of pairs) {
    if (value === '' && name !== '') continue;
    const number = Number(value);
    if (name === 'baud') {
      const baud = baudOf(value);
      if (!baud) return fail('baud');
      next.baud = baud;
    } else if (name === 'parity' && value in PARITY_LETTERS) next.parity = PARITY_LETTERS[value];
    else if (name === 'data' && DATA_BITS.includes(number)) next.data = number;
    else if (name === 'stop' && STOP_BITS.includes(number)) next.stop = number;
    else if (name === 'xon' && value === 'on') next.flow = 'software';
    else if (name === 'xon' && value === 'off') next.flow = next.flow === 'software' ? 'none' : next.flow;
    else return fail('parameter', { value: value && name ? `${name}=${value}` : value });
  }
  return next;
};

export const mode = (args: string[]): CommandResult => {
  const { com1, lpt1 } = usePortsStore.getState().settings;
  const [first, ...others] = args.map((arg) => arg.toLowerCase());
  const options = others.filter((option) => option !== '/status');
  const hasSerial = isDeviceWorking('com1');
  const hasParallel = isDeviceWorking('lpt1');
  if (!first || first === '/status') {
    return { text: [...(hasParallel ? [parallelStatus(lpt1.number)] : []), ...(hasSerial ? [serialStatus(com1)] : []), consoleStatus()].join('\n') };
  }
  const [device, attached] = first.split(':');
  if (attached) options.unshift(attached);
  if (device === 'con') return options.length === 0 ? { text: consoleStatus() } : fail('unsupported');
  if (device === `lpt${lpt1.number}` && hasParallel) return options.length === 0 ? { text: parallelStatus(lpt1.number) } : fail('unsupported');
  if (!/^(com|lpt)\d+$/.test(device)) return fail('parameter', { value: args[0] });
  if (device !== `com${com1.number}` || !hasSerial) return fail('device', { device: device.toUpperCase() });
  const port = configure(com1, options);
  if ('failed' in port || 'text' in port) return port;
  if (options.length > 0) usePortsStore.getState().change({ com1: port as SerialPort });
  return { text: serialStatus(port as SerialPort) };
};
