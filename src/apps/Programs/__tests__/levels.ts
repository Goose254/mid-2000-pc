/**
 * Faux fichiers de niveaux du jeu complet, fabriqués en mémoire : le premier
 * épisode shareware, recopié sous les noms que le moteur attend. Rien n'est
 * enregistré, et aucun WAD du commerce ne sert.
 */
import { readFileSync } from 'node:fs';

export const SHAREWARE = 'programs/doom/wad/doom1.wad';
/** Une carte et ses dix morceaux. */
const MAP_LUMPS = 11;

interface Lump {
  name: string;
  data: Buffer;
}

const nameAt = (bytes: Buffer, at: number): string => bytes.toString('latin1', at, at + 8).replace(/\0.*$/s, '');

export const readLumps = (wad: Buffer): Lump[] =>
  Array.from({ length: wad.readInt32LE(4) }, (_, index) => {
    const entry = wad.readInt32LE(8) + index * 16;
    const start = wad.readInt32LE(entry);
    return { name: nameAt(wad, entry + 8), data: wad.subarray(start, start + wad.readInt32LE(entry + 4)) };
  });

export const writeWad = (lumps: Lump[], kind = 'IWAD'): Buffer => {
  const header = Buffer.alloc(12, kind, 'latin1');
  const table = Buffer.alloc(lumps.length * 16);
  let position = header.length;
  lumps.forEach(({ name, data }, index) => {
    table.writeInt32LE(position, index * 16);
    table.writeInt32LE(data.length, index * 16 + 4);
    table.write(name, index * 16 + 8, 'latin1');
    position += data.length;
  });
  header.writeInt32LE(lumps.length, 4);
  header.writeInt32LE(position, 8);
  return Buffer.concat([header, ...lumps.map(({ data }) => data), table]);
};

/** Ajoute des textures : la première, sous d'autres noms. */
const withTextures = (table: Buffer, names: string[]): Buffer => {
  const count = table.readInt32LE(0);
  const offsets = Array.from({ length: count }, (_, index) => table.readInt32LE(4 + index * 4));
  const records = table.subarray(4 + count * 4);
  const first = table.subarray(offsets[0], offsets[0] + 22 + table.readInt16LE(offsets[0] + 20) * 10);
  const added = names.map((name) => {
    const record = Buffer.from(first);
    record.fill(0, 0, 8).write(name, 0, 'latin1');
    return record;
  });
  const total = count + names.length;
  const head = Buffer.alloc(4 + total * 4);
  head.writeInt32LE(total, 0);
  offsets.forEach((offset, index) => head.writeInt32LE(offset + names.length * 4, 4 + index * 4));
  added.forEach((record, index) => head.writeInt32LE(head.length + records.length + index * record.length, 4 + (count + index) * 4));
  return Buffer.concat([head, records, ...added]);
};

/** Interrupteurs que le moteur cherche au départ, dans tous les épisodes. */
const switches = (): string[] =>
  [...readFileSync('programs/doom/engine/p_switch.c', 'latin1').matchAll(/\{"(SW1\w+)",\s*"(SW2\w+)",\s*[23]\}/g)].flatMap(([, off, on]) => [off, on]);

export const fakeLevels = (game: 'doom' | 'ultimate' | 'doom2'): Buffer => {
  const lumps = readLumps(readFileSync(SHAREWARE));
  const at = (name: string) => lumps.findIndex((lump) => lump.name === name);
  const copyMap = (from: string, to: string): Lump[] => [{ ...lumps[at(from)], name: to }, ...lumps.slice(at(from) + 1, at(from) + MAP_LUMPS)];
  const maps = Array.from({ length: 9 }, (_, index) => index + 1);
  const added =
    game === 'doom2'
      ? maps.flatMap((map) => copyMap(`E1M${map}`, `MAP0${map}`))
      : (game === 'doom' ? [2, 3] : [2, 3, 4]).flatMap((episode) => maps.flatMap((map) => copyMap(`E1M${map}`, `E${episode}M${map}`)));
  const music = ['D_E2M1', 'D_E3M1', 'D_E3M4', 'D_DM2TTL', 'D_RUNNIN'].map((name) => ({ ...lumps[at('D_E1M1')], name }));
  const menu = { ...lumps[at('M_EPI3')], name: 'M_EPI4' };
  const textures = lumps.map((lump) => (lump.name === 'TEXTURE1' ? { ...lump, data: withTextures(lump.data, ['SKY2', 'SKY3', 'SKY4', ...switches()]) } : lump));
  return writeWad([...textures, ...added, ...music, menu]);
};
