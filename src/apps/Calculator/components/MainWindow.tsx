import React, { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './calculator.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { readStored, writeStored } from '@/common/utils/storage';
import CalculatorIcon from '@/assets/icons/calculator.svg';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { Radio } from '@/components/atoms/Radio/Radio';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import {
  AngleUnit,
  CalculatorKey,
  CalculatorState,
  displayText,
  INITIAL_CALCULATOR,
  pressKey,
  Radix,
  setRadix,
  setWordSize,
  UnaryFunction,
  WordSize,
} from '../engine';

const SETTINGS_KEY = 'mid-2000-pc-calculator-v1';
const SIZES = { standard: { width: 260, height: 260 }, scientific: { width: 480, height: 318 } };

const RADIXES: { value: Radix; label: string; key: string }[] = [
  { value: 16, label: 'Hex', key: 'F5' },
  { value: 10, label: 'Dec', key: 'F6' },
  { value: 8, label: 'Oct', key: 'F7' },
  { value: 2, label: 'Bin', key: 'F8' },
];
const ANGLES: { value: AngleUnit; key: string }[] = [
  { value: 'degrees', key: 'F2' },
  { value: 'radians', key: 'F3' },
  { value: 'grads', key: 'F4' },
];
const WORDS: { value: WordSize; label?: string; key: string }[] = [
  { value: 64, label: 'Qword', key: 'F12' },
  { value: 32, label: 'Dword', key: 'F2' },
  { value: 16, label: 'Word', key: 'F3' },
  // Traduit : `word.8`.
  { value: 8, key: 'F4' },
];

/** Bouton : texte, touche envoyée, couleur du texte. */
interface Face {
  label: string;
  key: CalculatorKey | 'fe';
  color: 'blue' | 'red' | 'purple';
  /** Second rôle, « Inv » cochée. */
  inverse?: CalculatorKey;
  /** Avec « Hyp » cochée, puis avec « Inv » et « Hyp ». */
  hyperbolic?: [UnaryFunction, UnaryFunction];
  /** N'existe qu'en décimal. */
  decimalOnly?: boolean;
}

const digit = (label: string): Face => ({ label, key: { type: 'digit', digit: label }, color: 'blue' });
const unary = (label: string, name: UnaryFunction, inverse?: CalculatorKey): Face => ({
  label,
  key: { type: 'unary', name },
  color: 'purple',
  inverse,
  decimalOnly: name !== 'not' && name !== 'int',
});
const inverseUnary = (name: UnaryFunction): CalculatorKey => ({ type: 'unary', name });
const binary = (label: string, operator: Extract<CalculatorKey, { type: 'binary' }>['operator'], color: Face['color'] = 'red'): Face => ({
  label,
  key: { type: 'binary', operator },
  color,
});
const memory = (label: string, action: Extract<CalculatorKey, { type: 'memory' }>['action']): Face => ({
  label,
  key: { type: 'memory', action },
  color: 'red',
});

const DIVIDE = binary('/', '/');
const MULTIPLY = binary('*', '*');
const SUBTRACT = binary('-', '-');
const ADD = binary('+', '+');
const EQUALS: Face = { label: '=', key: { type: 'equals' }, color: 'red' };
const NEGATE: Face = { label: '+/-', key: { type: 'unary', name: 'negate' }, color: 'blue' };
const MEMORY = { MC: memory('MC', 'clear'), MR: memory('MR', 'recall'), MS: memory('MS', 'store'), 'M+': memory('M+', 'add') };
const point = (mark: string): Face => ({ label: mark, key: { type: 'point' }, color: 'blue', decimalOnly: true });
const blue = (face: Face): Face => ({ ...face, color: 'blue' });

/** `null` : place vide, ou touche statistique que l'on ne propose pas. */
const standardRows = (mark: string): Face[][] => [
  [MEMORY.MC, digit('7'), digit('8'), digit('9'), DIVIDE, blue(unary('sqrt', 'sqrt'))],
  [MEMORY.MR, digit('4'), digit('5'), digit('6'), MULTIPLY, { label: '%', key: { type: 'percent' }, color: 'blue' }],
  [MEMORY.MS, digit('1'), digit('2'), digit('3'), SUBTRACT, blue(unary('1/x', 'inverse'))],
  [MEMORY['M+'], digit('0'), NEGATE, point(mark), ADD, EQUALS],
];

const FUNCTION_ROWS: Face[][] = [
  [
    { label: 'F-E', key: 'fe', color: 'purple', decimalOnly: true },
    { label: '(', key: { type: 'open' }, color: 'purple' },
    { label: ')', key: { type: 'close' }, color: 'purple' },
  ],
  [unary('dms', 'dms', inverseUnary('fromDms')), { label: 'Exp', key: { type: 'exponent' }, color: 'purple', decimalOnly: true }, unary('ln', 'ln', inverseUnary('exp'))],
  [
    { ...unary('sin', 'sin', inverseUnary('asin')), hyperbolic: ['sinh', 'asinh'] },
    { ...binary('x^y', 'pow', 'purple'), inverse: { type: 'binary', operator: 'root' } },
    unary('log', 'log', inverseUnary('tenPow')),
  ],
  [{ ...unary('cos', 'cos', inverseUnary('acos')), hyperbolic: ['cosh', 'acosh'] }, unary('x^3', 'cube', inverseUnary('cubeRoot')), unary('n!', 'factorial')],
  [{ ...unary('tan', 'tan', inverseUnary('atan')), hyperbolic: ['tanh', 'atanh'] }, unary('x^2', 'square', inverseUnary('sqrt')), unary('1/x', 'inverse')],
];

const scientificRows = (mark: string): Face[][] => [
  [MEMORY.MC, digit('7'), digit('8'), digit('9'), DIVIDE, binary('Mod', 'mod'), binary('And', 'and')],
  [MEMORY.MR, digit('4'), digit('5'), digit('6'), MULTIPLY, binary('Or', 'or'), binary('Xor', 'xor')],
  [MEMORY.MS, digit('1'), digit('2'), digit('3'), SUBTRACT, { ...binary('Lsh', 'lsh'), inverse: { type: 'binary', operator: 'rsh' } }, { ...unary('Not', 'not'), color: 'red' }],
  [MEMORY['M+'], digit('0'), NEGATE, point(mark), ADD, EQUALS, { ...unary('Int', 'int', inverseUnary('frac')), color: 'red' }],
  [{ label: 'pi', key: { type: 'pi' }, color: 'blue', decimalOnly: true }, ...['A', 'B', 'C', 'D', 'E', 'F'].map(digit)],
];

/** Raccourcis clavier de la Calculatrice de Windows, hors chiffres. */
const KEYBOARD: Record<string, CalculatorKey> = {
  '+': ADD.key as CalculatorKey, '-': SUBTRACT.key as CalculatorKey, '*': MULTIPLY.key as CalculatorKey, '/': DIVIDE.key as CalculatorKey,
  '=': { type: 'equals' }, Enter: { type: 'equals' }, '%': { type: 'percent' }, '.': { type: 'point' }, ',': { type: 'point' },
  '(': { type: 'open' }, ')': { type: 'close' }, Backspace: { type: 'backspace' }, Delete: { type: 'clearEntry' },
  Escape: { type: 'clear' }, F9: { type: 'unary', name: 'negate' }, '@': { type: 'unary', name: 'sqrt' }, r: { type: 'unary', name: 'inverse' },
  '!': { type: 'unary', name: 'factorial' }, '^': { type: 'binary', operator: 'xor' }, '&': { type: 'binary', operator: 'and' },
  '|': { type: 'binary', operator: 'or' }, '<': { type: 'binary', operator: 'lsh' }, '~': { type: 'unary', name: 'not' },
};

interface Settings {
  isScientific: boolean;
  isGrouped: boolean;
}

export const CalculatorMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Calculator');
  const [settings, setSettings] = useState<Settings>(() => ({
    isScientific: false,
    isGrouped: false,
    ...(readStored(SETTINGS_KEY) as Partial<Settings> | null),
  }));
  const [state, update] = useReducer(
    (current: CalculatorState, change: (state: CalculatorState) => CalculatorState) => change(current),
    { ...INITIAL_CALCULATOR, isScientific: settings.isScientific }
  );
  const [isInverse, setIsInverse] = useState(false);
  const [isHyperbolic, setIsHyperbolic] = useState(false);
  const [isExponential, setIsExponential] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const marks = new Intl.NumberFormat(i18n.language).formatToParts(12345.6);
  const decimalMark = marks.find(({ type }) => type === 'decimal')?.value ?? '.';
  const groupMark = marks.find(({ type }) => type === 'group')?.value ?? ' ';

  const { isScientific, isGrouped } = settings;
  useLayoutEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { size: SIZES[isScientific ? 'scientific' : 'standard'] });
  }, [windowId, isScientific]);
  useEffect(() => rootRef.current?.focus({ preventScroll: true }), []);

  const change = (changes: Partial<Settings>) => {
    const next = { ...settings, ...changes };
    setSettings(next);
    writeStored(SETTINGS_KEY, next);
  };
  /** Changer de mode efface tout sauf la mémoire, et revient au décimal. */
  const setMode = (scientific: boolean) => {
    change({ isScientific: scientific });
    update(({ memory: kept }) => ({ ...INITIAL_CALCULATOR, memory: kept, isScientific: scientific }));
  };

  const send = (key: CalculatorKey) => update((current) => pressKey(current, key));
  const showRadix = (radix: Radix) => {
    update((current) => setRadix(current, radix));
    if (radix !== 10) tried('calculatrice-binaire');
  };
  useEffect(() => {
    if (state.error === 'overflow') tried('calculatrice-factorielle');
  }, [state.error]);
  const pressFace = (face: Face) => {
    if (face.key === 'fe') {
      setIsExponential(!isExponential);
      return;
    }
    if (isHyperbolic && face.hyperbolic) send({ type: 'unary', name: face.hyperbolic[isInverse ? 1 : 0] });
    else send(isInverse && face.inverse ? face.inverse : face.key);
    if (typeof face.key === 'object' && face.key.type === 'unary' && face.key.name === 'dms') tried('calculatrice-heures-minutes');
    if (face.inverse || face.hyperbolic) {
      setIsInverse(false);
      setIsHyperbolic(false);
    }
  };

  const text = displayText(state, { decimalMark, groupMark: isGrouped ? groupMark : undefined, exponential: isExponential });

  const setAngle = (angle: AngleUnit) => update((current) => ({ ...current, angle }));

  const copy = () => void navigator.clipboard?.writeText(text.replace(/[,.]$/, '')).catch(() => undefined);
  const pasteText = (pasted: string) => {
    const number = Number(pasted.trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'));
    if (pasted.trim() !== '' && Number.isFinite(number)) send({ type: 'value', value: number });
  };
  const paste = () => void navigator.clipboard?.readText().then(pasteText, () => undefined);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.altKey || event.metaKey) return;
    if (event.ctrlKey) {
      const action = event.key === 'c' ? copy : undefined;
      if (action) {
        event.preventDefault();
        action();
      }
      return;
    }
    const radix = RADIXES.find(({ key }) => key === event.key);
    const angle = state.radix === 10 && ANGLES.find(({ key }) => key === event.key);
    const word = state.radix !== 10 && WORDS.find(({ key }) => key === event.key);
    const letter = event.key.toUpperCase();
    if (radix && isScientific) showRadix(radix.value);
    else if (angle && isScientific) setAngle(angle.value);
    else if (word && isScientific) update((current) => setWordSize(current, word.value));
    else if (/^[0-9]$/.test(event.key) || (state.radix === 16 && /^[A-F]$/.test(letter))) send({ type: 'digit', digit: letter });
    else if (KEYBOARD[event.key]) send(KEYBOARD[event.key]);
    else return;
    event.preventDefault();
  };

  const renderKey = (face: Face) => {
    const isWrongDigit = typeof face.key === 'object' && face.key.type === 'digit' && parseInt(face.key.digit, 16) >= state.radix;
    return (
      <button
        key={face.label}
        type="button"
        className={`${styles.key} ${styles[face.color]}`}
        disabled={isWrongDigit || (face.decimalOnly && state.radix !== 10)}
        onClick={() => pressFace(face)}
      >
        <span className="pixel-center">{face.label}</span>
      </button>
    );
  };

  const clearKeys = (
    <div className={styles.clearRow}>
      <button type="button" className={`${styles.key} ${styles.red}`} onClick={() => send({ type: 'backspace' })}>
        <span className="pixel-center">{t('backspace')}</span>
      </button>
      <button type="button" className={`${styles.key} ${styles.red}`} onClick={() => send({ type: 'clearEntry' })}>
        <span className="pixel-center">CE</span>
      </button>
      <button type="button" className={`${styles.key} ${styles.red}`} onClick={() => send({ type: 'clear' })}>
        <span className="pixel-center">C</span>
      </button>
    </div>
  );

  const openParentheses = state.pending.filter((pending) => pending === null).length;

  return (
    <div
      ref={rootRef}
      className={styles.calculator}
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      onPaste={(event) => pasteText(event.clipboardData.getData('text'))}
    >
      <WindowToolbar variant="plain" lastToolbar>
        <WindowToolbarMenuButton label={t('menu.edit')}>
          <FloatingMenu>
            <MenuItem label={t('menu.copy')} info="Ctrl+C" onClick={copy} />
            <MenuItem label={t('menu.paste')} info="Ctrl+V" onClick={paste} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.view')}>
          <FloatingMenu>
            <MenuItem label={t('menu.standard')} mark={!isScientific && 'bullet'} onClick={() => setMode(false)} />
            <MenuItem label={t('menu.scientific')} mark={isScientific && 'bullet'} onClick={() => setMode(true)} />
            <MenuSeparator />
            {isScientific && (
              <>
                {RADIXES.map(({ value, key }) => (
                  <MenuItem key={key} label={t(`radix.${value}`)} info={key} mark={state.radix === value && 'bullet'} onClick={() => showRadix(value)} />
                ))}
                <MenuSeparator />
                {state.radix === 10
                  ? ANGLES.map(({ value, key }) => (
                      <MenuItem key={key} label={t(`angle.${value}`)} info={key} mark={state.angle === value && 'bullet'} onClick={() => setAngle(value)} />
                    ))
                  : WORDS.map(({ value, label, key }) => (
                      <MenuItem key={key} label={label ?? t(`word.${value}`)} info={key} mark={state.wordSize === value && 'bullet'} onClick={() => update((current) => setWordSize(current, value))} />
                    ))}
                <MenuSeparator />
              </>
            )}
            <MenuItem label={t('menu.grouping')} mark={isGrouped && 'check'} onClick={() => change({ isGrouped: !isGrouped })} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('common:helpMenu')}>
          <FloatingMenu>
            <MenuItem label={t('menu.topics')} onClick={() => openHelp('calculator')} />
            <MenuSeparator />
            <MenuItem label={t('menu.about')} onClick={() => setIsAboutOpen(true)} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
      </WindowToolbar>

      <div className={`${styles.body} ${isScientific ? '' : styles.standard}`}>
        <output className={styles.display} aria-label={t('display')}>
          {state.error ? t(`error.${state.error}`) : text}
        </output>

        {isScientific ? (
          <>
            <div className={styles.modes}>
              <fieldset>
                {RADIXES.map(({ value, label }) => (
                  <Radio key={label} name={`${windowId}-radix`} label={label} checked={state.radix === value} onChange={() => showRadix(value)} />
                ))}
              </fieldset>
              <fieldset>
                {state.radix === 10
                  ? ANGLES.map(({ value }) => (
                      <Radio key={value} name={`${windowId}-angle`} label={t(`angle.${value}`)} checked={state.angle === value} onChange={() => setAngle(value)} />
                    ))
                  : WORDS.map(({ value, label }) => (
                      <Radio key={value} name={`${windowId}-word`} label={label ?? t(`word.${value}`)} checked={state.wordSize === value} onChange={() => update((current) => setWordSize(current, value))} />
                    ))}
              </fieldset>
            </div>
            <div className={styles.top}>
              <fieldset>
                <Checkbox label="Inv" checked={isInverse} onChange={(event) => setIsInverse(event.target.checked)} />
                <Checkbox label="Hyp" checked={isHyperbolic} onChange={(event) => setIsHyperbolic(event.target.checked)} />
              </fieldset>
              <span className={styles.indicator}>{openParentheses > 0 ? `(=${openParentheses}` : ''}</span>
              <span className={styles.indicator}>{state.memory !== 0 ? 'M' : ''}</span>
              {clearKeys}
            </div>
            <div className={styles.columns}>
              <div className={styles.functions}>{FUNCTION_ROWS.flat().map(renderKey)}</div>
              <div className={styles.scientificKeys}>{scientificRows(decimalMark).flat().map(renderKey)}</div>
            </div>
          </>
        ) : (
          <>
            <div className={styles.top}>
              <span className={styles.indicator}>{state.memory !== 0 ? 'M' : ''}</span>
              {clearKeys}
            </div>
            <div className={styles.standardKeys}>{standardRows(decimalMark).flat().map(renderKey)}</div>
          </>
        )}
      </div>

      {isAboutOpen && (
        <AboutDialog windowId={windowId} title={t('menu.about')} program={t('common:apps.calculator')} icon={CalculatorIcon} onClose={() => setIsAboutOpen(false)} />
      )}
    </div>
  );
};
