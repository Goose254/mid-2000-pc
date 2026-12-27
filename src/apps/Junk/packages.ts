/** Fabrique leurs fichiers `.exe` et ce que leur installation inscrit. */
import i18n from 'i18next';

import { programContent } from '@/apps/Programs/exe/binary';
import { nativeProgram, uninstallerOf } from '@/apps/Programs/exe/format';
import { getBaseName, getParentPath } from '@/common/fs';
import type { InstalledProgram } from '@/common/stores/installedProgramsStore';
import { JUNK, JunkId, nativeId } from './catalog';

const drawings = import.meta.glob<string>('./icons/*.svg', { eager: true, query: '?raw', import: 'default' });
const iconOf = (id: JunkId): string => drawings[`./icons/${id}.svg`].trim();
export const iconUrl = (id: JunkId): string => `data:image/svg+xml,${encodeURIComponent(iconOf(id))}`;

const nameOf = (id: JunkId): string => (i18n.exists(`Junk:name.${id}`) ? i18n.t(`Junk:name.${id}`) : JUNK[id].name);

const bytesOf = (id: JunkId): Uint8Array => {
  const { version, publisher, exe, size } = JUNK[id];
  const description = { fr: i18n.t(`Junk:description.${id}`, { lng: 'fr' }), en: i18n.t(`Junk:description.${id}`, { lng: 'en' }) };
  return nativeProgram({ about: { id: nativeId(id), name: nameOf(id), version, publisher, description, exe: getBaseName(exe) }, icon: iconOf(id), native: { id: nativeId(id), size } });
};

export interface PackedFile {
  path: string;
  content: string;
  dataUrl: string;
}

const pack = (id: JunkId): PackedFile => ({ path: JUNK[id].exe, ...programContent(bytesOf(id), JUNK[id].size) });

/** Les fichiers d'un programme et sa fiche dans « Ajout/Suppression de programmes » ; `service` et `papa` n'en ont pas. */
export const packageOf = (id: JunkId, installedAt: number): { files: PackedFile[]; record: InstalledProgram | null } => {
  const program = pack(id);
  if (id === 'service' || id === 'papa') return { files: [program], record: null };
  const folder = getParentPath(program.path)!;
  const remover = id === 'titan' ? pack('platine') : { path: `${folder}\\unins000.exe`, ...programContent(uninstallerOf(bytesOf(id))) };
  const { version, publisher, size } = JUNK[id];
  return {
    files: [program, remover],
    record: { id: nativeId(id), name: nameOf(id), version, publisher, folder, exe: program.path, uninstaller: remover.path, files: [program.path, remover.path], folders: [folder], size, installedAt },
  };
};
