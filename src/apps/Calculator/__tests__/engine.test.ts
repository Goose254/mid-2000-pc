import { describe, expect, it } from 'vitest';
import { CalculatorKey, CalculatorState, displayText, INITIAL_CALCULATOR, pressKey, setRadix, setWordSize } from '../engine';

const OPERATORS = ['+', '-', '*', '/'] as const;

/** Tape une suite de touches séparées par des espaces : « 12 + 3 = », « 9 sqrt ». */
const type = (keys: string, start: CalculatorState = INITIAL_CALCULATOR): CalculatorState =>
  keys.split(' ').reduce((state, token): CalculatorState => {
    const special: Record<string, CalculatorKey> = {
      '=': { type: 'equals' }, '%': { type: 'percent' }, '(': { type: 'open' }, ')': { type: 'close' },
      C: { type: 'clear' }, CE: { type: 'clearEntry' }, '<': { type: 'backspace' }, exp: { type: 'exponent' },
      MS: { type: 'memory', action: 'store' }, 'M+': { type: 'memory', action: 'add' }, MR: { type: 'memory', action: 'recall' },
    };
    if (special[token]) return pressKey(state, special[token]);
    const operator = [...OPERATORS, 'mod', 'and', 'or', 'xor', 'lsh', 'pow', 'root'].find((name) => name === token);
    if (operator) return pressKey(state, { type: 'binary', operator } as CalculatorKey);
    if (/^[0-9A-F.]+$/.test(token)) {
      return [...token].reduce(
        (current, digit) => pressKey(current, digit === '.' ? { type: 'point' } : { type: 'digit', digit }),
        state
      );
    }
    return pressKey(state, { type: 'unary', name: token } as CalculatorKey);
  }, start);

const show = (state: CalculatorState) => displayText(state, { decimalMark: ',' });
const scientific = { ...INITIAL_CALCULATOR, isScientific: true };

describe('calculatrice standard', () => {
  it('enchaîne les opérations dans l’ordre de frappe', () => {
    expect(type('2 + 3 * 4 =').value).toBe(20);
    expect(type('0.1 + 0.2 =').value).toBe(0.3);
    expect(type('5 + * 2 =').value).toBe(10);
  });

  it('refait la dernière opération à chaque « = »', () => {
    expect(type('2 + 3 = = =').value).toBe(11);
    expect(type('5 * =').value).toBe(25);
  });

  it('calcule les pourcentages du premier nombre', () => {
    expect(type('200 + 10 % =').value).toBe(220);
    expect(type('50 %').value).toBe(0);
  });

  it('affiche la saisie telle quelle, avec la virgule de XP', () => {
    expect(show(type('0'))).toBe('0,');
    expect(show(type('1.50'))).toBe('1,50');
    expect(show(type('12 negate'))).toBe('-12,');
    expect(show(type('123 <'))).toBe('12,');
    expect(show(type('5 <'))).toBe('0,');
    expect(displayText(type('1234567.5'), { decimalMark: ',', groupMark: ' ' })).toBe('1 234 567,5');
  });

  it('s’arrête sur une erreur jusqu’à C ou CE', () => {
    const failed = type('5 / 0 =');
    expect(failed.error).toBe('divideByZero');
    expect(type('7', failed).error).toBe('divideByZero');
    expect(type('C 7', failed)).toMatchObject({ error: null, value: 7 });
    expect(type('1 negate sqrt').error).toBe('invalidInput');
  });

  it('garde une mémoire', () => {
    expect(type('5 MS C 3 M+ C MR').value).toBe(8);
  });
});

describe('calculatrice scientifique', () => {
  it('respecte les priorités et les parenthèses', () => {
    expect(type('2 + 3 * 4 =', scientific).value).toBe(14);
    expect(type('( 2 + 3 ) * 4 =', scientific).value).toBe(20);
    expect(type('2 * ( 3 + 4', scientific).value).toBe(4);
    expect(type('2 * ( 3 + 4 =', scientific).value).toBe(14);
    expect(type('2 pow 10 =', scientific).value).toBe(1024);
    expect(type('10 - 2 - 3 =', scientific).value).toBe(5);
  });

  it('connaît les fonctions usuelles', () => {
    expect(type('30 sin', scientific).value).toBe(0.5);
    expect(type('180 sin', scientific).value).toBe(0);
    expect(type('90 tan', scientific).error).toBe('invalidInput');
    expect(type('5 factorial', scientific).value).toBe(120);
    expect(type('1.5 dms', scientific).value).toBe(1.3);
    expect(type('1.3 fromDms', scientific).value).toBe(1.5);
    expect(type('2 exp 3', scientific).value).toBe(2000);
    expect(show(type('2 exp 3 negate', scientific))).toBe('2,e-3');
  });

  it('compte en hexadécimal, octal et binaire', () => {
    const hex = setRadix(scientific, 16);
    expect(type('FF + 1 =', hex).value).toBe(256);
    expect(show(type('FF', hex))).toBe('FF');
    expect(show(setRadix(type('10', scientific), 2))).toBe('1010');
    expect(show(setWordSize(type('1 negate', hex), 8))).toBe('FF');
    expect(type('F0 or F =', hex).value).toBe(255);
    expect(type('9', setRadix(scientific, 8)).value).toBe(0);
  });
});
