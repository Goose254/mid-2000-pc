/**
 * Disquette de 1,44 Mo telle que la lit un vrai système : ses 2 880 secteurs,
 * en FAT12. L'arbre de la simulation passe par là pour entrer dans
 * l'émulateur, et pour en revenir. Fonctions pures.
 */

export interface FatFile {
  name: string;
  bytes: Uint8Array;
  /** Dernière modification, en millisecondes. */
  time: number;
  readOnly?: boolean;
  hidden?: boolean;
}

export interface FatFolder {
  name: string;
  children: FatEntry[];
  time: number;
  readOnly?: boolean;
  hidden?: boolean;
}

export type FatEntry = FatFile | FatFolder;

export interface FatVolume {
  label: string;
  children: FatEntry[];
}

const SECTOR = 512;
const TRACK_SECTORS = 18;
const HEADS = 2;
export const FLOPPY_SECTORS = 2880;
const FAT_SECTORS = 9;
const ROOT_ENTRIES = 224;
const ENTRY = 32;
const ROOT_START = (1 + 2 * FAT_SECTORS) * SECTOR;
const DATA_START = ROOT_START + ROOT_ENTRIES * ENTRY;
/** Un secteur par bloc ; les deux premiers numéros sont réservés. */
const LAST_CLUSTER = FLOPPY_SECTORS - DATA_START / SECTOR + 1;
const CHAIN_END = 0xfff;

const READ_ONLY = 0x01;
const HIDDEN = 0x02;
const LABEL = 0x08;
const FOLDER = 0x10;
const LONG_NAME = 0x0f;
const DELETED = 0xe5;
/** Lettres minuscules qu'un nom court signale sans nom long. */
const LOWER_NAME = 0x08;
const LOWER_EXTENSION = 0x10;

/** Où se rangent les treize lettres d'un morceau de nom long. */
const LETTERS = [1, 3, 5, 7, 9, 14, 16, 18, 20, 22, 24, 28, 30];

export const isFatFolder = (entry: FatEntry): entry is FatFolder => 'children' in entry;

const checksum = (short: Uint8Array): number => short.reduce((sum, byte) => (((sum & 1) << 7) + (sum >> 1) + byte) & 0xff, 0);

const timeOf = (time: number, date: number): number =>
  new Date(1980 + (date >> 9), ((date >> 5) & 15) - 1, date & 31, time >> 11, (time >> 5) & 63, (time & 31) * 2).getTime();

const stampOf = (milliseconds: number): [time: number, date: number] => {
  const moment = new Date(milliseconds);
  const year = Math.min(127, Math.max(0, moment.getFullYear() - 1980));
  return [
    (moment.getHours() << 11) | (moment.getMinutes() << 5) | (moment.getSeconds() >> 1),
    (year << 9) | ((moment.getMonth() + 1) << 5) | moment.getDate(),
  ];
};

/** Contenu d'une disquette ; `null` si ce n'en est pas une. */
export const readFloppy = (image: Uint8Array): FatVolume | null => {
  const view = new DataView(image.buffer, image.byteOffset, image.byteLength);
  const isFloppy = image.length >= FLOPPY_SECTORS * SECTOR && image[510] === 0x55 && image[511] === 0xaa && view.getUint16(11, true) === SECTOR && image[13] === 1 && view.getUint16(17, true) === ROOT_ENTRIES && view.getUint16(22, true) === FAT_SECTORS;
  if (!isFloppy) return null;

  const next = (cluster: number): number => {
    const pair = view.getUint16(SECTOR + cluster + (cluster >> 1), true);
    return cluster & 1 ? pair >> 4 : pair & 0xfff;
  };
  /** Suit les blocs d'un fichier ; une chaîne abîmée s'arrête au lieu de tourner en rond. */
  const read = (first: number): Uint8Array => {
    const blocks: Uint8Array[] = [];
    for (let cluster = first; cluster >= 2 && cluster <= LAST_CLUSTER && blocks.length < LAST_CLUSTER; cluster = next(cluster)) {
      const start = DATA_START + (cluster - 2) * SECTOR;
      blocks.push(image.subarray(start, start + SECTOR));
    }
    const bytes = new Uint8Array(blocks.length * SECTOR);
    blocks.forEach((block, index) => bytes.set(block, index * SECTOR));
    return bytes;
  };

  const decoder = new TextDecoder('ibm866');
  let label = '';

  const readFolder = (raw: Uint8Array, depth: number): FatEntry[] => {
    const entries: FatEntry[] = [];
    const rows = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    let long: { text: string; sum: number } | null = null;
    for (let at = 0; at + ENTRY <= raw.length && raw[at] !== 0; at += ENTRY) {
      if (raw[at] === DELETED) {
        long = null;
        continue;
      }
      const attributes = raw[at + 11];
      if (attributes === LONG_NAME) {
        const letters = LETTERS.map((offset) => rows.getUint16(at + offset, true));
        const end = letters.indexOf(0);
        const text = String.fromCharCode(...(end < 0 ? letters : letters.slice(0, end)));
        // Le dernier morceau vient en premier, et le signale.
        long = { text: raw[at] & 0x40 || !long ? text : text + long.text, sum: raw[at + 13] };
        continue;
      }
      const short = raw.subarray(at, at + 11);
      const [base, extension] = [short.subarray(0, 8), short.subarray(8, 11)].map((part) => decoder.decode(part).trimEnd());
      const flags = raw[at + 12];
      const shortName = (flags & LOWER_NAME ? base.toLowerCase() : base) + (extension && `.${flags & LOWER_EXTENSION ? extension.toLowerCase() : extension}`);
      const name = long && long.sum === checksum(short) ? long.text : shortName;
      long = null;
      if (attributes & LABEL) {
        if (depth === 0) label = decoder.decode(short).trimEnd();
        continue;
      }
      if (base === '.' || base === '..') continue;
      const common = {
        name,
        time: timeOf(rows.getUint16(at + 22, true), rows.getUint16(at + 24, true)),
        ...(attributes & READ_ONLY && { readOnly: true }),
        ...(attributes & HIDDEN && { hidden: true }),
      };
      const bytes = read(rows.getUint16(at + 26, true));
      if (attributes & FOLDER) entries.push({ ...common, children: depth < 16 ? readFolder(bytes, depth + 1) : [] });
      else entries.push({ ...common, bytes: bytes.subarray(0, rows.getUint32(at + 28, true)) });
    }
    return entries;
  };

  const children = readFolder(image.subarray(ROOT_START, DATA_START), 0);
  return { label, children };
};

const SHORT = /^[A-Z0-9!#$%&'()@^_`{}~-]{1,8}(\.[A-Z0-9!#$%&'()@^_`{}~-]{1,3})?$/;

const padded = (base: string, extension: string): Uint8Array =>
  Uint8Array.from(base.padEnd(8) + extension.padEnd(3), (character) => character.charCodeAt(0));

/** Nom court d'une entrée, unique dans son dossier : `Mes photos` devient `MESPHO~1`. */
const shortNameOf = (name: string, used: Set<string>): Uint8Array => {
  if (SHORT.test(name)) {
    const [base, extension = ''] = name.split('.');
    return padded(base, extension);
  }
  const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f. ]/g, '').toUpperCase().replace(/[^A-Z0-9!#$%&'()@^_`{}~-]/g, '_');
  const dot = name.lastIndexOf('.');
  const base = plain(dot > 0 ? name.slice(0, dot) : name) || '_';
  const extension = dot > 0 ? plain(name.slice(dot + 1)).slice(0, 3) : '';
  for (let rank = 1; ; rank += 1) {
    const tail = `~${rank}`;
    const short = base.slice(0, 8 - tail.length) + tail;
    const full = extension ? `${short}.${extension}` : short;
    if (used.has(full)) continue;
    used.add(full);
    return padded(short, extension);
  }
};

/** Lignes d'un dossier que prend une entrée : son nom long s'il en faut un, puis la sienne. */
const rowsOf = ({ name }: FatEntry): number => (SHORT.test(name) ? 0 : Math.ceil(name.length / LETTERS.length)) + 1;

/** Secteur de démarrage d'une disquette sans système. */
const plainBoot = (): Uint8Array => {
  const boot = new Uint8Array(SECTOR);
  const view = new DataView(boot.buffer);
  boot.set([0xeb, 0x3c, 0x90, ...new TextEncoder().encode('MSDOS5.0')]);
  view.setUint16(11, SECTOR, true);
  boot[13] = 1;
  view.setUint16(14, 1, true);
  boot[16] = 2;
  view.setUint16(17, ROOT_ENTRIES, true);
  view.setUint16(19, FLOPPY_SECTORS, true);
  boot[21] = 0xf0;
  view.setUint16(22, FAT_SECTORS, true);
  view.setUint16(24, TRACK_SECTORS, true);
  view.setUint16(26, HEADS, true);
  boot[38] = 0x29;
  view.setUint32(39, 0x20051013, true);
  boot.set(new TextEncoder().encode('NO NAME    FAT12   '), 43);
  boot.set([0x55, 0xaa], 510);
  return boot;
};

export class FloppyFullError extends Error {}

interface Place {
  /** Premier bloc ; zéro pour un fichier vide, qui n'en a pas. */
  first: number;
  count: number;
  path: string;
}

/** Place de chaque entrée : les fichiers se suivent, dans l'ordre de l'arbre. */
const placesOf = (children: FatEntry[]): Map<FatEntry, Place> => {
  const places = new Map<FatEntry, Place>();
  let free = 2;
  const place = (entry: FatEntry, folder: string): void => {
    const path = folder + entry.name;
    const length = isFatFolder(entry) ? entry.children.reduce((sum, child) => sum + rowsOf(child), 2) * ENTRY : entry.bytes.length;
    const count = Math.ceil(length / SECTOR);
    if (free + count - 1 > LAST_CLUSTER) throw new FloppyFullError('Disquette pleine');
    places.set(entry, { first: count > 0 ? free : 0, count, path });
    free += count;
    if (isFatFolder(entry)) entry.children.forEach((child) => place(child, `${path}/`));
  };
  children.forEach((child) => place(child, ''));
  return places;
};

/** À qui est chaque secteur de cette disquette : un chemin, ou `null` pour le système de fichiers et la place libre. */
export const sectorOwners = ({ children }: FatVolume): (string | null)[] => {
  const owners = Array<string | null>(FLOPPY_SECTORS).fill(null);
  placesOf(children).forEach(({ first, count, path }) => owners.fill(path, DATA_START / SECTOR + first - 2, DATA_START / SECTOR + first - 2 + count));
  return owners;
};

/** Disquette qui porte ce contenu ; `boot` est le secteur de démarrage d'un système. */
export const writeFloppy = ({ label, children }: FatVolume, boot: Uint8Array = plainBoot()): Uint8Array => {
  const image = new Uint8Array(FLOPPY_SECTORS * SECTOR);
  const view = new DataView(image.buffer);
  const chains = new Uint16Array(LAST_CLUSTER + 1);
  chains.set([0xff0, CHAIN_END]);
  const places = placesOf(children);
  places.forEach(({ first, count }) => {
    for (let cluster = first; cluster < first + count; cluster += 1) chains[cluster] = cluster === first + count - 1 ? CHAIN_END : cluster + 1;
  });
  const offsetOf = (cluster: number): number => DATA_START + (cluster - 2) * SECTOR;

  const writeRow = (at: number, short: Uint8Array, attributes: number, time: number, cluster: number, size: number): void => {
    image.set(short, at);
    image[at + 11] = attributes;
    const [hour, day] = stampOf(time);
    [14, 22].forEach((offset) => view.setUint16(at + offset, hour, true));
    [16, 18, 24].forEach((offset) => view.setUint16(at + offset, day, true));
    view.setUint16(at + 26, cluster, true);
    view.setUint32(at + 28, size, true);
  };

  /** Écrit les entrées d'un dossier à partir de `start` ; `parent` est son propre bloc, zéro pour la racine. */
  const writeEntries = (entries: FatEntry[], start: number, parent: number): void => {
    // Les noms déjà courts gardent le leur ; les autres s'écartent.
    const used = new Set(entries.map(({ name }) => name).filter((name) => SHORT.test(name)));
    let at = start;
    for (const entry of entries) {
      const short = shortNameOf(entry.name, used);
      const parts = rowsOf(entry) - 1;
      for (let part = parts; part > 0; part -= 1, at += ENTRY) {
        image[at] = part | (part === parts ? 0x40 : 0);
        image[at + 11] = LONG_NAME;
        image[at + 13] = checksum(short);
        LETTERS.forEach((offset, index) => {
          const rank = (part - 1) * LETTERS.length + index;
          view.setUint16(at + offset, rank < entry.name.length ? entry.name.charCodeAt(rank) : rank === entry.name.length ? 0 : 0xffff, true);
        });
      }
      const attributes = (entry.readOnly ? READ_ONLY : 0) | (entry.hidden ? HIDDEN : 0);
      const { first: cluster } = places.get(entry)!;
      if (isFatFolder(entry)) {
        writeRow(at, short, attributes | FOLDER, entry.time, cluster, 0);
        writeRow(offsetOf(cluster), padded('.', ''), FOLDER, entry.time, cluster, 0);
        writeRow(offsetOf(cluster) + ENTRY, padded('..', ''), FOLDER, entry.time, parent, 0);
        writeEntries(entry.children, offsetOf(cluster) + 2 * ENTRY, cluster);
      } else {
        if (cluster > 0) image.set(entry.bytes, offsetOf(cluster));
        writeRow(at, short, attributes, entry.time, cluster, entry.bytes.length);
      }
      at += ENTRY;
    }
  };

  image.set(boot.subarray(0, SECTOR));
  const title = shortLabel(label);
  if (children.reduce((sum, child) => sum + rowsOf(child), title ? 1 : 0) > ROOT_ENTRIES) throw new FloppyFullError('Racine pleine');
  if (title) writeRow(ROOT_START, title, LABEL, Date.now(), 0, 0);
  writeEntries(children, ROOT_START + (title ? ENTRY : 0), 0);

  for (let cluster = 0; cluster <= LAST_CLUSTER; cluster += 1) {
    const at = SECTOR + cluster + (cluster >> 1);
    const pair = view.getUint16(at, true);
    view.setUint16(at, cluster & 1 ? (pair & 0x000f) | (chains[cluster] << 4) : (pair & 0xf000) | chains[cluster], true);
  }
  image.copyWithin((1 + FAT_SECTORS) * SECTOR, SECTOR, (1 + FAT_SECTORS) * SECTOR);
  return image;
};

/** Nom de volume, en onze lettres ; `null` s'il n'y en a pas. */
const shortLabel = (label: string): Uint8Array | null => {
  const plain = label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^\x20-\x7e]/g, '_').slice(0, 11);
  return plain.trim() ? padded(plain.slice(0, 8), plain.slice(8)) : null;
};
