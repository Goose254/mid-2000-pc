import React, { useCallback, useEffect, useRef, useState } from 'react';

import { Cmos, CmosValues, defaultValues, loadCmos, replaceValues, saveCmos, valueKey } from '@/common/bios/cmos';
import { MAIN_MENU, SUBMENU_BY_ID } from '@/common/bios/menus';
import { tried } from '@/common/tips/triedStore';
import { setSystemTime, systemNow } from '@/common/utils/systemClock';
import {
  drawMainMenu,
  drawPrompt,
  drawSubMenu,
  HEIGHT,
  Hotspot,
  navigateFields,
  Prompt,
  selectableFields,
  WIDTH,
} from './draw';

const MAX_PASSWORD_LENGTH = 8;

const HELP: Prompt = {
  kind: 'message',
  lines: [
    'General Help',
    '',
    'Arrow keys : select an item',
    'Enter : list the values of an item',
    '+ - PgUp PgDn : change a value',
    'F5 : load the values saved in CMOS',
    'F6 : load the Fail-Safe defaults',
    'F7 : load the Optimized defaults',
    'F10 : save and exit     Esc : previous screen',
    '',
    'Press any key to continue',
  ],
};

/** Règle une partie de la date (mois, jour, année) ou de l'heure (h, min, s), sans toucher aux autres. */
const adjustClock = (time: number, kind: 'date' | 'time', part: number, step: 1 | -1): number => {
  const clock = new Date(time);
  const wrap = (value: number, count: number) => (value + step + count) % count;
  if (kind === 'time') {
    if (part === 0) clock.setHours(wrap(clock.getHours(), 24));
    else if (part === 1) clock.setMinutes(wrap(clock.getMinutes(), 60));
    else clock.setSeconds(wrap(clock.getSeconds(), 60));
    return clock.getTime();
  }
  const daysIn = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const [year, month, day] = [clock.getFullYear(), clock.getMonth(), clock.getDate()];
  if (part === 1) {
    clock.setDate(wrap(day - 1, daysIn(year, month)) + 1);
    return clock.getTime();
  }
  const nextYear = part === 2 ? Math.min(2099, Math.max(1980, year + step)) : year;
  const nextMonth = part === 0 ? wrap(month, 12) : month;
  clock.setFullYear(nextYear, nextMonth, Math.min(day, daysIn(nextYear, nextMonth)));
  return clock.getTime();
};

interface BiosSetupCanvasProps {
  /** Quitte le Setup : le PC redémarre. */
  onExit: () => void;
}

/**
 * Setup du BIOS, façon Award : un menu à deux colonnes, des pages de champs et
 * toutes les touches annoncées en bas de l'écran. Rien n'est enregistré avant
 * « Save & Exit ».
 */
const BiosSetupCanvas: React.FC<BiosSetupCanvasProps> = ({ onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hotspots = useRef<Hotspot[]>([]);
  const [saved] = useState(loadCmos);
  const [cmos, setCmos] = useState<Cmos>(saved);

  const [selection, setSelection] = useState({ col: 0, row: 0 });
  /** Page ouverte ; `null` sur le menu principal. */
  const [submenuId, setSubmenuId] = useState<string | null>(null);
  const [fieldIndex, setFieldIndex] = useState(0);
  const [part, setPart] = useState(0);
  const [prompt, setPrompt] = useState<Prompt | null>(null);

  /** Écart entre l'heure affichée et celle du PC, avant enregistrement. */
  const [clockShift, setClockShift] = useState(0);
  const [now, setNow] = useState(systemNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(systemNow()), 1000);
    return () => clearInterval(timer);
  }, []);

  const submenu = submenuId === null ? null : SUBMENU_BY_ID[submenuId];
  const field = submenu ? selectableFields(submenu)[fieldIndex]?.field : undefined;

  const setValues = (change: (values: CmosValues) => CmosValues) =>
    setCmos((previous) => ({ ...previous, values: change(previous.values) }));

  const changeValue = (step: 1 | -1) => {
    if (!field || submenuId === null) return;
    if (field.kind === 'enum') {
      const key = valueKey(submenuId, field.id);
      const count = field.options.length;
      setValues((values) => ({ ...values, [key]: (values[key] + step + count) % count }));
    } else if (field.kind !== 'display') {
      const current = systemNow() + clockShift;
      setClockShift(clockShift + adjustClock(current, field.kind, part, step) - current);
    }
  };

  const confirm = (message: string, isYesDefault: boolean, onYes: () => void) =>
    setPrompt({ kind: 'confirm', message, isYesDefault, onYes });

  const saveAndExit = () =>
    confirm('SAVE to CMOS and EXIT', true, () => {
      saveCmos(cmos);
      if (clockShift !== 0) {
        setSystemTime(systemNow() + clockShift);
        tried('bios-ordre-et-date');
      }
      onExit();
    });

  const loadValues = (name: string, source: CmosValues) =>
    confirm(`Load ${name}`, false, () => setValues((values) => replaceValues(values, source, submenuId)));
  const loadFailSafe = () => loadValues('Fail-Safe Defaults', defaultValues('fail'));
  const loadOptimized = () => loadValues('Optimized Defaults', defaultValues('opt'));

  /** Deux saisies identiques, ou aucune pour ne plus avoir de mot de passe. */
  const askPassword = (which: 'supervisorPassword' | 'userPassword') => {
    const store = (password: string) => setCmos((previous) => ({ ...previous, [which]: password }));
    const enter = (first: string) => {
      if (first === '') {
        store('');
        setPrompt({ kind: 'message', lines: ['PASSWORD DISABLED !!!', 'Press any key to continue...'] });
        return;
      }
      setPrompt({
        kind: 'password',
        title: 'Confirm Password:',
        buffer: '',
        onEnter: (second) => {
          if (second === first) {
            store(first);
            setPrompt(null);
          } else {
            setPrompt({ kind: 'message', lines: ['Passwords do not match !!!', 'Press any key to continue...'] });
          }
        },
      });
    };
    setPrompt({ kind: 'password', title: 'Enter Password:', buffer: '', onEnter: enter });
  };

  const activateMenuItem = (col: number, row: number) => {
    const item = MAIN_MENU[col][row];
    switch (item.kind) {
      case 'submenu':
        setSubmenuId(item.submenuId ?? null);
        setFieldIndex(0);
        setPart(0);
        break;
      case 'load-failsafe':
        loadFailSafe();
        break;
      case 'load-optimized':
        loadOptimized();
        break;
      case 'set-supervisor-pw':
        askPassword('supervisorPassword');
        break;
      case 'set-user-pw':
        askPassword('userPassword');
        break;
      case 'save-exit':
        saveAndExit();
        break;
      case 'exit-nosave':
        confirm('Quit Without Saving', false, onExit);
        break;
    }
  };

  /** Entrée sur un champ : la liste de ses valeurs, ou la partie suivante de l'horloge. */
  const activateField = (index: number) => {
    if (!submenu) return;
    const target = selectableFields(submenu)[index]?.field;
    if (target?.kind !== 'enum') {
      setPart((previous) => (previous + 1) % 3);
      return;
    }
    const key = valueKey(submenu.id, target.id);
    setPrompt({
      kind: 'options',
      title: target.label,
      options: target.options,
      index: cmos.values[key],
      onChoose: (option) => {
        setValues((values) => ({ ...values, [key]: option }));
        setPrompt(null);
      },
    });
  };

  const handlePromptKey = (current: Prompt, key: string) => {
    const close = () => setPrompt(null);
    switch (current.kind) {
      case 'message':
        close();
        break;
      case 'confirm':
        if (key.toLowerCase() === 'y' || (key === 'Enter' && current.isYesDefault)) {
          close();
          current.onYes();
        } else if (key.toLowerCase() === 'n' || key === 'Enter' || key === 'Escape') {
          close();
        }
        break;
      case 'options': {
        const { index, options } = current;
        const move = (step: number) => setPrompt({ ...current, index: (index + step + options.length) % options.length });
        if (key === 'Escape') close();
        else if (key === 'Enter') current.onChoose(index);
        else if (key === 'ArrowUp' || key === 'PageUp' || key === '-') move(-1);
        else if (key === 'ArrowDown' || key === 'PageDown' || key === '+') move(1);
        break;
      }
      case 'password':
        if (key === 'Escape') close();
        else if (key === 'Enter') current.onEnter(current.buffer);
        else if (key === 'Backspace') setPrompt({ ...current, buffer: current.buffer.slice(0, -1) });
        else if (key.length === 1) setPrompt({ ...current, buffer: (current.buffer + key).slice(0, MAX_PASSWORD_LENGTH) });
        break;
    }
  };

  const moveInMenu = (key: string) => {
    const { col, row } = selection;
    const count = MAIN_MENU[col].length;
    if (key === 'ArrowUp') setSelection({ col, row: (row - 1 + count) % count });
    else if (key === 'ArrowDown') setSelection({ col, row: (row + 1) % count });
    else setSelection({ col: key === 'ArrowLeft' ? 0 : 1, row });
  };

  const moveInSubmenu = (key: string) => {
    if (!submenu) return;
    const isSideways = key === 'ArrowLeft' || key === 'ArrowRight';
    const nextPart = part + (key === 'ArrowRight' ? 1 : -1);
    // Dans la date et l'heure, les flèches passent d'abord d'une partie à l'autre.
    if (isSideways && (field?.kind === 'date' || field?.kind === 'time') && nextPart >= 0 && nextPart <= 2) {
      setPart(nextPart);
      return;
    }
    const direction = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as const;
    setFieldIndex(navigateFields(submenu, fieldIndex, direction[key as keyof typeof direction]));
  };

  /** Retourne faux pour une touche sans effet ici. */
  const handleKey = (key: string): boolean => {
    if (prompt) {
      handlePromptKey(prompt, key);
      return true;
    }
    switch (key) {
      case 'F1':
        setPrompt(HELP);
        return true;
      case 'F5':
        loadValues('Previous Values', saved.values);
        return true;
      case 'F6':
        loadFailSafe();
        return true;
      case 'F7':
        loadOptimized();
        return true;
      case 'F10':
        saveAndExit();
        return true;
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight':
        if (submenu) moveInSubmenu(key);
        else moveInMenu(key);
        return true;
      case 'Enter':
        if (submenu) activateField(fieldIndex);
        else activateMenuItem(selection.col, selection.row);
        return true;
      case 'Escape':
        if (submenu) setSubmenuId(null);
        else confirm('Quit Without Saving', false, onExit);
        return true;
      case '+':
      case '=':
      case 'PageUp':
        changeValue(1);
        return true;
      case '-':
      case '_':
      case 'PageDown':
        changeValue(-1);
        return true;
      default:
        return false;
    }
  };

  const latestHandleKey = useRef(handleKey);
  latestHandleKey.current = handleKey;
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Les raccourcis du navigateur (Ctrl+R, Alt+F4...) restent à lui.
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      if (latestHandleKey.current(event.key)) event.preventDefault();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    const y = ((event.clientY - box.top) / box.height) * HEIGHT;
    const action = hotspots.current.find(
      (spot) => x >= spot.x && x < spot.x + spot.width && y >= spot.y && y < spot.y + spot.height
    )?.action;
    switch (action?.kind) {
      case 'key':
        handleKey(action.key);
        break;
      case 'menu':
        setSelection({ col: action.col, row: action.row });
        activateMenuItem(action.col, action.row);
        break;
      case 'field':
        setFieldIndex(action.index);
        if (action.part !== null) setPart(action.part);
        else activateField(action.index);
        break;
      case 'option':
        if (prompt?.kind === 'options') prompt.onChoose(action.index);
        break;
    }
  };

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    hotspots.current = [];
    if (submenuId === null) {
      drawMainMenu(ctx, hotspots.current, selection.col, selection.row);
    } else {
      const clock = new Date(now + clockShift);
      drawSubMenu(ctx, hotspots.current, SUBMENU_BY_ID[submenuId], cmos.values, fieldIndex, part, clock);
    }
    if (prompt) drawPrompt(ctx, hotspots.current, prompt);
  }, [submenuId, selection, cmos.values, fieldIndex, part, now, clockShift, prompt]);

  useEffect(() => {
    draw();
    void document.fonts?.ready.then(draw);
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      role="application"
      aria-label="CMOS Setup Utility"
      style={{ display: 'block' }}
      onClick={handleClick}
    />
  );
};

export default BiosSetupCanvas;
