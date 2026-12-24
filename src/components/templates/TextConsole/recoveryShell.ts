/** Console de récupération : le CD de Windows y répare un Windows qui ne démarre plus. */
import i18n from 'i18next';

import { BOOT_INI_PATH } from '@/common/bootIni';
import { parseBootIni } from '@/common/boot/bootTarget';
import { administratorPassword, blankPartition, hasWindows, installFile } from '@/common/boot/install';
import { hasWildcard, matchPaths, resolvePath } from '@/apps/CommandPrompt/shellPaths';
import { childPath, compressedName, FsAttributes, FsDirEntry, FsError, getBaseName, getParentPath, isRoot, mediumIn, SYSTEM32, useFsStore } from '@/common/fs';
import type { DriveLetter } from '@/common/fs';
import { changeService, SERVICES, ServiceId, serviceState, StartupType } from '@/common/stores/servicesStore';
import { tried } from '@/common/tips/triedStore';
import type { ConsoleProgram, ConsoleReply } from './program';

const WINDOWS = 'C:\\WINDOWS';
const START_TYPES: Record<string, StartupType> = { SERVICE_AUTO_START: 'auto', SERVICE_DEMAND_START: 'manual', SERVICE_DISABLED: 'disabled' };

const t = (key: string, options: Record<string, unknown> = {}): string => i18n.t(`TextConsole:recovery.${key}`, { ...options, interpolation: { escapeValue: false } });
const error = (key: string, options?: Record<string, unknown>): ConsoleReply => ({ text: `${t(`error.${key}`, options)}\n` });
const fs = () => useFsStore.getState();

const startTypeName = (startup: StartupType): string => Object.keys(START_TYPES).find((name) => START_TYPES[name] === startup)!;
const isYes = (reply: string): boolean => /^[oy]/i.test(reply.trim());

export class RecoveryShell implements ConsoleProgram {
  /** `null` tant que la session n'est pas ouverte. */
  private cwd: string | null = null;
  private attempts = 0;

  get more(): string {
    return t('more');
  }

  get prompt(): string {
    return this.cwd === null ? '' : `${this.cwd}>`;
  }

  start(): ConsoleReply {
    const reply = this.logon();
    return { ...reply, text: `${t('banner')}\n${reply.text ?? ''}` };
  }

  private logon(): ConsoleReply {
    // Sans Windows à réparer, la console s'ouvre à la racine du disque.
    if (!hasWindows(fs().root)) {
      this.cwd = 'C:\\';
      return {};
    }
    const answer = (reply: string): ConsoleReply => {
      if (reply.trim() === '') return { exit: true };
      return reply.trim() === '1' ? this.askPassword() : { text: `${t('badInstallation')}\n`, ask: { question: t('whichInstallation'), answer } };
    };
    return { text: `\n1: ${WINDOWS}\n`, ask: { question: t('whichInstallation'), answer } };
  }

  private askPassword(): ConsoleReply {
    return {
      ask: {
        question: t('password'),
        isSecret: true,
        answer: (reply) => {
          if (reply === administratorPassword()) {
            this.cwd = WINDOWS;
            return {};
          }
          this.attempts += 1;
          if (this.attempts >= 3) return { text: t('tooManyAttempts'), ask: { question: t('pressEnter'), answer: () => ({ exit: true }) } };
          return { ...this.askPassword(), text: t('badPassword') };
        },
      },
    };
  }

  run(line: string): ConsoleReply {
    const [, name = '', rest = ''] = line.trim().match(/^([a-z]:$|[a-z]+)(.*)$/i) ?? [];
    if (line.trim() === '') return {};
    if (/^[a-z]:$/i.test(name)) return this.changeDirectory(`${name}\\`);
    const args = (rest.match(/"[^"]*"|[^\s"]+/g) ?? []).map((part) => part.replace(/"/g, ''));
    const key = name.toLowerCase();
    const command = this.commands[key];
    if (!command || !/^($|[\s\\./])/.test(rest)) return error('unknown');
    if (args.includes('/?')) return this.help(key);
    try {
      return command(args);
    } catch (failure) {
      if (!(failure instanceof FsError)) throw failure;
      return error({ ENOENT: 'notFound', EINVAL: 'syntax', ENOTREADY: 'noDisk', EUNFORMATTED: 'noDisk' }[failure.code as string] ?? 'denied');
    }
  }

  private readonly commands: Record<string, (args: string[]) => ConsoleReply> = {
    attrib: (args) => this.attrib(args),
    batch: () => error('denied'),
    bootcfg: (args) => this.bootcfg(args[0]?.toLowerCase()),
    cd: (args) => this.changeDirectory(args[0]),
    chdir: (args) => this.changeDirectory(args[0]),
    chkdsk: (args) => this.checkDisk(args),
    cls: () => ({ clear: true }),
    copy: (args) => this.copy(args, false),
    del: (args) => this.delete(args[0]),
    delete: (args) => this.delete(args[0]),
    dir: (args) => this.dir(args[0] ?? '.'),
    disable: ([service]) => this.setService(service, 'SERVICE_DISABLED', 'disable'),
    enable: ([service, type]) => this.setService(service, type, 'enable'),
    exit: () => ({ exit: true }),
    expand: (args) => this.copy(args.filter((arg) => arg.toLowerCase() !== '/y'), true),
    fixboot: ([drive = 'C:']) => this.fixBoot(drive),
    fixmbr: () => this.fixMbr(),
    format: (args) => this.format(args),
    help: ([name]) => this.help(name?.toLowerCase()),
    listsvc: () => ({
      pages: true,
      text: `${(Object.keys(SERVICES) as ServiceId[]).map((id) => `${id.padEnd(20)}${t(`startup.${serviceState(id).startup}`).padEnd(12)}${i18n.t(`Administration:service.${id}.name`)}`).join('\n')}\n`,
    }),
    logon: () => {
      this.attempts = 0;
      return this.logon();
    },
    map: () => this.map(),
    md: (args) => this.makeDirectory(args[0]),
    mkdir: (args) => this.makeDirectory(args[0]),
    more: (args) => this.type(args[0]),
    rd: (args) => this.removeDirectory(args[0]),
    ren: (args) => this.rename(args),
    rename: (args) => this.rename(args),
    rmdir: (args) => this.removeDirectory(args[0]),
    set: () => error('setDisabled'),
    systemroot: () => this.changeDirectory(WINDOWS),
    type: (args) => this.type(args[0]),
  };

  private help(name?: string): ConsoleReply {
    if (name) return name in this.commands ? { pages: true, text: `${t(`help.${{ chdir: 'cd', delete: 'del', mkdir: 'md', rmdir: 'rd', rename: 'ren', more: 'type' }[name] ?? name}`)}\n` } : error('unknown');
    const names = Object.keys(this.commands).map((command) => command.toUpperCase());
    const height = Math.ceil(names.length / 5);
    const rows = Array.from({ length: height }, (_, row) => names.filter((__, index) => index % height === row).map((command) => command.padEnd(14)).join(''));
    return { text: `${t('helpIntro')}\n\n${rows.join('\n')}\n` };
  }

  // --- Chemins ------------------------------------------------------------------

  /** La console n'ouvre que les racines, `C:\WINDOWS` et les disques amovibles. */
  private isAllowed(path: string): boolean {
    if (!path.startsWith('C:')) return true;
    const isInside = path.toLowerCase() === WINDOWS.toLowerCase() || path.toLowerCase().startsWith(`${WINDOWS.toLowerCase()}\\`);
    return isRoot(path) || isInside;
  }

  private resolve(typed: string): string | null {
    return resolvePath(this.cwd ?? 'C:\\', typed);
  }

  /** Vérifie un chemin où lire ou écrire un fichier : son dossier doit être permis. */
  private refusal(path: string | null): ConsoleReply | null {
    if (path === null) return error('badPath');
    const drive = path.slice(0, 2) as DriveLetter;
    if (drive !== 'C:' && !mediumIn(fs().media, drive)?.root) return error(['A:', 'D:', 'E:'].includes(drive) ? 'noDisk' : 'badDrive');
    if (drive === 'C:' && fs().root.fileSystem === 'none') return error('noDisk');
    return this.isAllowed(getParentPath(path) ?? path) ? null : error('denied');
  }

  private changeDirectory(typed?: string): ConsoleReply {
    if (!typed) return { text: `${this.cwd}\n` };
    const path = this.resolve(typed);
    const refused = this.refusal(path);
    if (refused) return refused;
    const [real] = matchPaths(this.cwd ?? 'C:\\', typed);
    if (!real) return error('notFound');
    if (fs().stat(real)?.type !== 'folder') return error('notDirectory');
    if (!this.isAllowed(real)) return error('denied');
    this.cwd = real;
    return {};
  }

  // --- Fichiers -----------------------------------------------------------------

  private dir(typed: string): ConsoleReply {
    const path = this.resolve(typed);
    const refused = this.refusal(path);
    if (refused || !path) return refused ?? error('badPath');
    const isFolder = !hasWildcard(typed) && fs().stat(path)?.type === 'folder';
    const folder = isFolder ? path : getParentPath(path) ?? path;
    if (!this.isAllowed(folder)) return error('denied');
    const matched = new Set(isFolder ? [] : matchPaths(this.cwd ?? 'C:\\', typed));
    const entries = fs().readDir(folder).filter((entry) => isFolder || matched.has(entry.path));
    if (entries.length === 0 && !isFolder) return error('noMatch');
    const rows = entries.map((entry) => {
      const date = new Intl.DateTimeFormat(i18n.language, { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }).format(entry.modifiedAt).replace(',', '');
      return `${date.padEnd(18)}${this.flags(entry)}  ${String(entry.size).padStart(10)} ${entry.name}`;
    });
    const drive = folder[0];
    const label = drive === 'C' ? fs().root.label : mediumIn(fs().media, `${drive}:` as DriveLetter)?.root?.label;
    const files = entries.filter(({ type }) => type === 'file');
    return {
      pages: true,
      text: [
        t(label ? 'volume' : 'volumeNoName', { drive, label }), t('serial'), '', t('directoryOf', { path: folder }), '', ...rows,
        t('files', { count: entries.length, bytes: files.reduce((sum, { size }) => sum + size, 0) }), t('free', { bytes: this.freeBytes(folder) }), '',
      ].join('\n'),
    };
  }

  private flags({ type, readOnly, hidden }: FsDirEntry): string {
    return `${type === 'folder' ? 'd' : '-'}${type === 'file' ? 'a' : '-'}-${readOnly ? 'r' : '-'}${hidden ? 'h' : '-'}${hidden && readOnly ? 's' : '-'}--`;
  }

  private freeBytes(path: string): number {
    if (path.startsWith('C:')) return (fs().root.capacity ?? 40 * 1024 ** 3) - Math.round(1.4 * 1024 ** 3);
    const medium = mediumIn(fs().media, path.slice(0, 2) as DriveLetter);
    return medium?.kind === 'floppy' ? medium.capacity : 0;
  }

  private type(typed?: string): ConsoleReply {
    if (!typed) return error('parameter');
    const path = this.resolve(typed);
    const refused = this.refusal(path);
    if (refused) return refused;
    if (fs().stat(path!)?.type !== 'file') return error('fileNotFound');
    return { pages: true, text: `${fs().readFile(path!).replace(/\r\n/g, '\n')}\n` };
  }

  /** `copy` garde le nom donné ; `expand` rend son nom d'origine au fichier compressé. */
  private copy([from, to = '.']: string[], isExpanding: boolean): ConsoleReply {
    if (!from) return error('parameter');
    if (hasWildcard(from)) return error('noWildcards');
    const source = this.resolve(from);
    const target = this.resolve(to);
    const refused = this.refusal(source) ?? this.refusal(target);
    if (refused) return refused;
    if (!target!.startsWith('C:')) return error('denied');
    const file = fs().node(source!);
    if (!file) return error('fileNotFound');
    if (file.type === 'folder') return error('noWildcards');

    const original = Object.keys(SYSTEM32).find((name) => source!.startsWith('D:') && compressedName(name) === file.name.toUpperCase());
    const isFolder = fs().stat(target!)?.type === 'folder';
    if (isFolder && !this.isAllowed(target!)) return error('denied');
    const name = isFolder ? (isExpanding && original) || file.name : getBaseName(target!);
    const folder = isFolder ? target! : getParentPath(target!)!;
    const size = original ? SYSTEM32[original] : file.size;
    const write = (): ConsoleReply => {
      installFile(folder, { ...file, name, size });
      tried('console-de-recuperation');
      return { text: `${t(isExpanding ? 'expanded' : 'copied', { count: 1 })}\n` };
    };
    const existing = fs().stat(childPath(folder, name));
    if (existing?.type === 'folder' || existing?.readOnly) return error('denied');
    if (!existing) return write();
    return { ask: { question: t('overwrite', { name }), answer: (reply) => (/^[oyta]/i.test(reply.trim()) ? write() : { text: `${t('copied', { count: 0 })}\n` }) } };
  }

  private delete(typed?: string): ConsoleReply {
    if (!typed) return error('parameter');
    if (hasWildcard(typed)) return error('noWildcardsDelete');
    const path = this.resolve(typed);
    const refused = this.refusal(path);
    if (refused) return refused;
    const file = fs().stat(path!);
    if (file?.type !== 'file') return error('fileNotFound');
    if (file.readOnly) return error('denied');
    fs().deletePermanently(path!);
    return {};
  }

  private rename([from, name]: string[]): ConsoleReply {
    if (!from || !name) return error('parameter');
    const path = this.resolve(from);
    const refused = this.refusal(path);
    if (refused) return refused;
    if (!fs().exists(path!)) return error('fileNotFound');
    if (/[\\/:*?]/.test(name)) return error('syntax');
    if (fs().exists(childPath(getParentPath(path!)!, name))) return error('exists', { name });
    fs().rename(path!, name);
    return {};
  }

  private makeDirectory(typed?: string): ConsoleReply {
    if (!typed) return error('parameter');
    const path = this.resolve(typed);
    const refused = this.refusal(path);
    if (refused) return refused;
    if (fs().exists(path!)) return error('exists', { name: getBaseName(path!) });
    fs().mkdir(path!);
    return {};
  }

  private removeDirectory(typed?: string): ConsoleReply {
    if (!typed) return error('parameter');
    const path = this.resolve(typed);
    const refused = this.refusal(path);
    if (refused) return refused;
    if (fs().stat(path!)?.type !== 'folder') return error('notDirectory');
    if (isRoot(path!) || path === this.cwd) return error('denied');
    if (fs().readDir(path!).length > 0) return error('notEmpty');
    fs().deletePermanently(path!);
    return {};
  }

  private attrib(args: string[]): ConsoleReply {
    const switches = args.filter((arg) => /^[-+][rshc]$/i.test(arg));
    const target = args.find((arg) => !switches.includes(arg));
    if (!target || switches.length === 0) return error('parameter');
    const path = this.resolve(target);
    const refused = this.refusal(path);
    if (refused) return refused;
    if (!fs().exists(path!)) return error('fileNotFound');
    const attributes: FsAttributes = {};
    switches.forEach(([sign, letter]) => {
      if (letter.toLowerCase() === 'r') attributes.readOnly = sign === '+';
      if (letter.toLowerCase() === 'h') attributes.hidden = sign === '+';
    });
    fs().setAttributes(path!, attributes);
    return {};
  }

  // --- Disque et démarrage ------------------------------------------------------------

  private get fileSystemName(): string {
    return fs().root.fileSystem ?? 'NTFS';
  }

  private fixBoot(drive: string): ConsoleReply {
    if (!/^c:?$/i.test(drive) || fs().root.fileSystem === 'none') return error('badDrive');
    return {
      text: t('fixboot.target'),
      ask: { question: t('fixboot.sure'), answer: (reply) => (isYes(reply) ? { text: t('fixboot.done', { fileSystem: this.fileSystemName.slice(0, 4) }) } : {}) },
    };
  }

  private fixMbr(): ConsoleReply {
    return { text: t('fixmbr.warning'), ask: { question: t('fixmbr.sure'), answer: (reply) => ({ text: t(isYes(reply) ? 'fixmbr.done' : 'fixmbr.cancelled') }) } };
  }

  private checkDisk(args: string[]): ConsoleReply {
    if (fs().root.fileSystem === 'none') return error('noDisk');
    const isThorough = args.some((arg) => /^\/[pr]$/i.test(arg));
    const total = Math.round((fs().root.capacity ?? 40 * 1024 ** 3) / 1024);
    const free = total - Math.round(1.4 * 1024 ** 2);
    const report = t('chkdsk.report', { total: String(total).padStart(9), free: String(free).padStart(9), units: String(total / 4).padStart(9), freeUnits: String(free / 4).padStart(9) });
    if (!isThorough) return { text: `${t('chkdsk.header')}\n${t('chkdsk.clean')}\n${report}` };
    return {
      text: `${t('chkdsk.header')}\n${t('chkdsk.checking')}`,
      timed: [25, 50, 75, 100].map((percent) => ({ text: t('chkdsk.percent', { percent }), delay: 900 })).concat({ text: `${t('chkdsk.done')}\n${report}`, delay: 300 }),
    };
  }

  private map(): ConsoleReply {
    const { root, media } = fs();
    const size = Math.round((root.capacity ?? 40 * 1024 ** 3) / 1024 ** 2);
    const lines = [
      root.fileSystem === 'none' ? `?   ${' '.repeat(8)}${String(size).padStart(8)} ${t('megabytes')}    \\Device\\Harddisk0\\Partition0` : `C:  ${this.fileSystemName.padEnd(8)}${String(size).padStart(8)} ${t('megabytes')}    \\Device\\Harddisk0\\Partition1`,
      'A:                       \\Device\\Floppy0',
      'D:                       \\Device\\CdRom0',
      ...(mediumIn(media, 'E:') ? ['E:                       \\Device\\Harddisk1\\Partition1'] : []),
    ];
    return { text: `${lines.join('\n')}\n` };
  }

  private format(args: string[]): ConsoleReply {
    const drive = args.find((arg) => /^[a-z]:$/i.test(arg))?.toUpperCase();
    if (!drive) return error('parameter');
    if (drive !== 'C:') return error(['A:', 'D:', 'E:'].includes(drive) ? 'removableFormat' : 'badDrive');
    const isFat = args.some((arg) => /^\/fs:fat(32)?$/i.test(arg));
    return {
      text: t('format.warning', { drive }),
      ask: {
        question: t('format.sure'),
        answer: (reply) => {
          if (!isYes(reply)) return {};
          fs().replaceRoot(blankPartition(isFat ? 'FAT32' : undefined, fs().root.capacity));
          this.cwd = 'C:\\';
          return { text: t('format.working'), timed: [...[20, 40, 60, 80, 100].map((percent) => ({ text: t('chkdsk.percent', { percent }), delay: 600 })), { text: '', delay: 200 }] };
        },
      },
    };
  }

  private bootcfg(option?: string): ConsoleReply {
    const content = fs().exists(BOOT_INI_PATH) ? fs().readFile(BOOT_INI_PATH) : '';
    const { systems, isValid } = parseBootIni(content);
    if (option === '/list') {
      if (!isValid) return { text: t('bootcfg.empty') };
      const rows = systems.map(({ name, folder, flags }, index) => t('bootcfg.entry', { index: index + 1, name, flags: flags.join(' ').toLowerCase(), folder }));
      return { text: `${t('bootcfg.count', { count: systems.length })}\n${rows.join('\n')}` };
    }
    if (!hasWindows(fs().root)) return error('denied');
    const found = `${t('bootcfg.found')}\n[1]: ${WINDOWS}\n`;
    if (option === '/scan') return { text: found };
    if (option === '/default') return { text: isValid ? t('bootcfg.defaultSet') : t('bootcfg.empty') };
    if (option !== '/rebuild' && option !== '/add') return error('parameter');
    const write = (name: string, flags: string): ConsoleReply => {
      const line = `multi(0)disk(0)rdisk(0)partition(1)\\WINDOWS="${name.replace(/"/g, '')}" ${flags}`.trimEnd();
      const others = isValid ? content.trimEnd().split(/\r?\n/) : ['[boot loader]', 'timeout=30', 'default=multi(0)disk(0)rdisk(0)partition(1)\\WINDOWS', '[operating systems]'];
      if (fs().exists(BOOT_INI_PATH)) fs().setAttributes(BOOT_INI_PATH, { readOnly: false });
      fs().writeFile(BOOT_INI_PATH, `${[...others, line].join('\r\n')}\r\n`);
      fs().setAttributes(BOOT_INI_PATH, { hidden: true });
      return {};
    };
    return {
      text: found,
      ask: {
        question: t('bootcfg.add'),
        answer: (reply) =>
          !/^[oyta]/i.test(reply.trim()) ? {} : { ask: { question: t('bootcfg.name'), answer: (name) => ({ ask: { question: t('bootcfg.options'), answer: (flags) => write(name.trim() || 'Windows', flags.trim()) } }) } },
      },
    };
  }

  private setService(name: string | undefined, type: string | undefined, command: 'enable' | 'disable'): ConsoleReply {
    if (!name) return this.help(command);
    const id = (Object.keys(SERVICES) as ServiceId[]).find((service) => service.toLowerCase() === name.toLowerCase());
    if (!id) return error('noService', { name });
    const { startup } = serviceState(id);
    const found = t('service.found', { name: id });
    if (!type) return { text: `${found}\n\n${t('service.current', { type: startTypeName(startup) })}\n` };
    const next = START_TYPES[type.toUpperCase()] ?? (/^SERVICE_(BOOT|SYSTEM)_START$/i.test(type) ? 'auto' : null);
    if (!next) return error('startType');
    if (next === startup) return { text: `${found}\n\n${t('service.already', { type: startTypeName(startup) })}\n` };
    changeService(id, { startup: next });
    return { text: `${found}\n\n${t('service.current', { type: startTypeName(startup) })}\n${t('service.changed', { type: type.toUpperCase() })}\n` };
  }
}
