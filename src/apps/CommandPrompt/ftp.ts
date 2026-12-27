/** `ftp.exe` : envoie des fichiers au seul serveur qui en reçoive encore, celui des pages perso de Toile 2000. */
import i18n from 'i18next';

import { getBaseName, useFsStore } from '@/common/fs';
import { isOnline } from '@/common/stores/networkStore';
import { tried } from '@/common/tips/triedStore';
import { ACCOUNT, publish } from '@/kevin/site';
import type { CommandResult } from './shell';
import { resolvePath, splitArguments } from './shellPaths';

const t = (key: string, options: Record<string, unknown> = {}): string => i18n.t(`CommandPrompt:ftp.${key}`, { ...options, interpolation: { escapeValue: false } });

const PROMPT = 'ftp> ';
const COMMANDS = ['?', 'bye', 'cd', 'close', 'dir', 'help', 'lcd', 'ls', 'open', 'put', 'pwd', 'quit', 'user'];

/** Une question posée par `ftp` : le nom, le mot de passe, ou la commande suivante. */
interface Asking {
  question: string;
  answer: (reply: string) => Asking | null;
}

/** Une connexion. Les réponses numérotées sont celles du serveur, en anglais comme partout. */
class FtpSession {
  private isConnected = false;
  private isLoggedIn = false;
  private lines: string[] = [];

  constructor(private folder: string) {}

  /** Ce qui s'est écrit depuis la dernière fois. */
  takeText(): string {
    const text = this.lines.join('\n');
    this.lines = [];
    return text;
  }

  print(...lines: string[]): void {
    this.lines.push(...lines);
  }

  open(host: string): Asking {
    if (!isOnline() || host.toLowerCase() !== ACCOUNT.host) {
      this.print(t('unknownHost', { host }));
      return this.next();
    }
    this.isConnected = true;
    this.print(t('connected', { host: ACCOUNT.host }), '220 Toile 2000 - ftpd 2.4.1');
    return { question: t('user', { host: ACCOUNT.host }), answer: (user) => this.askPassword(user.trim()) };
  }

  next(): Asking {
    return { question: PROMPT, answer: (line) => this.run(line) };
  }

  private askPassword(user: string): Asking {
    this.print(`331 Password required for ${user}.`);
    return {
      question: t('password'),
      answer: (password) => {
        this.isLoggedIn = user.toLowerCase() === ACCOUNT.user && password.trim() === ACCOUNT.password;
        this.print(...(this.isLoggedIn ? [`230 User ${ACCOUNT.user} logged in.`] : ['530 Login incorrect.', t('failed')]));
        return this.next();
      },
    };
  }

  private put(name: string): void {
    const fs = useFsStore.getState();
    const path = resolvePath(this.folder, name);
    if (!path || fs.stat(path)?.type !== 'file') return this.print(t('noFile', { name }));
    const content = fs.readFile(path);
    this.print('200 PORT command successful.', `150 Opening ASCII mode data connection for ${getBaseName(path)}.`, '226 Transfer complete.', t('sent', { size: content.length, rate: (content.length / 512).toFixed(2) }));
    // Le reste du site n'est lié nulle part : seule sa page d'accueil se voit.
    if (getBaseName(path).toLowerCase() !== 'index.html') return;
    void publish(content).then((hasChanged) => hasChanged && tried('pc-kevin-site'));
  }

  private run(line: string): Asking | null {
    const [typed = '', argument = ''] = splitArguments(line);
    const wanted = typed.toLowerCase();
    if (wanted === '') return this.next();
    const command = COMMANDS.find((name) => name === wanted) ?? COMMANDS.find((name) => name.startsWith(wanted));
    if (command === 'bye' || command === 'quit') {
      if (this.isConnected) this.print('221 Goodbye.');
      return null;
    }
    if (command === 'open') return this.open(argument);
    if (command === '?' || command === 'help') this.print(t('help'));
    else if (command === 'lcd') {
      const path = argument === '' ? this.folder : resolvePath(this.folder, argument);
      if (path && useFsStore.getState().stat(path)?.type === 'folder') this.folder = path;
      this.print(path === this.folder ? t('folder', { path }) : t('noFile', { name: argument }));
    } else if (!command) this.print(t('invalid'));
    else if (!this.isConnected) this.print(t('notConnected'));
    else if (command === 'user') return this.askPassword(argument);
    else if (command === 'close') {
      this.isConnected = false;
      this.isLoggedIn = false;
      this.print('221 Goodbye.');
    } else if (!this.isLoggedIn) this.print('530 Please login with USER and PASS.');
    else if (command === 'pwd') this.print(`257 "/${ACCOUNT.user}" is current directory.`);
    else if (command === 'cd') this.print(argument.replace(/[/\\]/g, '').toLowerCase() === ACCOUNT.user || argument === '/' ? '250 CWD command successful.' : `550 ${argument}: No such file or directory.`);
    else if (command === 'put') this.put(argument);
    else this.print('150 Opening ASCII mode data connection for file list.', 'index.html', '226 Transfer complete.');
    return this.next();
  }
}

export const ftp = (args: string[], cwd: string): CommandResult => {
  const script = args.find((arg) => /^-s:/i.test(arg))?.slice(3);
  const host = args.find((arg) => !arg.startsWith('-'));
  const session = new FtpSession(cwd);
  const first = host ? session.open(host) : session.next();
  if (script !== undefined) {
    const path = resolvePath(cwd, script);
    const fs = useFsStore.getState();
    if (!path || fs.stat(path)?.type !== 'file') return { text: t('noFile', { name: script }), failed: true };
    let asking: Asking | null = first;
    for (const line of fs.readFile(path).split(/\r?\n/)) {
      if (!asking) break;
      // Un mot de passe ne s'écrit pas à l'écran.
      session.print(asking.question + (asking.question === t('password') ? '' : line));
      asking = asking.answer(line);
    }
    return { text: session.takeText() };
  }
  const ask = (asking: Asking | null): CommandResult => ({
    text: session.takeText(),
    ...(asking && { ask: { question: asking.question, answer: (reply) => ask(asking.answer(reply)) } }),
  });
  return ask(first);
};
