/** Interpréteur de commandes de Windows XP, sur le disque virtuel. */
import i18n from 'i18next';

import { openPath } from '@/apps/openPath';
import { programAt } from '@/apps/Programs/exe/programFile';
import { findAppByExecutable } from '@/apps/registry';
import { runCommand } from '@/components/organisms/RunDialog/runCommand';
import { driveAt } from '@/apps/Explorer/model';
import { childPath, DriveLetter, extensionOf, FsDirEntry, FsError, getBaseName, getParentPath, isNetworkPath, isRoot, isValidLabel, mediumIn, rootOf, shownText, useFsStore } from '@/common/fs';
import { editionName, findHost, isReachable, ROUTER_ADDRESS } from '@/common/network/hosts';
import { localAddress } from '@/common/network/machine';
import { endShell } from '@/common/shell';
import { useAppsStore } from '@/common/stores/appsStore';
import { useComputerStore } from '@/common/stores/computerStore';
import { isOnline } from '@/common/stores/networkStore';
import { SHELL_APP, SHELL_PID, useShellStore } from '@/common/stores/shellStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { tried } from '@/common/tips/triedStore';
import { systemDate } from '@/common/utils/systemClock';
import { ftp } from './ftp';
import { mode } from './modeCommand';
import { net, shutdown } from './networkTools';
import { hasWildcard, matchPaths, resolvePath, splitArguments, wildcard } from './shellPaths';

const t = (key: string, options: Record<string, unknown> = {}): string =>
  i18n.t(`CommandPrompt:${key}`, { ...options, interpolation: { escapeValue: false } });

/** Ligne écrite après une attente, en millisecondes. */
export interface TimedText {
  text: string;
  delay: number;
}

export interface Question {
  question: string;
  /** N'importe quelle touche répond, sans attendre Entrée. */
  isAnyKey?: boolean;
  answer: (reply: string) => CommandResult;
}

/** Ce que rend une commande. */
export interface CommandResult {
  text?: string;
  /** Suite du texte, écrite peu à peu (`ping`). */
  timed?: TimedText[];
  /** Question ; la ligne suivante y répond. */
  ask?: Question;
  clear?: boolean;
  exit?: boolean;
  failed?: boolean;
}

const HOME = 'C:\\Documents and Settings\\Utilisateur';

const COLORS = [
  '#000000', '#000080', '#008000', '#008080', '#800000', '#800080', '#808000', '#c0c0c0',
  '#808080', '#0000ff', '#00ff00', '#00ffff', '#ff0000', '#ff00ff', '#ffff00', '#ffffff',
];

const error = (key: string, options?: Record<string, unknown>): CommandResult => ({
  text: t(`error.${key}`, options),
  failed: true,
});

const formatNumber = (value: number): string => value.toLocaleString(i18n.language).replace(/\u202f|\u00a0/g, ' ');

const formatStamp = (time: number): string => {
  const isEnglish = i18n.language.startsWith('en');
  const date = new Intl.DateTimeFormat(i18n.language, { year: 'numeric', month: '2-digit', day: '2-digit' }).format(time);
  const hour = new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(time);
  return `${date}  ${hour.padEnd(isEnglish ? 8 : 5)}`;
};

type Command = (args: string[], rest: string) => CommandResult;

export class Shell {
  cwd = HOME;
  /** Dossier courant des autres lecteurs, retrouvé en y revenant. */
  private readonly lastFolders: Record<string, string> = {};
  background = COLORS[0];
  foreground = COLORS[7];
  title: string | null = null;
  private echoes = true;
  private promptFormat = '$P$G';
  private variables: Record<string, string> = {
    COMSPEC: 'C:\\WINDOWS\\system32\\cmd.exe',
    HOMEDRIVE: 'C:',
    HOMEPATH: '\\Documents and Settings\\Utilisateur',
    OS: 'Windows_NT',
    PATH: 'C:\\WINDOWS\\system32;C:\\WINDOWS',
    PATHEXT: '.COM;.EXE;.BAT;.CMD',
    PROCESSOR_ARCHITECTURE: 'x86',
    ProgramFiles: 'C:\\Program Files',
    SystemDrive: 'C:',
    SystemRoot: 'C:\\WINDOWS',
    TEMP: 'C:\\WINDOWS\\Temp',
    USERPROFILE: HOME,
    windir: 'C:\\WINDOWS',
  };

  constructor(directory?: string | null) {
    if (directory) this.cwd = directory;
  }

  static readonly banner = (): string => `Microsoft Windows XP [${t('version')} 5.1.2600]\n(C) Copyright 1985-2001 Microsoft Corp.\n`;

  get prompt(): string {
    return this.promptFormat.replace(/\$([a-z$])/gi, (_, code: string) => {
      const values: Record<string, string> = {
        P: this.cwd, G: '>', L: '<', N: this.cwd[0], Q: '=', S: ' ', B: '|', _: '\n', $: '$',
        D: new Intl.DateTimeFormat(i18n.language).format(systemDate()),
        T: new Intl.DateTimeFormat(i18n.language, { timeStyle: 'medium' }).format(systemDate()),
        V: `Microsoft Windows XP [${t('version')} 5.1.2600]`,
      };
      return values[code.toUpperCase()] ?? '';
    });
  }

  private variable(name: string): string | undefined {
    const known = Object.keys(this.variables).find((key) => key.toLowerCase() === name.toLowerCase());
    if (known) return this.variables[known];
    const { users, currentUserId } = useUsersStore.getState();
    const live: Record<string, string> = {
      cd: this.cwd,
      computername: useComputerStore.getState().name,
      username: users.find((user) => user.id === currentUserId)?.name ?? '',
      date: new Intl.DateTimeFormat(i18n.language).format(systemDate()),
      time: new Intl.DateTimeFormat(i18n.language, { timeStyle: 'medium' }).format(systemDate()),
      random: String(Math.floor(Math.random() * 32768)),
    };
    return live[name.toLowerCase()];
  }

  /** Exécute une ligne entière : `a && b`, `a & b`, redirections. */
  run(line: string): CommandResult {
    const expanded = line.replace(/%([^%\s]+)%/g, (whole, name: string) => this.variable(name) ?? whole);
    const parts = expanded.split(/(&&|&)(?=(?:[^"]*"[^"]*")*[^"]*$)/);
    let result: CommandResult = {};
    const texts: string[] = [];
    for (let index = 0; index < parts.length; index += 2) {
      if (index > 0 && parts[index - 1] === '&&' && result.failed) break;
      result = this.runOne(parts[index].trim());
      if (result.text) texts.push(result.text);
      if (result.exit || result.ask || result.clear || result.timed) break;
    }
    return { ...result, text: texts.join('\n') || undefined };
  }

  private runOne(line: string): CommandResult {
    const redirection = line.match(/^(.*?)\s*(>>?)\s*("[^"]+"|\S+)\s*$/);
    if (redirection && !/^rem\b/i.test(line)) {
      const [, command, operator, file] = redirection;
      const result = this.runOne(command);
      return result.failed ? result : this.writeOutput(file.replace(/"/g, ''), result.text ?? '', operator === '>>');
    }

    const [, name = '', rest = ''] = line.replace(/^@/, '').replace(/^(net|shutdown)\.exe(?=\s|$)/i, '$1').match(/^("[^"]*"|[^\s/\\.:]+(?=[/\\.:])|[^\s]+)([\s\S]*)$/) ?? [];
    const command = this.commands[name.toLowerCase()];
    // « cd.. » et « dir/w » se passent d'espace, mais pas « cd.exe ».
    if (command && (rest === '' || /^[\s/\\.:]/.test(rest)) && !/^\.(exe|com|bat|cmd)\b/i.test(rest)) {
      try {
        const args = splitArguments(rest);
        // `net` a une aide par sous-commande, et `shutdown` la sienne.
        if (args.includes('/?') && command !== this.commands.net) return { text: command === this.commands.shutdown ? t('shutdown.usage') : t(`help.${name.toLowerCase()}`) };
        return command(args, rest.replace(/^\s/, ''));
      } catch (failure) {
        if (!(failure instanceof FsError)) throw failure;
        return error({ ENOENT: 'notFound', EEXIST: 'exists', EINVAL: 'syntax', ENOTREADY: 'drive', EUNFORMATTED: 'unformatted', EREADONLYDISK: 'writeProtected', ENOSPC: 'space', ENETPATH: 'network' }[failure.code as string] ?? 'denied');
      }
    }
    return line === '' ? {} : this.launch(line);
  }

  private writeOutput(file: string, text: string, append: boolean): CommandResult {
    if (file.toLowerCase() === 'nul') return {};
    const path = resolvePath(this.cwd, file);
    if (!path) return error('syntax');
    const fs = useFsStore.getState();
    const before = append && fs.exists(path) ? fs.readFile(path) : '';
    try {
      fs.writeFile(path, `${before}${text.replace(/\r?\n/g, '\r\n')}\r\n`);
      return {};
    } catch {
      return error('denied');
    }
  }

  /** Programme, fichier de commandes ou document. */
  private launch(line: string): CommandResult {
    const [program = '', ...args] = splitArguments(line);
    const unknown = error('unknown', { name: program });
    if (/^[a-z]:$/i.test(program)) return this.changeDrive(program.toUpperCase());

    const candidates = [program, ...['.com', '.exe', '.bat', '.cmd'].map((extension) => program + extension)];
    const folders = [this.cwd, 'C:\\WINDOWS\\system32', 'C:\\WINDOWS'];
    const fs = useFsStore.getState();
    const file = folders
      .flatMap((folder) => candidates.map((candidate) => resolvePath(folder, candidate)))
      .find((path) => path !== null && fs.stat(path)?.type === 'file');

    if (file && ['bat', 'cmd'].includes(extensionOf(file))) return this.runBatch(file, args);
    // « notepad notes.txt » cherche le document dans le dossier courant.
    const document = args.length > 0 ? resolvePath(this.cwd, args.join(' ')) : null;
    // Un vrai programme passe avant celui de Windows dont il porterait le nom.
    if (file && programAt(file)) return openPath(file) === 'opened' ? {} : error('notProgram');
    const target = document && fs.exists(document) ? `"${document}"` : args.join(' ');
    if (findAppByExecutable(program) || findAppByExecutable(getBaseNameOrEmpty(file))) {
      return runCommand(`${file ? getBaseName(file) : program} ${target}`) === 'opened' ? {} : unknown;
    }
    if (!file) return unknown;
    return openPath(file) === 'opened' ? {} : error('notProgram');
  }

  private runBatch(path: string, args: string[]): CommandResult {
    const echoes = this.echoes;
    tried('cmd-fichier-bat');
    const lines = useFsStore.getState().readFile(path).split(/\r?\n/);
    return this.runLines(lines, path, args, () => (this.echoes = echoes));
  }

  /** Une question (`pause`) suspend le fichier : la suite s'exécute après la réponse. */
  private runLines(lines: string[], path: string, args: string[], onEnd: () => void): CommandResult {
    const texts: string[] = [];
    let result: CommandResult = {};
    for (const [index, line] of lines.entries()) {
      const command = line.trim().replace(/%(\d)/g, (_, digit: string) => (digit === '0' ? path : args[Number(digit) - 1] ?? ''));
      if (command === '' || command.startsWith(':')) continue;
      if (this.echoes && !command.startsWith('@')) texts.push(`\n${this.prompt}${command}`);
      result = this.run(command);
      if (result.text) texts.push(result.text);
      if (result.clear) texts.length = 0;
      if (result.ask) {
        const suspend = (ask: Question): Question => ({ ...ask, answer: (reply) => resume(ask.answer(reply)) });
        const resume = (answered: CommandResult): CommandResult => {
          if (answered.ask) return { ...answered, ask: suspend(answered.ask) };
          const rest = this.runLines(lines.slice(index + 1), path, args, onEnd);
          return { ...rest, text: [answered.text, rest.text].filter(Boolean).join('\n') };
        };
        return { text: texts.join('\n'), ask: suspend(result.ask) };
      }
      if (result.exit || result.timed) break;
    }
    onEnd();
    return { ...result, clear: false, text: texts.join('\n') };
  }

  /** Complète le dernier mot par les noms du dossier (touche Tab). */
  complete(line: string): string[] {
    const [word = ''] = line.match(/"[^"]*$|\S*$/) ?? [];
    const typed = word.replace(/"/g, '');
    const folder = typed.match(/^.*[\\/]/)?.[0] ?? '';
    const path = resolvePath(this.cwd, folder || '.');
    const fs = useFsStore.getState();
    if (!path || fs.stat(path)?.type !== 'folder') return [];
    const isMatch = wildcard(`${typed.slice(folder.length)}*`);
    return fs
      .readDir(path)
      .filter(({ name, hidden }) => !hidden && isMatch.test(name))
      .map(({ name }) => {
        const completed = folder + name;
        return line.slice(0, line.length - word.length) + (completed.includes(' ') ? `"${completed}"` : completed);
      });
  }

  // --- Commandes --------------------------------------------------------------

  private readonly commands: Record<string, Command> = {
    attrib: (args) => this.attrib(args),
    cd: (_, rest) => this.changeDirectory(rest),
    chdir: (_, rest) => this.changeDirectory(rest),
    cls: () => ({ clear: true }),
    color: ([colors = '07']) => {
      if (!/^[0-9a-f]{2}$/i.test(colors) || colors[0].toLowerCase() === colors[1].toLowerCase()) return error('color');
      this.background = COLORS[parseInt(colors[0], 16)];
      this.foreground = COLORS[parseInt(colors[1], 16)];
      tried('cmd-couleurs');
      return {};
    },
    copy: (args) => this.copy(args),
    date: () => ({
      text: t('currentDate', {
        date: new Intl.DateTimeFormat(i18n.language, { weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit' }).format(systemDate()),
      }),
    }),
    del: (args) => this.delete(args),
    dir: (args) => this.dir(args),
    echo: (_, rest) => {
      const text = rest.replace(/^\./, '');
      if (/^\s*(on|off)\s*$/i.test(text)) {
        this.echoes = /on/i.test(text);
        return {};
      }
      if (text.trim() === '' && !rest.startsWith('.')) return { text: t(this.echoes ? 'echoOn' : 'echoOff') };
      return { text: text === '' ? ' ' : text };
    },
    erase: (args) => this.delete(args),
    exit: () => ({ exit: true }),
    find: (args) => {
      const [text, ...files] = args.filter((arg) => !arg.startsWith('/'));
      const paths = files.flatMap((file) => matchPaths(this.cwd, file));
      if (!text || paths.length === 0) return error('fileNotFound');
      const ignoresCase = args.some((arg) => arg.toLowerCase() === '/i');
      const fold = (value: string) => (ignoresCase ? value.toLowerCase() : value);
      return {
        text: paths
          .map((path) => {
            const lines = shownText(useFsStore.getState().readFile(path)).split(/\r?\n/).filter((line) => fold(line).includes(fold(text)));
            return [`\n---------- ${getBaseName(path).toUpperCase()}`, ...lines].join('\n');
          })
          .join('\n'),
      };
    },
    format: ([drive]) => this.format(drive),
    ftp: (args) => ftp(args, this.cwd),
    help: ([name]) => {
      if (name) return name.toLowerCase() in this.commands ? { text: t(`help.${name.toLowerCase()}`) } : error('help', { name });
      const list = ['attrib', 'cd', 'cls', 'color', 'copy', 'date', 'del', 'dir', 'echo', 'exit', 'find', 'format', 'help', 'label', 'md', 'mode', 'move', 'prompt', 'rd', 'rem', 'ren', 'set', 'start', 'time', 'title', 'tree', 'type', 'ver', 'vol'];
      return { text: `${t('helpIntro')}\n${list.map((entry) => `${entry.toUpperCase().padEnd(9)}${t(`help.${entry}`).split('\n')[0]}`).join('\n')}` };
    },
    hostname: () => ({ text: useComputerStore.getState().name.toLowerCase() }),
    ipconfig: () => ({ text: isOnline() ? t('ipconfig', { address: localAddress() }) : t('ipconfigOff') }),
    label: (args) => this.label(args),
    md: (args) => this.makeDirectory(args),
    mkdir: (args) => this.makeDirectory(args),
    mode,
    move: (args) => this.move(args),
    net,
    path: () => ({ text: `PATH=${this.variables.PATH}` }),
    pause: () => ({ ask: { question: t('pause'), isAnyKey: true, answer: () => ({}) } }),
    ping: ([host]) => this.ping(host),
    prompt: ([format = '$P$G']) => {
      this.promptFormat = format;
      return {};
    },
    rd: (args) => this.removeDirectory(args),
    rem: () => ({}),
    ren: ([source, name]) => this.rename(source, name),
    rename: ([source, name]) => this.rename(source, name),
    rmdir: (args) => this.removeDirectory(args),
    set: (_, rest) => this.set(rest.trim()),
    shutdown,
    start: (args, rest) => {
      const isTitled = /^\s*"/.test(rest) && args.length > 1;
      const target = (isTitled ? args.slice(1) : args).filter((arg) => !arg.startsWith('/')).join(' ');
      if (target === '') {
        void useAppsStore.getState().launchApp('cmd.exe');
        return {};
      }
      const path = resolvePath(this.cwd, target);
      if (path && useFsStore.getState().exists(path)) return openPath(path) === 'opened' ? {} : error('notProgram');
      return runCommand(target) === 'opened' ? {} : error('startNotFound', { name: target });
    },
    systeminfo: () => ({
      text: t('systeminfo', { name: useComputerStore.getState().name, edition: editionName(), owner: this.variable('username') }),
    }),
    taskkill: (args) => {
      const name = args[args.findIndex((arg) => arg.toLowerCase() === '/im') + 1] ?? '';
      const { killInstance } = useAppsStore.getState();
      const killed = runningPrograms().filter(({ appId }) => appId.toLowerCase() === name.toLowerCase());
      if (killed.length === 0) return error('process', { name });
      killed.forEach(({ pid }) => (pid === SHELL_PID ? endShell() : killInstance(pid)));
      tried('cmd-taskkill');
      return { text: killed.map(({ pid }) => t('killed', { name, pid: numericPid(pid) })).join('\n') };
    },
    tasklist: () => {
      const system: [string, number, number][] = [['System', 4, 236], ['smss.exe', 552, 388], ['csrss.exe', 620, 3512], ['winlogon.exe', 644, 5120], ['services.exe', 688, 3348], ['lsass.exe', 700, 1428], ['svchost.exe', 868, 4704], ['spoolsv.exe', 1404, 5232]];
      const apps = runningPrograms().map(({ appId, pid }): [string, number, number] => [appId, numericPid(pid), 4000 + (numericPid(pid) * 37) % 9000]);
      const row = (name: string, pid: string, size: string) => `${name.padEnd(28)}${pid.padStart(6)}  ${size.padStart(14)}`;
      return {
        text: [
          row(t('process.name'), 'PID', t('process.memory')),
          `${'='.repeat(27)} ${'='.repeat(6)}  ${'='.repeat(14)}`,
          ...[...system, ...apps].map(([name, pid, size]) => row(name, String(pid), `${formatNumber(size)} ${t('process.unit')}`)),
        ].join('\n'),
      };
    },
    time: () => ({ text: t('currentTime', { time: new Intl.DateTimeFormat(i18n.language, { timeStyle: 'medium' }).format(systemDate()) }) }),
    title: (_, rest) => {
      this.title = rest.trim() || null;
      return {};
    },
    tree: (args) => this.tree(args),
    type: (args) => {
      const paths = args.flatMap((arg) => matchPaths(this.cwd, arg));
      if (paths.length === 0) return args.length === 0 ? error('syntax') : error('fileNotFound');
      const fs = useFsStore.getState();
      if (paths.some((path) => fs.stat(path)?.type === 'folder')) return error('denied');
      return { text: paths.map((path) => (paths.length > 1 ? `\n${getBaseName(path)}\n\n` : '') + shownText(fs.readFile(path)).replace(/\r\n/g, '\n')).join('\n') };
    },
    ver: () => ({ text: `\nMicrosoft Windows XP [${t('version')} 5.1.2600]` }),
    vol: ([drive = this.cwd]) => ({ text: volumeText(drive) }),
    whoami: () => ({ text: `${useComputerStore.getState().name}\\${this.variable('username')}`.toLowerCase() }),
  };

  private changeDirectory(rest: string): CommandResult {
    const target = rest.replace(/^\s*\/d\b/i, '').trim().replace(/"/g, '');
    if (target === '') return { text: this.cwd };
    if (target.startsWith('\\\\')) return error('unc', { path: target });
    const isElsewhere = /^[a-z]:/i.test(target) && target[0].toUpperCase() !== this.cwd[0];
    if (isElsewhere && !isReady(target)) return error('drive');
    // « cd D: » dit où l'on en est sur l'autre lecteur.
    if (isElsewhere && target.length === 2) return { text: this.lastFolders[target.toUpperCase()] ?? `${target.toUpperCase()}\\` };
    const [path] = matchPaths(this.cwd, target);
    if (!path) return error('notFound');
    if (useFsStore.getState().stat(path)?.type !== 'folder') return error('folderName');
    // Sans /D, « cd » ne change pas de lecteur : il y prépare le dossier.
    if (isElsewhere && !/^\s*\/d\b/i.test(rest)) this.lastFolders[path.slice(0, 2)] = path;
    else this.go(path);
    return {};
  }

  private go(path: string): void {
    this.lastFolders[this.cwd.slice(0, 2)] = this.cwd;
    this.cwd = path;
  }

  /** « A: » : le dossier où l'on était sur ce lecteur, s'il existe encore. */
  private changeDrive(drive: string): CommandResult {
    if (!driveAt(drive)) return error('noDrive');
    if (!isReady(drive)) return error(driveAt(drive)?.medium ? 'unformatted' : 'drive');
    const last = this.lastFolders[drive];
    this.go(last && useFsStore.getState().exists(last) ? last : `${drive}\\`);
    return {};
  }

  private format(target?: string): CommandResult {
    if (!target || !/^[a-z]:$/i.test(target)) return error('formatDrive');
    const drive = target.toUpperCase() as DriveLetter;
    if (!driveAt(drive)) return error('noDrive');
    if (drive === 'C:') return error('formatInUse');
    if (drive === 'D:') return error('formatDisc');
    const isYes = (reply: string) => reply.trim().toLowerCase().startsWith(t('yes').toLowerCase());
    const askName = (): CommandResult => {
      const medium = mediumIn(useFsStore.getState().media, drive);
      if (!medium) return error('drive');
      return {
        text: t('format.working', { size: drive === 'A:' ? '1.44M' : `${Math.round(medium.capacity / 1024 ** 2)}M` }),
        ask: {
          question: t('format.name'),
          answer: (reply) => {
            if (reply.trim() !== '' && !isValidLabel(reply.trim(), medium.kind)) return error('badLabel');
            useFsStore.getState().formatDrive(drive, reply.trim());
            if (this.cwd.startsWith(drive)) this.cwd = `${drive}\\`;
            const total = formatNumber(medium.capacity);
            return { text: t('format.done', { total }), ask: { question: t('format.again'), answer: (again) => (isYes(again) ? this.format(target) : {}) } };
          },
        },
      };
    };
    return { ask: { question: t(drive === 'A:' ? 'format.insert' : 'format.warning', { drive }), answer: (reply) => (drive === 'A:' || isYes(reply) ? askName() : {}) } };
  }

  private label(args: string[]): CommandResult {
    const [first = ''] = args;
    const hasDrive = /^[a-z]:$/i.test(first);
    const drive = (hasDrive ? first : this.cwd.slice(0, 2)).toUpperCase() as DriveLetter;
    const name = args.slice(hasDrive ? 1 : 0).join(' ');
    if (!isReady(drive)) return error('drive');
    const rename = (label: string): CommandResult => {
      if (!isValidLabel(label, mediumIn(useFsStore.getState().media, drive)?.kind ?? 'disk')) return error('badLabel');
      useFsStore.getState().setVolumeLabel(drive, label);
      return {};
    };
    if (name) return rename(name);
    return { text: volumeText(drive), ask: { question: t('labelQuestion'), answer: (reply) => (reply.trim() === '' ? {} : rename(reply.trim())) } };
  }

  private dir(args: string[]): CommandResult {
    const options = args.filter((arg) => arg.startsWith('/')).join('').toLowerCase();
    const target = args.find((arg) => !arg.startsWith('/')) ?? '.';
    const path = resolvePath(this.cwd, target);
    if (!path) return error('fileNotFound');
    const fs = useFsStore.getState();
    const isFolder = !hasWildcard(target) && fs.stat(path)?.type === 'folder';
    const folder = isFolder ? path : getParentPath(path) ?? path;
    if (isNetworkPath(folder) && !fs.exists(rootOf(folder))) return error('network');
    if (fs.stat(folder)?.type !== 'folder') return error('notFound');

    const pattern = isFolder ? null : wildcard(getBaseName(path));
    const isListed = ({ hidden, name }: FsDirEntry) => (!hidden || options.includes('/a')) && (pattern?.test(name) ?? true);
    const sizeOf = (entries: FsDirEntry[]) => entries.reduce((sum, { size }) => sum + size, 0);
    let fileCount = 0;
    let byteCount = 0;
    let folderCount = 0;

    const list = (current: string): string[] => {
      const all = fs.readDir(current);
      const entries = all.filter(isListed).sort((a, b) => a.name.localeCompare(b.name));
      const files = entries.filter(({ type }) => type === 'file');
      fileCount += files.length;
      byteCount += sizeOf(files);
      folderCount += entries.length - files.length;
      const lines: string[] = [];
      if (options.includes('/b')) {
        lines.push(...entries.map((entry) => (options.includes('/s') ? entry.path : entry.name)));
      } else if (entries.length > 0) {
        lines.push(`\n ${t('directoryOf', { path: current })}\n`);
        if (options.includes('/w')) {
          const names = entries.map(({ name, type }) => (type === 'folder' ? `[${name}]` : name));
          const width = Math.max(...names.map((name) => name.length)) + 2;
          const columns = Math.max(1, Math.floor(80 / width));
          for (let index = 0; index < names.length; index += columns) {
            lines.push(names.slice(index, index + columns).map((name) => name.padEnd(width)).join('').trimEnd());
          }
        } else {
          const dots = pattern === null && !isRoot(current) ? ['.', '..'] : [];
          const stat = fs.stat(current);
          lines.push(
            ...dots.map((name) => `${formatStamp(stat?.modifiedAt ?? 0)}    ${t('dirMark').padEnd(15)}${name}`),
            ...entries.map(
              ({ name, type, size, modifiedAt }) =>
                `${formatStamp(modifiedAt)}    ${type === 'folder' ? `${t('dirMark').padEnd(15)}` : `${formatNumber(size).padStart(14)} `}${name}`
            )
          );
          if (dots.length > 0) folderCount += 2;
        }
        lines.push(`${String(files.length).padStart(16)} ${t('files')} ${formatNumber(sizeOf(files)).padStart(14)} ${t('bytes')}`);
      }
      if (options.includes('/s')) lines.push(...all.filter(({ type }) => type === 'folder').flatMap((entry) => list(entry.path)));
      return lines;
    };

    const lines = list(folder);
    if (options.includes('/b')) return lines.length > 0 ? { text: lines.join('\n') } : error('fileNotFound');
    const isEmpty = fileCount + folderCount === 0;
    if (isEmpty) lines.push(`\n ${t('directoryOf', { path: folder })}\n`, t('error.fileNotFound'));
    if (options.includes('/s') && !isEmpty) {
      lines.push(`\n     ${t('total')}`, `${String(fileCount).padStart(16)} ${t('files')} ${formatNumber(byteCount).padStart(14)} ${t('bytes')}`);
    }
    if (!isEmpty) lines.push(`${String(folderCount).padStart(16)} ${t('folders')} ${formatNumber(driveAt(isNetworkPath(folder) ? 'C:\\' : folder)?.freeBytes ?? 0).padStart(16)} ${t('bytesFree')}`);
    return { text: `${volumeText(folder)}\n${lines.join('\n')}`, failed: isEmpty };
  }

  private copy(args: string[]): CommandResult {
    const [source, target = '.'] = args.filter((arg) => !arg.startsWith('/'));
    if (!source) return error('syntax');
    const fs = useFsStore.getState();
    const [first] = matchPaths(this.cwd, source);
    // Copier un dossier copie ses fichiers.
    const files = first && !hasWildcard(source) && fs.stat(first)?.type === 'folder'
      ? fs.readDir(first).map((entry) => entry.path)
      : matchPaths(this.cwd, source);
    const paths = files.filter((path) => fs.stat(path)?.type === 'file');
    if (paths.length === 0) return error('fileNotFound');
    const destination = resolvePath(this.cwd, target);
    if (!destination) return error('notFound');
    const isFolder = fs.stat(destination)?.type === 'folder';
    if (!isFolder && !fs.exists(getParentPath(destination) ?? destination)) return error(isReady(destination) ? 'notFound' : 'drive');
    for (const path of paths) {
      const copy = isFolder ? childPath(destination, getBaseName(path)) : destination;
      if (copy.toLowerCase() === path.toLowerCase()) return { text: `${t('error.self')}\n${t('copied', { count: 0 })}`, failed: true };
      fs.writeFile(copy, fs.readFile(path), fs.readImage(path) ?? undefined);
    }
    const names = paths.length > 1 || hasWildcard(source) ? `${paths.map((path) => getBaseName(path)).join('\n')}\n` : '';
    return { text: names + t('copied', { count: paths.length }) };
  }

  private move(args: string[]): CommandResult {
    const [source, target = '.'] = args.filter((arg) => !arg.startsWith('/'));
    if (!source) return error('syntax');
    const fs = useFsStore.getState();
    const paths = matchPaths(this.cwd, source);
    if (paths.length === 0) return error('fileNotFound');
    const destination = resolvePath(this.cwd, target);
    if (!destination) return error('notFound');
    if (fs.stat(destination)?.type === 'folder') {
      paths.forEach((path) => fs.move(path, destination));
    } else {
      const folder = getParentPath(destination) ?? destination;
      if (paths.length > 1 || !fs.exists(folder)) return error('notFound');
      const moved = childPath(folder, getBaseName(paths[0]));
      if (moved.toLowerCase() !== paths[0].toLowerCase()) fs.move(paths[0], folder);
      fs.rename(moved, getBaseName(destination));
    }
    return { text: paths.join('\n') };
  }

  private delete(args: string[]): CommandResult {
    const targets = args.filter((arg) => !arg.startsWith('/'));
    if (targets.length === 0) return error('syntax');
    const fs = useFsStore.getState();
    const isQuiet = args.some((arg) => arg.toLowerCase() === '/q');
    const paths = targets.flatMap((target) => {
      const matches = matchPaths(this.cwd, target);
      // « del dossier » vide le dossier.
      return matches.flatMap((path) =>
        !hasWildcard(target) && fs.stat(path)?.type === 'folder' ? fs.readDir(path).map((entry) => entry.path) : [path]
      );
    }).filter((path) => fs.stat(path)?.type === 'file');
    if (paths.length === 0) return error('missing', { path: resolvePath(this.cwd, targets[0]) ?? targets[0] });
    const remove = (): CommandResult => {
      const locked = paths.filter((path) => fs.stat(path)?.readOnly);
      paths.filter((path) => !locked.includes(path)).forEach(fs.deletePermanently);
      return locked.length > 0 ? { text: locked.map((path) => `${path}\n${t('error.denied')}`).join('\n'), failed: true } : {};
    };
    const isEverything = targets.some((target) => /(^|\\)\*(\.\*)?$/.test(target) || fs.stat(resolvePath(this.cwd, target) ?? '')?.type === 'folder');
    return isEverything && !isQuiet ? this.confirm(t('sure', { path: resolvePath(this.cwd, targets[0]) }), remove) : remove();
  }

  private confirm(question: string, action: () => CommandResult): CommandResult {
    const isYes = (reply: string) => reply.trim().toLowerCase().startsWith(t('yes').toLowerCase());
    return { ask: { question: `${question} `, answer: (reply) => (isYes(reply) ? action() : {}) } };
  }

  private rename(source?: string, name?: string): CommandResult {
    if (!source || !name) return error('syntax');
    const paths = matchPaths(this.cwd, source);
    if (paths.length === 0) return error('fileNotFound');
    for (const path of paths) {
      // « ren *.txt *.bak » garde le nom et change l'extension.
      const [stem, extension] = name.split(/\.(?=[^.]*$)/);
      const old = getBaseName(path).split(/\.(?=[^.]*$)/);
      const renamed = [stem === '*' ? old[0] : stem, extension === '*' ? old[1] : extension].filter(Boolean).join('.');
      useFsStore.getState().rename(path, renamed);
    }
    return {};
  }

  private makeDirectory(args: string[]): CommandResult {
    if (args.length === 0) return error('syntax');
    const fs = useFsStore.getState();
    for (const arg of args) {
      const path = resolvePath(this.cwd, arg);
      if (!path) return error('syntax');
      if (fs.exists(path)) return error('folderExists', { name: arg });
      fs.mkdir(path, { recursive: true });
    }
    return {};
  }

  private removeDirectory(args: string[]): CommandResult {
    const options = args.filter((arg) => arg.startsWith('/')).join('').toLowerCase();
    const target = args.find((arg) => !arg.startsWith('/'));
    const [path] = target ? matchPaths(this.cwd, target) : [];
    if (!target) return error('syntax');
    if (!path) return error('fileNotFound');
    const fs = useFsStore.getState();
    if (fs.stat(path)?.type !== 'folder') return error('folderName');
    if (`${this.cwd}\\`.toLowerCase().startsWith(`${path}\\`.toLowerCase())) return error('inUse');
    if (fs.readDir(path).length > 0 && !options.includes('/s')) return error('notEmpty');
    const remove = (): CommandResult => {
      fs.deletePermanently(path);
      return {};
    };
    return options.includes('/s') && !options.includes('/q') ? this.confirm(t('sure', { path: target }), remove) : remove();
  }

  private attrib(args: string[]): CommandResult {
    const changes = args.filter((arg) => /^[+-][rh]$/i.test(arg));
    const target = args.find((arg) => !/^[+-/]/.test(arg)) ?? '*';
    const paths = matchPaths(this.cwd, target);
    if (paths.length === 0) return error('missing', { path: target });
    const fs = useFsStore.getState();
    if (changes.length > 0) {
      const attributes = Object.fromEntries(
        changes.map((change) => [change[1].toLowerCase() === 'r' ? 'readOnly' : 'hidden', change[0] === '+'])
      );
      paths.forEach((path) => fs.setAttributes(path, attributes));
      return {};
    }
    return {
      text: paths
        .map((path) => {
          const stat = fs.stat(path);
          return `A   ${stat?.hidden ? 'H' : ' '}${stat?.readOnly ? 'R' : ' '}     ${path}`;
        })
        .join('\n'),
    };
  }

  private tree(args: string[]): CommandResult {
    const target = args.find((arg) => !arg.startsWith('/')) ?? '.';
    const showsFiles = args.some((arg) => arg.toLowerCase() === '/f');
    const [path] = matchPaths(this.cwd, target);
    const fs = useFsStore.getState();
    if (!path || fs.stat(path)?.type !== 'folder') return error('notFound');
    const draw = (folder: string, indent: string): string[] => {
      const entries = fs.readDir(folder).filter(({ hidden }) => !hidden);
      const folders = entries.filter(({ type }) => type === 'folder');
      const files = showsFiles ? entries.filter(({ type }) => type === 'file') : [];
      return [
        ...files.map(({ name }) => `${indent}${folders.length > 0 ? '│   ' : '    '}${name}`),
        ...folders.flatMap((entry, index) => {
          const isLast = index === folders.length - 1;
          return [`${indent}${isLast ? '└───' : '├───'}${entry.name}`, ...draw(entry.path, `${indent}${isLast ? '    ' : '│   '}`)];
        }),
      ];
    };
    const lines = draw(path, '');
    tried('cmd-arborescence');
    return { text: [t('treeTitle'), isRoot(path) ? `${path.slice(0, 2)}.` : path, ...(lines.length > 0 ? lines : [t('noFolders')])].join('\n') };
  }

  private set(assignment: string): CommandResult {
    const [, name, value] = assignment.match(/^([^=]+)=(.*)$/) ?? [];
    if (name) {
      const known = Object.keys(this.variables).find((key) => key.toLowerCase() === name.toLowerCase()) ?? name;
      if (value === '') delete this.variables[known];
      else this.variables[known] = value;
      return {};
    }
    const lines = Object.entries(this.variables)
      .filter(([key]) => key.toLowerCase().startsWith(assignment.toLowerCase()))
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, content]) => `${key}=${content}`);
    return lines.length > 0 ? { text: lines.join('\n') } : error('variable', { name: assignment });
  }

  private ping(host?: string): CommandResult {
    if (!host) return error('syntax');
    const isLoop = /^(localhost|127\.0\.0\.1)$/i.test(host);
    const isNumeric = /^\d+(\.\d+){3}$/.test(host);
    const found = findHost(host);
    const answers = found ? isReachable(found) : host === ROUTER_ADDRESS && isOnline();
    // Sans son ordinateur allumé, un nom ne mène nulle part ; une adresse, si.
    if (!isNumeric && !answers) return error('pingUnknown', { host });
    const address = isLoop ? '127.0.0.1' : found?.address ?? host;
    const isLost = !answers;
    const text = isLost ? t(isOnline() ? 'pingTimeout' : 'pingUnreachable') : t('pingReply', { address, ttl: found ? 128 : 64 });
    const reply = { text, delay: isLost && isOnline() ? 4000 : 1000 };
    const statistics = t('pingEnd', { address, received: isLost ? 0 : 4, lost: isLost ? 4 : 0, percent: isLost ? 100 : 0 });
    return {
      timed: [
        { text: `\n${t('pingStart', { host: isNumeric ? host : `${host.toLowerCase() === 'localhost' ? found!.name : host} [${address}]` })}\n`, delay: 0 },
        { text, delay: isLost ? reply.delay : 200 },
        reply,
        reply,
        reply,
        { text: `\n${statistics}${isLost ? '' : `\n${t('pingTrip')}`}`, delay: 100 },
      ],
    };
  }
}

/** Le lecteur contient un disque lisible. */
const isReady = (path: string): boolean => driveAt(path)?.location != null;

/** Numéro de série : celui du disque dur, ou un nombre tiré du disque inséré. */
const serialOf = (id = ''): string => {
  if (id === '') return '5C3A-1F02';
  const hash = Array.from(id).reduce((sum, character) => (sum * 33 + character.charCodeAt(0)) >>> 0, 5381);
  return hash.toString(16).toUpperCase().padStart(8, '0').replace(/^(.{4})/, '$1-');
};

const volumeText = (path: string): string => {
  if (isNetworkPath(path)) return t('volume', { drive: rootOf(path), serial: serialOf(rootOf(path)) });
  const drive = driveAt(path);
  if (!drive || !isReady(path)) return t('error.drive');
  return t(drive.volume ? 'volumeNamed' : 'volume', { drive: drive.id, name: drive.volume, serial: serialOf(drive.medium?.id) });
};

const getBaseNameOrEmpty = (path: string | null | undefined): string => (path ? getBaseName(path) : '');

/** Programmes en cours ; les dossiers ouverts ne font qu'un avec le Bureau. */
const runningPrograms = (): { appId: string; pid: string }[] => [
  ...(useShellStore.getState().isRunning ? [{ appId: SHELL_APP, pid: SHELL_PID }] : []),
  ...useAppsStore.getState().instances.filter(({ appId }) => appId !== SHELL_APP),
];

/** Numéro de processus à la mode de Windows, tiré de l'identifiant interne. */
const numericPid = (pid: string): number =>
  1500 + (Array.from(pid).reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) % 600, 7) * 4);

