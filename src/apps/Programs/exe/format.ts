/**
 * Un programme du disque virtuel : un module WebAssembly dont les sections
 * « custom » jouent le rôle des ressources d'un vrai `.exe`. `programs/build.mjs`
 * les écrit ; retirer ou ajouter une section ne touche pas au code.
 *
 * Les programmes d'Essayez-Moi qui agissent sur le Bureau lui-même n'ont pas de
 * code ici : une section `xp.native` nomme celui de `apps/Shareware`.
 */

export interface Bilingual {
  fr: string;
  en: string;
}

/** Section `xp.about` : la fiche du programme. */
export interface ProgramAbout {
  id: string;
  name: string;
  version: string;
  publisher: string;
  description: Bilingual;
  /** Nom du fichier une fois installé. */
  exe: string;
  /** Documents qu'il ouvre. */
  opens?: { extension: string; label: Bilingual };
}

/** Section `xp.setup` : présente, le fichier est un programme d'installation. */
export interface ProgramSetup {
  /** Nom du fichier téléchargé. */
  file: string;
  /** Dossier proposé dans « Program Files ». */
  folder: string;
  licence: Bilingual;
  readme: Bilingual;
  /** Fichiers de données posés à côté du programme (`exe/data.ts`). */
  data?: { name: string; size: number }[];
}

/** Section `xp.native` : le programme de `apps/Shareware` à lancer, et sa taille une fois installé. */
export interface NativeCode {
  id: string;
  size: number;
}

export interface ProgramFile {
  kind: 'program' | 'setup' | 'uninstaller';
  about: ProgramAbout;
  native?: NativeCode;
  /** Image de l'icône, en data URL. */
  icon: string;
  setup?: ProgramSetup;
}

const ABOUT = 'xp.about';
const ICON = 'xp.icon';
const SETUP = 'xp.setup';
const NATIVE = 'xp.native';
const UNINSTALL = 'xp.uninstall';
const HEADER = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];

export type ProgramBytes = Uint8Array;

interface Section {
  /** Nom d'une section « custom » ; vide pour les autres. */
  name: string;
  /** Bornes de la section entière. */
  start: number;
  end: number;
  /** Début de son contenu, après le nom. */
  content: number;
}

const readNumber = (bytes: ProgramBytes, from: number): [value: number, next: number] => {
  let value = 0;
  let offset = from;
  for (let shift = 0; shift < 35; shift += 7) {
    if (offset >= bytes.length) throw new Error('Fichier tronqué');
    const byte = bytes[offset++];
    value += (byte & 127) * 2 ** shift;
    if (byte < 128) return [value, offset];
  }
  throw new Error('Nombre trop long');
};

const readSections = (bytes: ProgramBytes): Section[] => {
  if (HEADER.some((byte, index) => bytes[index] !== byte)) throw new Error('Pas un programme');
  const sections: Section[] = [];
  let start = HEADER.length;
  while (start < bytes.length) {
    const [size, body] = readNumber(bytes, start + 1);
    const end = body + size;
    if (end > bytes.length) throw new Error('Fichier tronqué');
    let name = '';
    let content = body;
    if (bytes[start] === 0) {
      const [length, text] = readNumber(bytes, body);
      content = text + length;
      name = new TextDecoder().decode(bytes.subarray(text, content));
    }
    sections.push({ name, start, end, content });
    start = end;
  }
  return sections;
};

const writeNumber = (value: number): number[] => (value < 128 ? [value] : [(value & 127) | 128, ...writeNumber(value >>> 7)]);

const makeSection = (name: string, text: string): number[] => {
  const encoder = new TextEncoder();
  const label = encoder.encode(name);
  const body = [...writeNumber(label.length), ...label, ...encoder.encode(text)];
  return [0, ...writeNumber(body.length), ...body];
};

const join = (parts: ArrayLike<number>[]): ProgramBytes => {
  const joined = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  return joined;
};

/** Lit la fiche d'un fichier ; `null` s'il n'est pas, ou plus, un programme valide. */
export const parseProgram = (bytes: ProgramBytes): ProgramFile | null => {
  try {
    const sections = readSections(bytes);
    const text = (name: string): string | undefined => {
      const section = sections.find((candidate) => candidate.name === name);
      return section && new TextDecoder().decode(bytes.subarray(section.content, section.end));
    };
    const about = text(ABOUT);
    if (!about || !WebAssembly.validate(bytes)) return null;
    const setup = text(SETUP);
    const native = text(NATIVE);
    return {
      kind: setup ? 'setup' : text(UNINSTALL) === undefined ? 'program' : 'uninstaller',
      about: JSON.parse(about) as ProgramAbout,
      icon: `data:image/svg+xml,${encodeURIComponent(text(ICON) ?? '')}`,
      ...(setup && { setup: JSON.parse(setup) as ProgramSetup }),
      ...(native && { native: JSON.parse(native) as NativeCode }),
    };
  } catch {
    return null;
  }
};

/** Programme sans code à lui, prêt à télécharger ; sans `setup`, il se lance directement. */
export const nativeProgram = ({ about, icon, native, setup }: { about: ProgramAbout; icon: string; native: NativeCode; setup?: ProgramSetup }): ProgramBytes =>
  join([
    HEADER,
    makeSection(ABOUT, JSON.stringify(about)),
    makeSection(ICON, icon),
    makeSection(NATIVE, JSON.stringify(native)),
    ...(setup ? [makeSection(SETUP, JSON.stringify(setup))] : []),
  ]);

/** Le programme seul, tel que l'installation le pose sur le disque. */
export const withoutSetup = (bytes: ProgramBytes): ProgramBytes =>
  join([HEADER, ...readSections(bytes).filter(({ name }) => name !== SETUP).map(({ start, end }) => bytes.subarray(start, end))]);

/** Son désinstalleur : la fiche et l'icône, sans le code. */
export const uninstallerOf = (bytes: ProgramBytes): ProgramBytes =>
  join([
    HEADER,
    ...readSections(bytes).filter(({ name }) => name === ABOUT || name === ICON).map(({ start, end }) => bytes.subarray(start, end)),
    makeSection(UNINSTALL, ''),
  ]);
