/** Données du Registre en octets, et fichiers `.reg` : lecture et écriture. */
import type { RegistryValue, ValueType } from './registry';

type Data = Pick<RegistryValue, 'type' | 'data'>;

const utf16 = (text: string): number[] => [...text].flatMap((_, index) => [text.charCodeAt(index) & 255, text.charCodeAt(index) >> 8]);
const fromUtf16 = (bytes: number[]): string => {
  let text = '';
  for (let index = 0; index + 1 < bytes.length; index += 2) text += String.fromCharCode(bytes[index] | (bytes[index + 1] << 8));
  return text;
};

const hex = (value: number, digits = 2): string => value.toString(16).padStart(digits, '0');

export const toBytes = ({ type, data }: Data): number[] => {
  switch (type) {
    case 'REG_DWORD':
      return [0, 8, 16, 24].map((shift) => (Number(data) >>> shift) & 255);
    case 'REG_BINARY':
      return (String(data).match(/[0-9a-f]{2}/gi) ?? []).map((byte) => parseInt(byte, 16));
    case 'REG_MULTI_SZ':
      return utf16(`${String(data).split('\n').filter(Boolean).map((line) => `${line}\0`).join('')}\0`);
    default:
      return utf16(`${data}\0`);
  }
};

export const fromBytes = (type: ValueType, bytes: number[]): string | number => {
  switch (type) {
    case 'REG_DWORD':
      return bytes.slice(0, 4).reduce((sum, byte, index) => sum + byte * 256 ** index, 0);
    case 'REG_BINARY':
      return bytes.map((byte) => hex(byte)).join(' ');
    case 'REG_MULTI_SZ':
      return fromUtf16(bytes).split('\0').filter(Boolean).join('\n');
    default:
      return fromUtf16(bytes).split('\0')[0];
  }
};

/** Types écrits en octets dans un fichier `.reg`, et leur numéro. */
const HEX_TYPES: Partial<Record<ValueType, string>> = { REG_BINARY: 'hex', REG_EXPAND_SZ: 'hex(2)', REG_MULTI_SZ: 'hex(7)' };

const quote = (value: string) => `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const unquote = (value: string) => value.replace(/\\(.)/g, '$1');

const formatEntry = (value: RegistryValue): string => {
  const name = value.name ? quote(value.name) : '@';
  const prefix = HEX_TYPES[value.type];
  if (prefix) {
    // Comme Windows, 80 colonnes au plus : la suite passe à la ligne derrière une barre oblique.
    let line = `${name}=${prefix}:`;
    const lines: string[] = [];
    toBytes(value).forEach((byte, index, bytes) => {
      const cell = `${hex(byte)}${index < bytes.length - 1 ? ',' : ''}`;
      if (line.length + cell.length > 77) {
        lines.push(`${line}\\`);
        line = '  ';
      }
      line += cell;
    });
    return [...lines, line].join('\n');
  }
  return `${name}=${value.type === 'REG_DWORD' ? `dword:${hex(Number(value.data), 8)}` : quote(String(value.data))}`;
};

export const formatRegFile = (keys: string[], values: RegistryValue[]): string => {
  const sections = keys.map((key) => [`[${key}]`, ...values.filter(({ path }) => path === key).map(formatEntry)].join('\n'));
  return `Windows Registry Editor Version 5.00\n\n${sections.join('\n\n')}\n`;
};

export type RegCommand =
  | { kind: 'key'; path: string }
  | { kind: 'deleteKey'; path: string }
  | { kind: 'value'; value: RegistryValue }
  | { kind: 'deleteValue'; path: string; name: string };

const readData = (text: string): Data | null => {
  const string = /^"((?:[^"\\]|\\.)*)"$/.exec(text);
  if (string) return { type: 'REG_SZ', data: unquote(string[1]) };
  const dword = /^dword:([0-9a-f]{1,8})$/i.exec(text);
  if (dword) return { type: 'REG_DWORD', data: parseInt(dword[1], 16) };
  const bytes = /^(hex(?:\([0-9a-f]+\))?):([0-9a-f,\s]*)$/i.exec(text);
  if (!bytes) return null;
  const type = (Object.keys(HEX_TYPES) as ValueType[]).find((other) => HEX_TYPES[other] === bytes[1].toLowerCase());
  return type ? { type, data: fromBytes(type, (bytes[2].match(/[0-9a-f]+/gi) ?? []).map((byte) => parseInt(byte, 16))) } : null;
};

/** Ce que demande un fichier `.reg` ; `null` si ce n'en est pas un. */
export const parseRegFile = (text: string): RegCommand[] | null => {
  const [header, ...lines] = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\\\n\s*/g, '').split('\n');
  if (!/^(Windows Registry Editor Version 5\.00|REGEDIT4)\s*$/.test(header)) return null;
  const commands: RegCommand[] = [];
  let path = '';
  for (const line of lines.map((other) => other.trim())) {
    const key = /^\[(-?)(.+)\]$/.exec(line);
    if (key) {
      path = key[1] ? '' : key[2];
      commands.push(key[1] ? { kind: 'deleteKey', path: key[2] } : { kind: 'key', path });
      continue;
    }
    const entry = /^(?:@|"((?:[^"\\]|\\.)*)")\s*=\s*(.*)$/.exec(line);
    if (!entry || path === '') continue;
    const name = unquote(entry[1] ?? '');
    if (entry[2] === '-') {
      commands.push({ kind: 'deleteValue', path, name });
      continue;
    }
    const data = readData(entry[2]);
    if (data) commands.push({ kind: 'value', value: { path, name, ...data } });
  }
  return commands;
};
