/** Le terminal que root66 a laissé ouvert sur le bureau 4 : il répond, à sa façon. */
import i18n from 'i18next';

import { sharewareText } from '../texts';
import { DESKS } from './motion';

/** Ce que le terminal peut faire à la simulation. */
export interface ShellWorld {
  /** Programmes de Windows en marche, par leur nom de fichier. */
  programs: string[];
  now: Date;
  /** Minutes depuis le démarrage de Windows. */
  minutes: number;
  goTo: (desk: number) => void;
  spin: () => void;
}

export type Reply = { text: string } | { does: 'clear' | 'exit' | 'train' };

/** Ce que tapent les habitués de Windows. */
const FROM_DOS: Record<string, string> = { dir: 'ls', cls: 'clear', type: 'cat', copy: 'cp', del: 'rm', tasklist: 'ps', ipconfig: 'ifconfig', taskkill: 'kill' };
const EDITORS = ['vi', 'vim', 'emacs', 'nano', 'ed'];

const text = (key: string, values?: Record<string, string | number>): string => sharewareText(`cube.shell.${key}`, values);
const files = (): Record<string, string> => i18n.t('Shareware:cube.shell.files', { returnObjects: true }) as Record<string, string>;
const deskName = (desk: number): string => `${text('desks')}${desk + 1}`;

const cow = (words: string): string => {
  const line = words.slice(0, 60);
  return [` ${'_'.repeat(line.length + 2)}`, `( ${line} )`, ` ${'-'.repeat(line.length + 2)}`, '   \\', '    \\   (__)', '     \\  (oo)______', '        (  )      )~', '         \\/|| -- ||', '           ||    ||'].join('\n');
};

/** Une petite loco et ses deux wagons ; `sl` la fait passer. */
export const TRAIN = [
  '              ( )',
  '         (  )',
  '   __   []        _________   _________',
  '  |  |__||_____  |  66     | |  66     |',
  '  |            ) |_________| |_________|',
  "  '-O---O--OO-'~~'-O-----O-'~'-O-----O-'",
];

export const answer = (line: string, world: ShellWorld): Reply => {
  const [command = '', ...rest] = line.trim().split(/\s+/);
  const name = rest.join(' ');
  const says = (key: string, values?: Record<string, string | number>): Reply => ({ text: text(key, { name: name || command, ...values }) });
  const deskAt = (path: string): number => Array.from({ length: DESKS }, (_, desk) => deskName(desk)).indexOf(path.replace(/^\/|\/$/g, '').toLowerCase());

  if (EDITORS.includes(command)) return says('editor');
  if (FROM_DOS[command]) return says('dos', { name: command, word: FROM_DOS[command] });
  switch (command) {
    case '':
      return { text: '' };
    case 'help':
      return says('help');
    case 'clear':
    case 'reset':
      return { does: 'clear' };
    case 'exit':
    case 'logout':
      return { does: 'exit' };
    case 'sl':
      return { does: 'train' };
    case 'ls':
      return { text: [...Object.keys(files()), ...Array.from({ length: DESKS }, (_, desk) => `${deskName(desk)}/`)].join('  ') };
    case 'cat': {
      if (!name) return says('catAlone');
      if (deskAt(name) >= 0) return says('isDesk');
      const found = Object.entries(files()).find(([file]) => file.toLowerCase() === name.toLowerCase());
      return found ? { text: found[1] } : says('noFile', { command });
    }
    case 'cd': {
      if (!name || name === '~' || name === '.') return { text: '' };
      if (name === '..' || name === '/') return says('above');
      const desk = deskAt(name);
      if (desk < 0) return says('noFile', { command });
      world.goTo(desk);
      return { text: '' };
    }
    case 'cube':
      world.spin();
      return { text: '' };
    case 'ps':
      return { text: ['  PID TTY      CMD', ' 4096 pts/0    bash', ...world.programs.map((program, index) => ` ${String(1204 + index * 36).padStart(4)} ?        ${program}`)].join('\n') };
    case 'date':
      return { text: new Intl.DateTimeFormat(i18n.language, { dateStyle: 'full', timeStyle: 'medium' }).format(world.now) };
    case 'uptime':
      return says('uptime', { time: new Intl.DateTimeFormat(i18n.language, { timeStyle: 'medium' }).format(world.now), minutes: world.minutes });
    case 'echo':
      return { text: name };
    case 'apt-get':
    case 'apt':
    case 'aptitude':
      return rest[0] === 'moo' ? { text: cow(text('moo')) } : says('apt', { name: rest[1] ?? rest[0] ?? '?' });
    case 'cowsay':
      return { text: cow(name || text('cow')) };
    case 'fortune': {
      const sayings = i18n.t('Shareware:cube.shell.fortunes', { returnObjects: true }) as string[];
      return { text: sayings[Math.floor(Math.random() * sayings.length)] };
    }
    case 'kill':
    case 'killall':
      return says('kill');
    case 'ping':
      return says('ping', { name: name || 'localhost' });
    case 'uname':
    case 'whoami':
    case 'sudo':
    case 'su':
    case 'rm':
    case 'make':
    case 'wine':
    case 'startx':
    case 'man':
      return says(command === 'su' ? 'sudo' : command);
    default:
      return says('unknown', { name: command });
  }
};
