import type { FsNode } from '@/common/fs';
import { createFileNode } from '@/common/fs/tree';

/** Ce que Windows XP écrit sur une disquette de démarrage MS-DOS, avec les tailles d'origine. */
const FILES: [name: string, size: number, hidden?: true][] = [
  ['AUTOEXEC.BAT', 0], ['COMMAND.COM', 93040], ['CONFIG.SYS', 0], ['DISPLAY.SYS', 17175], ['EGA.CPI', 58870], ['EGA2.CPI', 58870], ['EGA3.CPI', 58753],
  ['IO.SYS', 116736, true], ['KEYB.COM', 21607], ['KEYBOARD.SYS', 34566], ['KEYBRD2.SYS', 31942], ['KEYBRD3.SYS', 31633], ['KEYBRD4.SYS', 13014],
  ['MODE.COM', 29239], ['MSDOS.SYS', 9, true],
];

export const bootDiskFiles = (now: number): FsNode[] =>
  FILES.map(([name, size, hidden]) => ({ ...createFileNode(name, '', now), size, ...(hidden && { hidden, readOnly: true }) }));
