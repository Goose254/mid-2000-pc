/** Grands nombres, lisibles dans les deux langues. */
const FRENCH = ['million', 'milliard', 'billion', 'billiard', 'trillion', 'trilliard', 'quadrillion', 'quadrilliard', 'quintillion', 'quintilliard', 'sextillion', 'sextilliard', 'septillion', 'septilliard', 'octillion', 'octilliard', 'nonillion', 'nonilliard', 'décillion', 'décilliard'];
const ENGLISH = ['million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion', 'undecillion', 'duodecillion', 'tredecillion', 'quattuordecillion', 'quindecillion', 'sexdecillion', 'septendecillion', 'octodecillion', 'novemdecillion', 'vigintillion'];

const plain = (value: number, language: string, digits: number): string =>
  new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(value).replace(/\u202f/g, '\u00a0');

/** Nombre et son échelle : « 482 913 », « 1,234 million », « 5,2 milliards ». */
export const formatNumber = (value: number, language: string, digits = 0): string => {
  const isFrench = !language.startsWith('en');
  if (!Number.isFinite(value)) return '∞';
  if (value < 1e6) return plain(value < 100 ? value : Math.floor(value), language, value < 100 ? digits : 0);
  const rank = Math.floor(Math.log10(value) / 3 + 1e-9) - 2;
  const names = isFrench ? FRENCH : ENGLISH;
  if (rank >= names.length) {
    const power = Math.floor(Math.log10(value));
    return `${plain(value / 10 ** power, language, 2)} × 10^${power}`;
  }
  const scaled = Math.floor((value / 1000 ** (rank + 2)) * 1000) / 1000;
  return `${plain(scaled, language, scaled < 10 ? 3 : scaled < 100 ? 2 : 1)}\u00a0${names[rank]}${isFrench && scaled >= 2 ? 's' : ''}`;
};

/** « 12 visites », mais « 2,5 millions de visites » : ce qui lie un nombre au nom qui le suit. */
export const linkAfter = (number: string, language: string): string => (!language.startsWith('en') && /\p{L}$/u.test(number) ? ' de' : '');

/** Durée restante : « 1:07 », « 12 s ». */
export const formatDelay = (milliseconds: number): string => {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};
