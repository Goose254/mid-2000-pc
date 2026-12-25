import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { blankPartition, finishTextSetup, HARD_DISK_BYTES, hasWindows, SetupMode } from '@/common/boot/install';
import { SYSTEM32, useFsStore } from '@/common/fs';
import type { FsFolderNode } from '@/common/fs';
import { startWork } from '@/common/machine/activity';
import { tried } from '@/common/tips/triedStore';
import { KeyHandler, TextScreen } from '../TextScreen/TextScreen';
import { ROWS, TextGrid, wrapText } from '../TextScreen/textGrid';

const MEGABYTE = 1024 ** 2;
const DISK_MB = HARD_DISK_BYTES / MEGABYTE;
/** Place que prend Windows une fois installé. */
const WINDOWS_MB = 1434;
const MINIMUM_MB = 1500;
const RESTART_SECONDS = 15;
const LICENCE_LINES = 17;

type FormatChoice = 'ntfsQuick' | 'fatQuick' | 'ntfs' | 'fat' | 'convert' | 'keep';

type Screen =
  | { kind: 'inspecting' }
  | { kind: 'loading'; step: number }
  | { kind: 'welcome' }
  | { kind: 'licence'; top: number }
  | { kind: 'repair' }
  | { kind: 'partitions'; row: number }
  | { kind: 'systemPartition' }
  | { kind: 'delete' }
  | { kind: 'create'; size: string }
  | { kind: 'tooMany' }
  | { kind: 'tooSmall' }
  | { kind: 'format'; isNew: boolean; row: number }
  | { kind: 'confirmFormat'; choice: FormatChoice }
  | { kind: 'overwrite' }
  | { kind: 'formatting'; choice: FormatChoice; percent: number }
  | { kind: 'copying'; mode: SetupMode; percent: number }
  | { kind: 'initialising'; mode: SetupMode }
  | { kind: 'done'; mode: SetupMode; seconds: number };

/** Fichiers dont le nom défile pendant la copie. */
const COPIED = [...Object.keys(SYSTEM32), 'explorer.exe', 'msgsm32.acm', 'ntoskrnl.exe', 'comctl32.dll', 'shlwapi.dll', 'luna.msstyles', 'tahoma.ttf', 'arial.ttf', 'c_1252.nls', 'locale.nls', 'mshtml.dll', 'wmploc.dll', 'dxmasf.dll'];

interface TextSetupProps {
  /** « R » : la Console de récupération. */
  onConsole: () => void;
  /** L'utilisateur quitte : l'ordinateur redémarre. */
  onQuit: () => void;
}

/** Première partie de l'installation de Windows : l'écran bleu en mode texte. */
export const TextSetup: React.FC<TextSetupProps> = ({ onConsole, onQuit }) => {
  const { t } = useTranslation('TextSetup');
  const root = useFsStore((state) => state.root);
  const [screen, setScreen] = useState<Screen>({ kind: 'inspecting' });
  const [isQuitting, setIsQuitting] = useState(false);

  const drivers = t('drivers', { returnObjects: true }) as string[];
  const hasPartition = root.fileSystem !== 'none' || root.capacity !== undefined;
  const isFormatted = root.fileSystem !== 'none';
  const sizeMb = Math.round((root.capacity ?? HARD_DISK_BYTES) / MEGABYTE);
  const disk = t('disk', { size: DISK_MB });
  const fileSystem = root.fileSystem ?? 'NTFS';
  const partitionText = (isFormatted ? t('partition', { fileSystem }) : t('newPartition')).padEnd(35);
  const partition = `C:  ${partitionText}${String(sizeMb).padStart(6)} ${t('megabytes')}`;
  const freeMb = Math.max(0, sizeMb - (hasWindows(root) ? WINDOWS_MB : 0));

  /** Lignes de la liste des partitions : la partition, puis l'espace qui reste. */
  const spaces = hasPartition ? [...(['partition'] as const), ...(sizeMb < DISK_MB ? (['space'] as const) : [])] : (['space'] as const);
  const formatChoices: FormatChoice[] = !isFormatted
    ? ['ntfsQuick', 'fatQuick', 'ntfs', 'fat']
    : ['ntfsQuick', 'fatQuick', 'ntfs', 'fat', ...(root.fileSystem === 'FAT32' ? (['convert'] as const) : []), 'keep'];

  const licence = wrapText(t('licence'), 74);
  const setDisk = (next: FsFolderNode) => useFsStore.getState().replaceRoot(next);

  /** Windows va-t-il en remplacer un autre ? */
  const install = useCallback(() => setScreen(hasWindows(useFsStore.getState().root) ? { kind: 'overwrite' } : { kind: 'copying', mode: 'fresh', percent: 0 }), []);

  const applyFormat = useCallback((choice: FormatChoice) => {
    const { root: current, replaceRoot } = useFsStore.getState();
    if (choice === 'convert') {
      replaceRoot({ ...current, fileSystem: undefined }, true);
    } else {
      replaceRoot(blankPartition(choice.startsWith('fat') ? 'FAT32' : undefined, current.capacity));
    }
    install();
  }, [install]);

  // Ce qui avance tout seul.
  useEffect(() => {
    if (isQuitting) return;
    let wait = 0;
    let next: (() => void) | null = null;
    if (screen.kind === 'inspecting') [wait, next] = [2200, () => setScreen({ kind: 'loading', step: 0 })];
    else if (screen.kind === 'loading') {
      // Le dernier pas : « Le programme d'installation démarre Windows ».
      [wait, next] = [screen.step === 0 ? 1800 : screen.step > drivers.length ? 1600 : 260, () => setScreen(screen.step > drivers.length ? { kind: 'welcome' } : { kind: 'loading', step: screen.step + 1 })];
    } else if (screen.kind === 'formatting') {
      const isQuick = screen.choice.endsWith('Quick') || screen.choice === 'convert';
      [wait, next] = [isQuick ? 160 : 260, () => (screen.percent >= 100 ? applyFormat(screen.choice) : setScreen({ ...screen, percent: Math.min(100, screen.percent + (isQuick ? 5 : 1)) }))];
    } else if (screen.kind === 'copying') {
      [wait, next] = [300, () => setScreen(screen.percent >= 100 ? { kind: 'initialising', mode: screen.mode } : { ...screen, percent: screen.percent + 1 })];
    } else if (screen.kind === 'initialising') [wait, next] = [3500, () => setScreen({ kind: 'done', mode: screen.mode, seconds: RESTART_SECONDS })];
    else if (screen.kind === 'done') [wait, next] = [1000, () => (screen.seconds <= 1 ? void finishTextSetup(screen.mode) : setScreen({ ...screen, seconds: screen.seconds - 1 }))];
    if (!next) return;
    const timer = setTimeout(next, wait);
    return () => clearTimeout(timer);
  }, [screen, isQuitting, drivers.length, applyFormat]);

  const isDiskBusy = !isQuitting && ['loading', 'formatting', 'copying', 'initialising'].includes(screen.kind);
  useEffect(() => (isDiskBusy ? startWork('setup') : undefined), [isDiskBusy]);

  const toPartitions = () => setScreen({ kind: 'partitions', row: 0 });
  const createPartition = (megabytes: number) => {
    setDisk(blankPartition('none', megabytes * MEGABYTE));
    setScreen(megabytes < MINIMUM_MB ? { kind: 'partitions', row: 0 } : { kind: 'format', isNew: true, row: 0 });
  };

  /** Lettre de commande : elle change avec la langue. */
  const isKey = (key: string, name: string): boolean => key.toLowerCase() === t(`keys.${name}`);

  const handleKey: KeyHandler = (key, event) => {
    if (event && (event.ctrlKey || event.altKey)) return false;
    if (isQuitting) {
      if (key === 'F3') onQuit();
      else if (key === 'Enter') setIsQuitting(false);
      return true;
    }
    const isWorking = ['inspecting', 'loading', 'formatting', 'copying', 'initialising', 'done'].includes(screen.kind);
    if (key === 'F3' && !isWorking) {
      setIsQuitting(true);
      return true;
    }
    const isEnter = key === 'Enter';
    const isEscape = key === 'Escape';
    const offset = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
    const picked = key.startsWith('row:') ? Number(key.slice(4)) : null;

    switch (screen.kind) {
      case 'welcome':
        if (isEnter) setScreen({ kind: 'licence', top: 0 });
        else if (isKey(key, 'repair')) onConsole();
        break;
      case 'licence': {
        const last = Math.max(0, licence.length - LICENCE_LINES);
        if (key === 'F8') setScreen(hasWindows(root) ? { kind: 'repair' } : { kind: 'partitions', row: 0 });
        else if (isEscape) onQuit();
        else if (key === 'PageDown' || key === ' ' || key === 'ArrowDown') {
          tried('contrat-de-licence');
          setScreen({ kind: 'licence', top: Math.min(last, screen.top + (key === 'ArrowDown' ? 1 : LICENCE_LINES)) });
        } else if (key === 'PageUp' || key === 'ArrowUp') setScreen({ kind: 'licence', top: Math.max(0, screen.top - (key === 'ArrowUp' ? 1 : LICENCE_LINES)) });
        break;
      }
      case 'repair':
        if (isKey(key, 'repair')) setScreen({ kind: 'copying', mode: 'repair', percent: 0 });
        else if (isEscape) toPartitions();
        break;
      case 'partitions': {
        if (offset) setScreen({ ...screen, row: Math.min(spaces.length - 1, Math.max(0, screen.row + offset)) });
        else if (picked !== null) setScreen({ ...screen, row: picked });
        const space = spaces[screen.row] ?? spaces[0];
        if (isKey(key, 'create') && space === 'space') setScreen(hasPartition ? { kind: 'tooMany' } : { kind: 'create', size: String(DISK_MB) });
        else if (isKey(key, 'delete') && space === 'partition') setScreen(isFormatted ? { kind: 'systemPartition' } : { kind: 'delete' });
        else if (isEnter && space === 'space') {
          if (hasPartition) setScreen({ kind: 'tooMany' });
          else createPartition(DISK_MB);
        } else if (isEnter) setScreen(sizeMb < MINIMUM_MB ? { kind: 'tooSmall' } : { kind: 'format', isNew: false, row: formatChoices.length - 1 });
        break;
      }
      case 'systemPartition':
        if (isEnter) setScreen({ kind: 'delete' });
        else if (isEscape) toPartitions();
        break;
      case 'delete':
        if (isKey(key, 'confirmDelete')) {
          setDisk(blankPartition('none'));
          toPartitions();
        } else if (isEscape) toPartitions();
        break;
      case 'create': {
        const size = Number(screen.size);
        if (isEscape) toPartitions();
        else if (key === 'Backspace') setScreen({ ...screen, size: screen.size.slice(0, -1) });
        else if (/^\d$/.test(key) && screen.size.length < 5) setScreen({ ...screen, size: screen.size + key });
        else if (isEnter && size >= 8 && size <= DISK_MB) createPartition(size);
        break;
      }
      case 'tooMany':
      case 'tooSmall':
        if (isEnter) toPartitions();
        break;
      case 'format': {
        if (offset) setScreen({ ...screen, row: Math.min(formatChoices.length - 1, Math.max(0, screen.row + offset)) });
        else if (picked !== null) setScreen({ ...screen, row: picked });
        else if (isEscape) toPartitions();
        else if (isEnter) {
          const choice = formatChoices[screen.row];
          if (choice === 'keep') install();
          else if (screen.isNew || choice === 'convert' || !isFormatted) setScreen({ kind: 'formatting', choice, percent: 0 });
          else setScreen({ kind: 'confirmFormat', choice });
        }
        break;
      }
      case 'confirmFormat':
        if (isKey(key, 'format')) setScreen({ kind: 'formatting', choice: screen.choice, percent: 0 });
        else if (isEscape) toPartitions();
        break;
      case 'overwrite':
        if (isKey(key, 'confirmDelete')) setScreen({ kind: 'copying', mode: 'fresh', percent: 0 });
        else if (isEscape) toPartitions();
        break;
      case 'done':
        if (isEnter) void finishTextSetup(screen.mode);
        break;
      default:
        return false;
    }
    return true;
  };

  // --- Dessin -------------------------------------------------------------------

  const isBlack = screen.kind === 'inspecting';
  const grid = new TextGrid(isBlack ? 'grey' : 'setup');
  let caret: [number, number] | undefined;

  /** Barre du bas : chaque touche se clique aussi. */
  const bar = (items: [key: string, label: string][], text = '') => {
    grid.fill(0, ROWS - 1, 80, 1, 'bar');
    let x = 2;
    items.forEach(([key, label]) => {
      const shown = t(`bar.${label}`);
      grid.put(x, ROWS - 1, shown, 'bar', key);
      x += shown.length + 3;
    });
    grid.put(x, ROWS - 1, text, 'bar');
  };
  const heading = (title: string) => grid.put(1, 1, title).put(0, 2, '═'.repeat(title.length + 2));
  const values = { partition: partition.trim(), disk, interpolation: { escapeValue: false } };

  const progress = (label: string, percent: number, y = 14) => {
    grid.box(6, y, 68, 8, true).put(8, y + 1, label).center(y + 3, `${percent} %`).box(12, y + 4, 56, 3);
    grid.put(13, y + 5, '█'.repeat(Math.round((percent / 100) * 54)), 'setupYellow');
  };

  if (!isBlack) heading(t(screen.kind === 'licence' ? 'licenceTitle' : 'title'));
  switch (screen.kind) {
    case 'inspecting':
      grid.write(0, 1, t('inspecting'));
      break;
    case 'loading':
      bar([], screen.step === 0 ? t('f6') : screen.step > drivers.length ? t('starting') : t('loading', { name: drivers[screen.step - 1] }));
      break;
    case 'welcome':
      grid.put(3, 4, t('welcome.title'), 'setupWhite').write(3, 6, t('welcome.text'));
      bar([['Enter', 'continue'], [t('keys.repair'), 'repair'], ['F3', 'quit']]);
      break;
    case 'licence':
      licence.slice(screen.top, screen.top + LICENCE_LINES).forEach((line, index) => grid.put(3, 5 + index, line));
      bar([['F8', 'accept'], ['Escape', 'refuse'], ...(screen.top + LICENCE_LINES < licence.length ? ([['PageDown', 'next']] as [string, string][]) : []), ...(screen.top > 0 ? ([['PageUp', 'previous']] as [string, string][]) : [])]);
      break;
    case 'repair':
      grid.write(3, 4, t('repair'));
      grid.box(3, 17, 74, 5).put(5, 18, 'C:\\WINDOWS "Microsoft Windows XP Professionnel"'.replace('Professionnel', t('title').includes('Professional') ? 'Professional' : 'Professionnel').padEnd(70), 'setupInverse');
      bar([['F3', 'quit'], [t('keys.repair'), 'repair'], ['Escape', 'skipRepair']]);
      break;
    case 'partitions': {
      grid.write(3, 4, t('partitions'));
      grid.box(3, 16, 74, 7).put(5, 17, disk);
      spaces.forEach((space, row) => {
        const text = space === 'space'
          ? `    ${t('unpartitioned').padEnd(35)}${String(hasPartition ? DISK_MB - sizeMb : DISK_MB).padStart(6)} ${t('megabytes')}`
          : `${partition} ${isFormatted ? t('free', { size: String(freeMb).padStart(5) }) : ''}`;
        grid.put(5, 19 + row, text.padEnd(70), row === screen.row ? 'setupInverse' : 'setup', `row:${row}`);
      });
      const onSpace = (spaces[screen.row] ?? spaces[0]) === 'space';
      bar([['Enter', 'install'], onSpace ? [t('keys.create'), 'create'] : [t('keys.delete'), 'delete'], ['F3', 'quit']]);
      break;
    }
    case 'systemPartition':
      grid.write(3, 4, t('systemPartition'));
      bar([['Enter', 'continue'], ['Escape', 'cancel']]);
      break;
    case 'delete':
      grid.write(3, 4, t('delete', values));
      bar([[t('keys.confirmDelete'), 'deleteShort'], ['Escape', 'cancel']]);
      break;
    case 'create': {
      const y = grid.write(3, 4, t('create', { ...values, max: DISK_MB })) + 1;
      const label = t('createSize');
      grid.put(3, y, label).put(4 + label.length, y, screen.size.padEnd(6), 'setupInverse');
      caret = [4 + label.length + screen.size.length, y];
      bar([['Enter', 'createEnter'], ['Escape', 'cancel'], ['F3', 'quit']]);
      break;
    }
    case 'tooMany':
    case 'tooSmall':
      grid.write(3, 4, t(screen.kind, { size: MINIMUM_MB }));
      bar([['Enter', 'continue']]);
      break;
    case 'format':
      grid.write(3, 4, t(screen.isNew ? 'formatNew' : 'formatOld', values));
      formatChoices.forEach((choice, row) => grid.put(4, 16 + row, ` ${t(`format.${choice}`)} `, row === screen.row ? 'setupInverse' : 'setup', `row:${row}`));
      bar([['Enter', 'continue'], ['Escape', 'cancel']]);
      break;
    case 'confirmFormat':
      grid.write(3, 4, t('confirmFormat', values));
      bar([[t('keys.format'), 'format'], ['Escape', 'cancel']]);
      break;
    case 'overwrite':
      grid.write(3, 4, t('overwrite'));
      bar([[t('keys.confirmDelete'), 'deleteShort'], ['Escape', 'cancel'], ['F3', 'quit']]);
      break;
    case 'formatting':
      grid.write(10, 5, t('formatting', values));
      progress(t('formattingBox'), screen.percent);
      bar([]);
      break;
    case 'copying': {
      t('copying').split('\n').forEach((line, index) => grid.center(6 + index, line));
      progress(t('copyingBox'), screen.percent);
      const name = COPIED[(screen.percent * 7) % COPIED.length];
      bar([]);
      grid.put(42, ROWS - 1, `│ ${t('bar.copying', { name })}`, 'bar');
      break;
    }
    case 'initialising':
      t('initialising').split('\n').forEach((line, index) => grid.center(8 + index, line));
      bar([], t('bar.saving'));
      break;
    case 'done': {
      grid.write(6, 5, t('done'));
      grid.box(6, 14, 68, 6, true).put(8, 15, t('restartBox', { seconds: screen.seconds })).box(12, 16, 56, 3);
      grid.put(13, 17, '█'.repeat(Math.round((1 - screen.seconds / RESTART_SECONDS) * 54)), 'setupYellow');
      bar([['Enter', 'restart']]);
      break;
    }
  }
  if (isQuitting) {
    const lines = t('quit').split('\n');
    const y = 8 + lines.length;
    grid.box(11, 6, 58, lines.length + 4, true, 'setupInverse');
    lines.forEach((line, index) => grid.put(14, 7 + index, line, 'setupInverse'));
    grid.put(11, y - 1, `╠${'═'.repeat(56)}╣`, 'setupInverse');
    grid.put(14, y, t('bar.quit'), 'setupInverse', 'F3').put(17 + t('bar.quit').length, y, t('bar.continue'), 'setupInverse', 'Enter');
  }

  return <TextScreen grid={grid} label={t('label')} onKey={handleKey} caret={caret} />;
};
