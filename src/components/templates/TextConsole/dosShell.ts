/**
 * MS-DOS de la disquette de démarrage que crée Windows XP : celui de Windows
 * Millennium, en anglais même sur un Windows français. Il ne lit que les
 * disques FAT, avec des noms de huit caractères.
 */
import { childPath, DriveLetter, FsDirEntry, FsError, FsFolderNode, getParentPath, mediumIn, shownText, useFsStore, volumeRoot } from '@/common/fs';
import { tried } from '@/common/tips/triedStore';
import { wildcard } from '@/apps/CommandPrompt/shellPaths';
import { setSystemTime, systemDate } from '@/common/utils/systemClock';
import { ConsoleProgram, ConsoleReply, runLines } from './program';

const VERSION = 'Windows Millennium [Version 4.90.3000]';
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const BAD_COMMAND: ConsoleReply = { text: 'Bad command or file name\n' };

const two = (value: number): string => String(value).padStart(2, '0');
const group = (value: number): string => String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, ',');

const cleanName = (name: string): string =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[ .]+/g, '').replace(/[^A-Z0-9_^$~!#%&{}()@'`-]/g, '_');

/** Noms courts d'un dossier : `Mes documents` → `MESDOC~1`. */
export const shortNames = (names: string[]): Map<string, string> => {
  const taken = new Set<string>();
  const result = new Map<string, string>();
  for (const name of [...names].sort()) {
    const dot = name.lastIndexOf('.');
    const base = cleanName(dot > 0 ? name.slice(0, dot) : name);
    const extension = dot > 0 ? cleanName(name.slice(dot + 1)).slice(0, 3) : '';
    const full = (stem: string) => stem + (extension && `.${extension}`);
    let short = full(base);
    if (short !== name.toUpperCase() || base.length > 8 || taken.has(short)) {
      let rank = 1;
      do short = full(`${base.slice(0, 7 - String(rank).length)}~${rank++}`);
      while (taken.has(short));
    }
    taken.add(short);
    result.set(name, short);
  }
  return result;
};

/** Erreur qui interrompt une commande, avec le message de `COMMAND.COM`. */
class DosError extends Error {}

const fs = () => useFsStore.getState();

export class DosShell implements ConsoleProgram {
  readonly more = 'Press any key to continue . . .';
  readonly isAnyKeyMore = true;
  /** Dossier courant, sous son vrai nom. */
  private cwd = 'A:\\';
  private readonly lastFolders: Record<string, string> = {};
  private promptFormat = '$P$G';
  private echoes = true;
  private readonly variables: Record<string, string> = { TMP: 'C:\\WINDOWS\\TEMP', TEMP: 'C:\\WINDOWS\\TEMP', PROMPT: '$P$G', COMSPEC: 'A:\\COMMAND.COM' };

  get prompt(): string {
    const values: Record<string, string> = { P: this.shortPath(this.cwd), G: '>', L: '<', N: this.cwd[0], Q: '=', B: '|', _: '\n', $: '$', V: VERSION, D: this.today(), T: this.clock() };
    return this.promptFormat.replace(/\$(.)/g, (_, code: string) => values[code.toUpperCase()] ?? '');
  }

  start(): ConsoleReply {
    const hello = 'Starting Windows Millennium...\n\n';
    tried('demarrer-sur-ms-dos');
    const file = fs().exists('A:\\AUTOEXEC.BAT') ? fs().readFile('A:\\AUTOEXEC.BAT') : '';
    if (file.trim() === '') return { text: hello };
    const reply = this.batch(file);
    return { ...reply, text: `${hello}${reply.text ?? ''}` };
  }

  run(line: string): ConsoleReply {
    try {
      return this.execute(line.trim().replace(/%([^%\s]+)%/g, (whole, name: string) => this.variables[name.toUpperCase()] ?? whole));
    } catch (failure) {
      if (failure instanceof DosError) return { text: `${failure.message}\n` };
      if (failure instanceof FsError) return { text: `${this.fsMessage(failure)}\n` };
      throw failure;
    }
  }

  private fsMessage({ code }: FsError): string {
    if (code === 'ENOSPC') return 'Insufficient disk space';
    if (code === 'ENOENT') return 'File not found';
    return code === 'EINVAL' ? 'File creation error' : 'Access denied';
  }

  private today(): string {
    const now = systemDate();
    return `${WEEKDAYS[now.getDay()]} ${two(now.getMonth() + 1)}-${two(now.getDate())}-${now.getFullYear()}`;
  }

  private clock(): string {
    const now = systemDate();
    return `${String(now.getHours() % 12 || 12).padStart(2)}:${two(now.getMinutes())}:${two(now.getSeconds())}.${two(Math.floor(now.getMilliseconds() / 10))}${now.getHours() < 12 ? 'a' : 'p'}`;
  }

  // --- Chemins ----------------------------------------------------------------

  /** Volume d'un lecteur que DOS sait lire. */
  private volume(drive: string): FsFolderNode {
    const letter = drive.toUpperCase() as DriveLetter;
    const { root, media } = fs();
    if (letter === 'A:') {
      if (!mediumIn(media, 'A:')?.root) throw new DosError('Not ready reading drive A');
      return volumeRoot({ root, media }, 'A:\\')!;
    }
    // Le DOS ne connaît ni NTFS, ni les CD sans leur pilote.
    if (letter !== 'C:' || root.fileSystem !== 'FAT32') throw new DosError('Invalid drive specification');
    return root;
  }

  private entries(folder: string): FsDirEntry[] {
    return fs().readDir(folder);
  }

  private shortPath(path: string): string {
    const parent = getParentPath(path);
    if (parent === null) return path;
    const name = path.slice(path.lastIndexOf('\\') + 1);
    const short = shortNames(this.entries(parent).map((entry) => entry.name)).get(name) ?? name.toUpperCase();
    return `${this.shortPath(parent).replace(/\\$/, '')}\\${short}`;
  }

  private child(folder: string, name: string): FsDirEntry | undefined {
    const entries = this.entries(folder);
    const shorts = shortNames(entries.map((entry) => entry.name));
    return entries.find((entry) => entry.name.toUpperCase() === name.toUpperCase() || shorts.get(entry.name) === name.toUpperCase());
  }

  /** Vrai dossier et dernier nom d'un chemin tapé ; le nom peut porter des jokers ou ne pas exister. */
  private locate(typed: string): { folder: string; name: string } {
    const [, drive = this.cwd.slice(0, 2), rest] = typed.replace(/\//g, '\\').replace(/"/g, '').match(/^([a-z]:)?(.*)$/i)!;
    const letter = drive.toUpperCase();
    this.volume(letter);
    const start = rest.startsWith('\\') ? `${letter}\\` : letter === this.cwd.slice(0, 2) ? this.cwd : this.lastFolders[letter] ?? `${letter}\\`;
    const segments = rest.split('\\').filter((segment) => segment !== '' && segment !== '.');
    let folder = start;
    for (const [index, segment] of segments.entries()) {
      const isLast = index === segments.length - 1;
      if (segment === '..') folder = getParentPath(folder) ?? folder;
      else {
        const entry = /[*?]/.test(segment) ? undefined : this.child(folder, segment);
        if (entry?.type === 'folder') folder = entry.path;
        else if (isLast) return { folder, name: entry?.name ?? segment };
        else throw new DosError('Path not found');
      }
    }
    return { folder, name: '' };
  }

  /** Éléments que désigne un nom, jokers compris. */
  private match(typed: string): FsDirEntry[] {
    const { folder, name } = this.locate(typed);
    const pattern = wildcard(name === '' ? '*' : name);
    const entries = this.entries(folder);
    const shorts = shortNames(entries.map((entry) => entry.name));
    return entries.filter((entry) => pattern.test(entry.name) || pattern.test(shorts.get(entry.name) ?? ''));
  }

  // --- Commandes ----------------------------------------------------------------

  private execute(line: string): ConsoleReply {
    if (line === '') return {};
    if (/^[a-z]:$/i.test(line)) return this.changeDrive(line.toUpperCase());
    const [, name = '', rest = ''] = line.replace(/^@/, '').match(/^([^\s/\\.:]+|\S+?)([\s/\\.:][\s\S]*)?$/) ?? [];
    const all = rest.match(/"[^"]*"|\/[^\s/]+|[^\s/"]+/g) ?? [];
    const options = all.filter((part) => part.startsWith('/')).map((part) => part.toUpperCase());
    const args = all.filter((part) => !part.startsWith('/'));
    const command = this.commands[name.toLowerCase()];
    if (command && !/^\.(com|exe|bat)/i.test(rest)) return command(args, options, rest);
    return this.launch(line);
  }

  private launch(line: string): ConsoleReply {
    const [program] = line.split(/\s+/);
    if (/[*?"]/.test(program)) return BAD_COMMAND;
    for (const extension of ['', '.com', '.exe', '.bat']) {
      const { folder, name } = this.locate(program + extension);
      const entry = name ? this.child(folder, name) : undefined;
      if (entry?.type !== 'file') continue;
      const upper = entry.name.toUpperCase();
      if (upper.endsWith('.BAT')) return this.batch(fs().readFile(entry.path));
      if (upper === 'COMMAND.COM') return { text: '\n\nMicrosoft(R) Windows Millennium\n   (C)Copyright Microsoft Corp 1981-1999.\n' };
      if (upper === 'KEYB.COM' || upper === 'MODE.COM') return {};
      if (upper.endsWith('.EXE')) return { text: 'This program cannot be run in DOS mode.\n' };
      if (upper.endsWith('.COM')) return { text: 'Program too big to fit in memory\n' };
    }
    return BAD_COMMAND;
  }

  private batch(content: string): ConsoleReply {
    const echoes = this.echoes;
    const reply = runLines(content.split(/\r?\n/).filter((line) => line.trim() !== '' && !line.trim().startsWith(':')), (line) => {
      const shown = this.echoes && !line.trim().startsWith('@') ? `${this.prompt}${line.trim()}` : undefined;
      const result = this.run(line);
      return { ...result, text: [shown, result.text || undefined].filter((text) => text !== undefined).join('\n') || undefined };
    });
    this.echoes = echoes;
    return reply;
  }

  private changeDrive(drive: string): ConsoleReply {
    this.volume(drive);
    this.lastFolders[this.cwd.slice(0, 2)] = this.cwd;
    this.cwd = this.lastFolders[drive] && fs().exists(this.lastFolders[drive]) ? this.lastFolders[drive] : `${drive}\\`;
    return {};
  }

  private readonly commands: Record<string, (args: string[], options: string[], rest: string) => ConsoleReply> = {
    break: () => ({ text: 'BREAK is off\n' }),
    cd: (args) => this.changeDirectory(args[0]),
    chdir: (args) => this.changeDirectory(args[0]),
    cls: () => ({ clear: true }),
    copy: (args) => this.copy(args),
    date: (args) => this.ask(`Current date is ${this.today()}`, 'Enter new date (mm-dd-yy): ', args[0], (typed) => this.setDate(typed)),
    del: (args) => this.delete(args[0]),
    dir: (args, options) => this.dir(args[0] ?? '', options),
    echo: (_args, _options, rest) => {
      if (/^\s*(on|off)\s*$/i.test(rest)) {
        this.echoes = /on/i.test(rest);
        return {};
      }
      return { text: rest.trim() === '' ? `ECHO is ${this.echoes ? 'on' : 'off'}` : rest.slice(1) };
    },
    erase: (args) => this.delete(args[0]),
    exit: () => ({}),
    md: (args) => this.makeDirectory(args[0]),
    mkdir: (args) => this.makeDirectory(args[0]),
    path: () => ({ text: 'PATH=C:\\WINDOWS;C:\\WINDOWS\\COMMAND\n' }),
    pause: () => ({ ask: { question: this.more, isAnyKey: true, answer: () => ({}) } }),
    prompt: (_args, _options, rest) => {
      this.promptFormat = rest.trim() || '$N$G';
      return {};
    },
    rd: (args) => this.removeDirectory(args[0]),
    rem: () => ({}),
    ren: (args) => this.rename(args),
    rename: (args) => this.rename(args),
    rmdir: (args) => this.removeDirectory(args[0]),
    set: (_args, _options, rest) => {
      const [, name, value] = rest.trim().match(/^([^=]+)=(.*)$/) ?? [];
      if (!name) return { text: `${Object.entries(this.variables).map(([key, content]) => `${key}=${content}`).join('\n')}\n` };
      if (value === '') delete this.variables[name.toUpperCase()];
      else this.variables[name.toUpperCase()] = value;
      return {};
    },
    time: (args) => this.ask(`Current time is ${this.clock()}`, 'Enter new time: ', args[0], (typed) => this.setTime(typed)),
    type: (args) => {
      const [entry] = args[0] ? this.match(args[0]) : [];
      if (!args[0]) return { text: 'Required parameter missing\n' };
      if (!entry || /[*?]/.test(args[0])) return { text: `File not found - ${args[0].toUpperCase()}\n` };
      if (entry.type === 'folder') throw new DosError('Access denied');
      return { text: `${shownText(fs().readFile(entry.path)).replace(/\r\n/g, '\n')}\n` };
    },
    ver: () => ({ text: `\n${VERSION}\n` }),
    verify: () => ({ text: 'VERIFY is off\n' }),
    vol: (args) => ({ text: `\n${this.header(args[0] ?? this.cwd)}\n` }),
  };

  private ask(text: string, question: string, given: string | undefined, apply: (typed: string) => boolean): ConsoleReply {
    const answer = (typed: string): ConsoleReply => {
      if (typed.trim() === '' || apply(typed.trim())) return {};
      return { text: `\nInvalid ${question.includes('date') ? 'date' : 'time'}`, ask: { question, answer } };
    };
    return given ? answer(given) : { text, ask: { question, answer } };
  }

  private setDate(typed: string): boolean {
    const [month, day, year] = typed.split(/[-/.]/).map(Number);
    const date = systemDate();
    const full = year < 80 ? year + 2000 : year < 100 ? year + 1900 : year;
    date.setFullYear(full, month - 1, day);
    if (!(full >= 1980 && full < 2100) || date.getMonth() !== month - 1 || date.getDate() !== day) return false;
    setSystemTime(date.getTime());
    return true;
  }

  private setTime(typed: string): boolean {
    const [, hour, minute, second = '0', half] = typed.match(/^(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?(?:[.,]\d+)?\s*([ap])?m?$/i) ?? [];
    const hours = half ? (Number(hour) % 12) + (half.toLowerCase() === 'p' ? 12 : 0) : Number(hour);
    if (hour === undefined || hours > 23 || Number(minute) > 59 || Number(second) > 59) return false;
    const date = systemDate();
    date.setHours(hours, Number(minute), Number(second), 0);
    setSystemTime(date.getTime());
    return true;
  }

  private header(path: string): string {
    const drive = path.slice(0, 2).toUpperCase();
    const { label } = this.volume(drive);
    return ` Volume in drive ${drive[0]} ${label ? `is ${label.toUpperCase()}` : 'has no label'}\n Volume Serial Number is ${drive === 'C:' ? '7C3A-1BE2' : '18F2-2C07'}`;
  }

  private changeDirectory(typed?: string): ConsoleReply {
    if (!typed) return { text: `${this.shortPath(this.cwd)}\n` };
    const { folder, name } = this.locate(typed);
    if (name !== '') throw new DosError('Invalid directory');
    if (folder.slice(0, 2) === this.cwd.slice(0, 2)) this.cwd = folder;
    else this.lastFolders[folder.slice(0, 2)] = folder;
    return {};
  }

  private dir(typed: string, options: string[]): ConsoleReply {
    const { folder } = this.locate(typed);
    const all = this.entries(folder);
    const shorts = shortNames(all.map((entry) => entry.name));
    const matched = new Set(this.match(typed).map(({ path }) => path));
    const entries = all.filter((entry) => matched.has(entry.path) && (!entry.hidden || options.some((option) => option.startsWith('/A'))));
    const files = entries.filter(({ type }) => type === 'file');
    const pages = options.includes('/P');
    if (options.includes('/B')) return { pages, text: entries.map(({ name }) => shorts.get(name)).join('\n') };

    const head = `\n${this.header(folder)}\n Directory of ${this.shortPath(folder)}\n`;
    const names = entries.map((entry) => {
      const short = shorts.get(entry.name)!;
      return entry.type === 'folder' ? `[${short}]` : short;
    });
    const rows = options.includes('/W')
      ? names.reduce<string[]>((lines, name, index) => {
          if (index % 5 === 0) lines.push('');
          lines[lines.length - 1] += name.padEnd(16);
          return lines;
        }, [])
      : entries.map((entry) => {
          const [base, extension = ''] = shorts.get(entry.name)!.split('.');
          const date = new Date(entry.modifiedAt);
          const size = entry.type === 'folder' ? '  <DIR>       ' : group(entry.size).padStart(14);
          const hour = `${String(date.getHours() % 12 || 12).padStart(2)}:${two(date.getMinutes())}${date.getHours() < 12 ? 'a' : 'p'}`;
          return `${base.padEnd(9)}${extension.padEnd(4)}${size}  ${two(date.getMonth() + 1)}-${two(date.getDate())}-${two(date.getFullYear() % 100)}  ${hour}`;
        });
    if (entries.length === 0) return { text: `${head}\nFile not found\n` };
    const bytes = files.reduce((sum, { size }) => sum + size, 0);
    const folders = entries.length - files.length;
    return {
      pages,
      text: [head, ...rows, `${String(files.length).padStart(10)} file(s) ${group(bytes).padStart(14)} bytes`, `${String(folders).padStart(10)} dir(s) ${this.freeSpace(folder).padStart(15)} bytes free`, ''].join('\n'),
    };
  }

  private freeSpace(path: string): string {
    const { root, media } = fs();
    const used = (node: FsFolderNode): number => node.children.reduce((sum, child) => sum + (child.type === 'file' ? child.size : used(child)), 0);
    return group(path.startsWith('A:') ? Math.max(0, mediumIn(media, 'A:')!.capacity - used(this.volume('A:'))) : (root.capacity ?? 40 * 1024 ** 3) - 1.4 * 1024 ** 3);
  }

  private copy(args: string[]): ConsoleReply {
    if (args.length === 0) return { text: 'Required parameter missing\n' };
    if (args[0].toLowerCase() === 'con') return { text: 'Insufficient memory\n' };
    const sources = this.match(args[0]).filter(({ type, hidden }) => type === 'file' && !hidden);
    if (sources.length === 0) return { text: `File not found - ${args[0].toUpperCase()}\n        0 file(s) copied\n` };
    const { folder, name } = this.locate(args[1] ?? '.');
    const lines: string[] = [];
    for (const source of sources) {
      const target = name === '' || /[*?]/.test(name) ? source.name : name;
      if (childPath(folder, target).toLowerCase() === source.path.toLowerCase()) return { text: 'File cannot be copied onto itself\n        0 file(s) copied\n' };
      fs().copy(source.path, folder, target, true);
      if (sources.length > 1) lines.push(source.name.toUpperCase());
    }
    return { text: `${[...lines, `${String(sources.length).padStart(9)} file(s) copied`].join('\n')}\n` };
  }

  private delete(typed?: string): ConsoleReply {
    if (!typed) return { text: 'Required parameter missing\n' };
    const remove = (): ConsoleReply => {
      const files = this.match(typed).filter(({ type, hidden, readOnly }) => type === 'file' && !hidden && !readOnly);
      if (files.length === 0) return { text: this.match(typed).some(({ readOnly, hidden }) => readOnly && !hidden) ? 'Access denied\n' : 'File not found\n' };
      files.forEach(({ path }) => fs().deletePermanently(path));
      return {};
    };
    const { name } = this.locate(typed);
    if (name !== '' && name !== '*.*' && name !== '*') return remove();
    const question = 'All files in directory will be deleted!\nAre you sure (Y/N)?';
    const answer = (reply: string): ConsoleReply => (/^y/i.test(reply) ? remove() : /^n/i.test(reply) ? {} : { ask: { question, answer } });
    return { ask: { question, answer } };
  }

  private rename([source, target]: string[]): ConsoleReply {
    if (!source || !target) return { text: 'Required parameter missing\n' };
    const [entry] = this.match(source);
    const { folder, name } = this.locate(source);
    if (!entry || name === '' || /[*?\\:]/.test(target) || this.child(folder, target)) throw new DosError('Duplicate file name or file not found');
    fs().rename(entry.path, target.toUpperCase());
    return {};
  }

  private makeDirectory(typed?: string): ConsoleReply {
    if (!typed) return { text: 'Required parameter missing\n' };
    const { folder, name } = this.locate(typed);
    if (name === '' || this.child(folder, name)) throw new DosError('Directory already exists');
    fs().mkdir(childPath(folder, name.toUpperCase()));
    return {};
  }

  private removeDirectory(typed?: string): ConsoleReply {
    if (!typed) return { text: 'Required parameter missing\n' };
    const { folder, name } = this.locate(typed);
    if (name !== '' || getParentPath(folder) === null || folder === this.cwd || this.entries(folder).length > 0) {
      throw new DosError('Invalid path, not directory,\nor directory not empty');
    }
    fs().deletePermanently(folder);
    return {};
  }
}
