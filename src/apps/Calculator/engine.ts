/**
 * Moteur de la Calculatrice : un état et des touches, sans interface. En mode
 * standard, les opérations s'enchaînent dans l'ordre de frappe ; en mode
 * scientifique, elles suivent leurs priorités et les parenthèses.
 */
export type Radix = 16 | 10 | 8 | 2;
export type AngleUnit = 'degrees' | 'radians' | 'grads';
/** Taille des mots en bits : Qword, Dword, Word, Byte. */
export type WordSize = 64 | 32 | 16 | 8;

export type BinaryOperator = '+' | '-' | '*' | '/' | 'mod' | 'and' | 'or' | 'xor' | 'lsh' | 'rsh' | 'pow' | 'root';
export type UnaryFunction =
  | 'negate' | 'sqrt' | 'inverse' | 'square' | 'cube' | 'cubeRoot' | 'factorial' | 'not' | 'int' | 'frac'
  | 'ln' | 'exp' | 'log' | 'tenPow' | 'dms' | 'fromDms'
  | 'sin' | 'cos' | 'tan' | 'asin' | 'acos' | 'atan'
  | 'sinh' | 'cosh' | 'tanh' | 'asinh' | 'acosh' | 'atanh';

export type CalculatorError = 'divideByZero' | 'invalidInput' | 'overflow';

/** Opération en attente de son second nombre ; `null` : parenthèse ouverte. */
type Pending = { left: number; operator: BinaryOperator } | null;

export interface CalculatorState {
  /** Saisie en cours ("12.", "FF", "1.5e-3") ; `null` quand on montre un résultat. */
  entry: string | null;
  value: number;
  pending: Pending[];
  /** Opération refaite par des « = » successifs. */
  repeat: { operator: BinaryOperator; right: number } | null;
  /** La dernière touche est un opérateur : le suivant le remplace. */
  isOperatorLast: boolean;
  memory: number;
  error: CalculatorError | null;
  radix: Radix;
  angle: AngleUnit;
  wordSize: WordSize;
  isScientific: boolean;
}

export type CalculatorKey =
  | { type: 'digit'; digit: string }
  | { type: 'point' | 'exponent' | 'equals' | 'percent' | 'open' | 'close' | 'pi' }
  | { type: 'backspace' | 'clearEntry' | 'clear' }
  | { type: 'binary'; operator: BinaryOperator }
  | { type: 'unary'; name: UnaryFunction }
  | { type: 'memory'; action: 'clear' | 'recall' | 'store' | 'add' }
  | { type: 'value'; value: number };

export const INITIAL_CALCULATOR: CalculatorState = {
  entry: null,
  value: 0,
  pending: [],
  repeat: null,
  isOperatorLast: false,
  memory: 0,
  error: null,
  radix: 10,
  angle: 'degrees',
  wordSize: 64,
  isScientific: false,
};

const MAX_DIGITS = 32;

const PRIORITY: Record<BinaryOperator, number> = {
  or: 1, xor: 2, and: 3, '+': 4, '-': 4, '*': 5, '/': 5, mod: 5, lsh: 5, rsh: 5, pow: 6, root: 6,
};

class CalculatorFailure extends Error {
  constructor(readonly reason: CalculatorError) {
    super(reason);
  }
}

/** 0,1 + 0,2 doit donner 0,3 : on s'en tient aux 15 chiffres sûrs d'un nombre. */
const tidy = (value: number): number => {
  if (Number.isNaN(value)) throw new CalculatorFailure('invalidInput');
  if (!Number.isFinite(value)) throw new CalculatorFailure('overflow');
  return Number(value.toPrecision(15));
};

const toWord = (value: number, size: WordSize): bigint => BigInt.asIntN(size, BigInt(Math.trunc(value)));

const applyBinary = (left: number, operator: BinaryOperator, right: number, size: WordSize): number => {
  const bits = (combine: (a: bigint, b: bigint) => bigint) =>
    Number(BigInt.asIntN(size, combine(toWord(left, size), toWord(right, size))));
  switch (operator) {
    case '+': return left + right;
    case '-': return left - right;
    case '*': return left * right;
    case '/':
      if (right === 0) throw new CalculatorFailure('divideByZero');
      return left / right;
    case 'mod':
      if (right === 0) throw new CalculatorFailure('invalidInput');
      return left % right;
    case 'and': return bits((a, b) => a & b);
    case 'or': return bits((a, b) => a | b);
    case 'xor': return bits((a, b) => a ^ b);
    case 'lsh': return bits((a, b) => (b >= 0n && b < 64n ? a << b : 0n));
    case 'rsh': return bits((a, b) => (b >= 0n && b < 64n ? a >> b : 0n));
    case 'pow': return left ** right;
    // Une racine impaire d'un nombre négatif existe : ∛-8 = -2.
    case 'root':
      return left < 0 && Math.abs(right % 2) === 1 ? -((-left) ** (1 / right)) : left ** (1 / right);
  }
};

const compute = (left: number, operator: BinaryOperator, right: number, state: CalculatorState): number => {
  const result = tidy(applyBinary(left, operator, right, state.wordSize));
  // Hors du décimal, il n'y a que des entiers.
  return state.radix === 10 ? result : Number(toWord(result, state.wordSize));
};

const TURN: Record<AngleUnit, number> = { degrees: 360, radians: 2 * Math.PI, grads: 400 };

const factorial = (value: number): number => {
  if (value < 0 || !Number.isInteger(value)) throw new CalculatorFailure('invalidInput');
  let result = 1;
  for (let factor = 2; factor <= value && Number.isFinite(result); factor += 1) result *= factor;
  return result;
};

const applyUnary = (name: UnaryFunction, x: number, state: CalculatorState): number => {
  const toRadians = (angle: number) => (angle / TURN[state.angle]) * 2 * Math.PI;
  const fromRadians = (angle: number) => (angle / (2 * Math.PI)) * TURN[state.angle];
  /** sin(180°) vaut 0, pas 1,2e-16. */
  const trig = (value: number) => (Math.abs(value) < 1e-15 ? 0 : value);
  switch (name) {
    case 'negate': return -x;
    case 'sqrt': return Math.sqrt(x);
    case 'inverse':
      if (x === 0) throw new CalculatorFailure('divideByZero');
      return 1 / x;
    case 'square': return x * x;
    case 'cube': return x * x * x;
    case 'cubeRoot': return Math.cbrt(x);
    case 'factorial': return factorial(x);
    case 'not': return Number(BigInt.asIntN(state.wordSize, ~toWord(x, state.wordSize)));
    case 'int': return Math.trunc(x);
    case 'frac': return x - Math.trunc(x);
    case 'ln':
    case 'log':
      if (x <= 0) throw new CalculatorFailure('invalidInput');
      return name === 'ln' ? Math.log(x) : Math.log10(x);
    case 'exp': return Math.exp(x);
    case 'tenPow': return 10 ** x;
    case 'dms': {
      // 1,5° s'écrit 1,30 : degrés, minutes, secondes.
      const seconds = Math.round(Math.abs(x) * 3600 * 1e6) / 1e6;
      const degrees = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      return Math.sign(x) * (degrees + minutes / 100 + (seconds % 60) / 10000);
    }
    case 'fromDms': {
      const absolute = Math.abs(x);
      const degrees = Math.floor(absolute);
      const rest = Math.round((absolute - degrees) * 1e10) / 1e8;
      const minutes = Math.floor(rest);
      return Math.sign(x) * (degrees + minutes / 60 + ((rest - minutes) * 100) / 3600);
    }
    case 'sin': return trig(Math.sin(toRadians(x)));
    case 'cos': return trig(Math.cos(toRadians(x)));
    case 'tan':
      if (trig(Math.cos(toRadians(x))) === 0) throw new CalculatorFailure('invalidInput');
      return trig(Math.tan(toRadians(x)));
    case 'asin': return fromRadians(Math.asin(x));
    case 'acos': return fromRadians(Math.acos(x));
    case 'atan': return fromRadians(Math.atan(x));
    case 'sinh': return Math.sinh(x);
    case 'cosh': return Math.cosh(x);
    case 'tanh': return Math.tanh(x);
    case 'asinh': return Math.asinh(x);
    case 'acosh': return Math.acosh(x);
    case 'atanh': return Math.atanh(x);
  }
};

const parseEntry = (entry: string, radix: Radix): number =>
  radix === 10 ? Number(entry.replace(/e[+-]?$/, '')) : parseInt(entry, radix);

const withEntry = (state: CalculatorState, entry: string): CalculatorState => ({
  ...state,
  entry,
  value: parseEntry(entry, state.radix),
  isOperatorLast: false,
});

const withResult = (state: CalculatorState, value: number): CalculatorState => ({
  ...state,
  entry: null,
  value,
  isOperatorLast: false,
});

/** Effectue les opérations en attente, jusqu'à la parenthèse ou une priorité moindre que `priority`. */
const reduce = (state: CalculatorState, value: number, priority: number): { pending: Pending[]; value: number } => {
  const pending = [...state.pending];
  let result = value;
  for (;;) {
    const top = pending[pending.length - 1];
    if (!top || (state.isScientific && PRIORITY[top.operator] < priority)) return { pending, value: result };
    pending.pop();
    result = compute(top.left, top.operator, result, state);
  }
};

const pressBinary = (state: CalculatorState, operator: BinaryOperator): CalculatorState => {
  // « 5 + × 2 » : le dernier opérateur l'emporte.
  const base = state.isOperatorLast ? { ...state, pending: state.pending.slice(0, -1) } : state;
  const { pending, value } = reduce(base, base.isOperatorLast ? lastLeft(state) : state.value, PRIORITY[operator]);
  return {
    ...withResult(state, value),
    pending: [...pending, { left: value, operator }],
    isOperatorLast: true,
    repeat: null,
  };
};

const lastLeft = (state: CalculatorState): number => state.pending[state.pending.length - 1]?.left ?? state.value;

const pressEquals = (state: CalculatorState): CalculatorState => {
  if (state.pending.length === 0) {
    if (!state.repeat) return withResult(state, state.value);
    const { operator, right } = state.repeat;
    return withResult(state, compute(state.value, operator, right, state));
  }
  const top = state.pending[state.pending.length - 1];
  const repeat = top ? { operator: top.operator, right: state.value } : null;
  let current = state;
  // Les parenthèses restées ouvertes se ferment.
  while (current.pending.length > 0) {
    const { pending, value } = reduce(current, current.value, 0);
    current = { ...current, pending: pending.slice(0, -1), value };
  }
  return { ...withResult(current, current.value), repeat };
};

const pressDigit = (state: CalculatorState, digit: string): CalculatorState => {
  if (parseInt(digit, 16) >= state.radix) return state;
  const entry = state.entry ?? '';
  if (entry.replace(/[^0-9A-F]/g, '').length >= MAX_DIGITS) return state;
  // Un exposant a au plus trois chiffres.
  if (/e[+-]\d{3}$/.test(entry)) return state;
  const next = entry === '0' || entry === '' ? digit : entry + digit;
  if (state.radix !== 10 && BigInt(`0${{ 16: 'x', 8: 'o', 2: 'b' }[state.radix]}${next}`) >= 1n << BigInt(state.wordSize)) {
    return state;
  }
  return withEntry(state, next);
};

const press = (state: CalculatorState, key: CalculatorKey): CalculatorState => {
  switch (key.type) {
    case 'digit':
      return pressDigit(state, key.digit);
    case 'point':
      if (state.radix !== 10 || /[.e]/.test(state.entry ?? '')) return state;
      return withEntry(state, `${state.entry ?? '0'}.`);
    case 'exponent':
      if (state.radix !== 10 || state.entry === null || state.entry.includes('e')) return state;
      return withEntry(state, `${state.entry}e+`);
    case 'backspace': {
      if (state.entry === null) return state;
      const rest = state.entry.replace(/(e[+-]|.)$/, '');
      return withEntry(state, rest === '' || rest === '-' ? '0' : rest);
    }
    case 'clearEntry':
      return withEntry(state, '0');
    case 'clear':
      return { ...withEntry(state, '0'), pending: [], repeat: null };
    case 'binary':
      return pressBinary(state, key.operator);
    case 'equals':
      return pressEquals(state);
    case 'percent': {
      // « 200 + 10 % » : 10 % de 200.
      const top = state.pending[state.pending.length - 1];
      return withResult(state, top ? tidy((top.left * state.value) / 100) : 0);
    }
    case 'open':
      return { ...withResult(state, 0), pending: [...state.pending, null] };
    case 'close': {
      if (!state.pending.includes(null)) return state;
      const { pending, value } = reduce(state, state.value, 0);
      return { ...withResult(state, value), pending: pending.slice(0, -1) };
    }
    case 'pi':
      return withResult(state, Math.PI);
    case 'value':
      return withResult(state, key.value);
    case 'unary':
      if (key.name === 'negate' && state.entry !== null && state.radix === 10) {
        if (state.value === 0 && !state.entry.includes('e')) return state;
        // Pendant la saisie d'un exposant, « ± » change le signe de celui-ci.
        const { entry } = state;
        if (/e[+-]/.test(entry)) {
          return withEntry(state, entry.replace(/e([+-])/, (_, sign) => (sign === '+' ? 'e-' : 'e+')));
        }
        return withEntry(state, entry.startsWith('-') ? entry.slice(1) : `-${entry}`);
      }
      return withResult(state, tidy(applyUnary(key.name, state.value, state)));
    case 'memory':
      switch (key.action) {
        case 'clear': return { ...withResult(state, state.value), memory: 0 };
        case 'recall': return withResult(state, state.memory);
        case 'store': return { ...withResult(state, state.value), memory: state.value };
        case 'add': return { ...withResult(state, state.value), memory: tidy(state.memory + state.value) };
      }
  }
};

/** Effet d'une touche. Après une erreur, seuls C et CE répondent. */
export const pressKey = (state: CalculatorState, key: CalculatorKey): CalculatorState => {
  if (state.error) {
    return key.type === 'clear' || key.type === 'clearEntry'
      ? { ...press({ ...state, error: null }, { type: 'clear' }) }
      : state;
  }
  try {
    return press(state, key);
  } catch (error) {
    if (!(error instanceof CalculatorFailure)) throw error;
    return { ...withResult(state, 0), pending: [], repeat: null, error: error.reason };
  }
};

/** Change de base : la valeur affichée devient entière hors du décimal. */
export const setRadix = (state: CalculatorState, radix: Radix): CalculatorState => ({
  ...withResult(state, radix === 10 ? state.value : Number(toWord(state.value, state.wordSize))),
  radix,
});

export const setWordSize = (state: CalculatorState, wordSize: WordSize): CalculatorState => ({
  ...withResult(state, Number(toWord(state.value, wordSize))),
  wordSize,
});

interface DisplayOptions {
  /** Séparateur décimal de la langue. */
  decimalMark: string;
  /** Séparateur des milliers, si l'on groupe les chiffres. */
  groupMark?: string;
  /** Notation exponentielle (touche F-E). */
  exponential?: boolean;
}

const group = (digits: string, size: number, mark: string): string =>
  digits.replace(new RegExp(`(?<=.)(?=(?:.{${size}})+$)`, 'g'), mark);

/** Texte de l'afficheur : « 1 234,5 », « 0, » (la virgule finale est celle de Windows XP). */
export const displayText = (state: CalculatorState, { decimalMark, groupMark, exponential }: DisplayOptions): string => {
  if (state.radix !== 10) {
    const digits = BigInt.asUintN(state.wordSize, BigInt(Math.trunc(state.value)))
      .toString(state.radix)
      .toUpperCase();
    return groupMark ? group(digits, state.radix === 8 ? 3 : 4, ' ') : digits;
  }
  let text = state.entry;
  if (text === null) {
    text = exponential && state.value !== 0 ? state.value.toExponential() : String(state.value);
  }
  const [, sign, integer, fraction, exponent = ''] = text.match(/^(-?)(\d+)\.?(\d*)(e.*)?$/) ?? ['', '', text, ''];
  const whole = groupMark ? group(integer, 3, groupMark) : integer;
  return `${sign}${whole}${decimalMark}${fraction}${exponent}`;
};
