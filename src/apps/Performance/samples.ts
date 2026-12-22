/** Échantillons du Moniteur système : le relevé, les statistiques et leur présentation. */

/** Largeur du graphique, en échantillons. */
export const SAMPLE_COUNT = 100;

export interface Samples {
  /** Heure de chaque relevé ; `null` tant que la case n'a pas servi. */
  times: (number | null)[];
  /** Valeurs par compteur, dans les mêmes cases. */
  values: Record<string, (number | null)[]>;
  /** Case du dernier relevé : la barre rouge du graphique. */
  position: number;
}

const emptyRow = () => Array<number | null>(SAMPLE_COUNT).fill(null);

export const NO_SAMPLES: Samples = { times: emptyRow(), values: {}, position: -1 };

/** Ajoute un relevé ; la courbe revient à gauche quand elle atteint le bord. */
export const addSample = (samples: Samples, time: number, values: Record<string, number | null>): Samples => {
  const position = (samples.position + 1) % SAMPLE_COUNT;
  const put = <Value>(row: (Value | null)[], value: Value | null) => row.map((old, index) => (index === position ? value : old));
  return {
    position,
    times: put(samples.times, time),
    // Un compteur ajouté en route n'a rien avant ; un compteur retiré s'oublie.
    values: Object.fromEntries(Object.entries(values).map(([key, value]) => [key, put(samples.values[key] ?? emptyRow(), value)])),
  };
};

/** Cases dans l'ordre du temps, la plus ancienne d'abord. */
export const inOrder = (samples: Samples): number[] =>
  Array.from({ length: SAMPLE_COUNT }, (_, index) => (samples.position + 1 + index + SAMPLE_COUNT) % SAMPLE_COUNT).filter((index) => samples.times[index] !== null);

export interface Statistics {
  last: number;
  average: number;
  minimum: number;
  maximum: number;
}

/** Statistiques sur ce que montre le graphique, ou `null` sans aucune valeur. */
export const statisticsOf = (samples: Samples, key: string): Statistics | null => {
  const row = samples.values[key] ?? [];
  const known = row.filter((value): value is number => value !== null);
  if (known.length === 0) return null;
  return {
    last: row[samples.position] ?? 0,
    average: known.reduce((sum, value) => sum + value, 0) / known.length,
    minimum: Math.min(...known),
    maximum: Math.max(...known),
  };
};

/** Durée couverte par le graphique : « 1:40 », « 2:46:40 ». */
export const formatDuration = (seconds: number): string => {
  const pad = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const rest = pad(Math.floor(seconds % 60));
  return hours > 0 ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`;
};

export const formatValue = (value: number, language: string): string =>
  value.toLocaleString(language, { minimumFractionDigits: 3, maximumFractionDigits: 3, useGrouping: false });

/** Échelles proposées : de 10⁻⁷ à 10⁶. */
export const SCALES = Array.from({ length: 14 }, (_, index) => index - 7);

export const formatScale = (exponent: number, language: string): string => {
  const digits = exponent < -3 ? 7 : 3;
  return (10 ** exponent).toLocaleString(language, { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false });
};

const DAY = 86_400;
/** Intervalle d'échantillonnage accepté : de 1 seconde à 45 jours. */
export const isValidInterval = (seconds: number): boolean => Number.isFinite(seconds) && seconds >= 1 && seconds <= 45 * DAY;

export type ScaleError = 'minimum' | 'maximum' | 'order';
/** Bornes de l'axe vertical : des entiers positifs, dans l'ordre. */
export const checkRange = (minimum: string, maximum: string): ScaleError | null => {
  if (!/^\d+$/.test(minimum)) return 'minimum';
  if (!/^\d+$/.test(maximum)) return 'maximum';
  return Number(maximum) > Number(minimum) ? null : 'order';
};

const pad = (value: number, length = 2) => String(value).padStart(length, '0');
/** « 12/22/2026 21:59:22.031 » : le format des journaux de Windows, dans toutes les langues. */
const stamp = (time: number): string => {
  const date = new Date(time);
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
};

/** Journal de compteurs lisible par un tableur : `,` pour .csv, tabulation pour .tsv. */
export const toLog = (samples: Samples, columns: { key: string; path: string }[], separator: ',' | '\t'): string => {
  const zone = new Date(samples.times.find((time) => time !== null) ?? 0).getTimezoneOffset();
  const quote = (text: string) => `"${text}"`;
  const rows = [
    [`(PDH-${separator === ',' ? 'CSV' : 'TSV'} 4.0) (${zone})`, ...columns.map(({ path }) => path)],
    ...inOrder(samples).map((index) => [stamp(samples.times[index] ?? 0), ...columns.map(({ key }) => String(samples.values[key]?.[index] ?? ' '))]),
  ];
  return rows.map((row) => row.map(quote).join(separator)).join('\r\n') + '\r\n';
};

/** Relit un journal enregistré ici ; `null` si ce n'en est pas un ou s'il a moins de deux relevés. */
export const readLog = (text: string): { paths: string[]; rows: { time: number; values: (number | null)[] }[] } | null => {
  const [header, ...lines] = text.split(/\r?\n/).filter(Boolean);
  if (!header?.startsWith('"(PDH-')) return null;
  const separator = header.startsWith('"(PDH-TSV') ? '\t' : ',';
  const cells = (line: string) => line.slice(1, -1).split(`"${separator}"`);
  const rows = lines.map((line) => {
    const [time, ...values] = cells(line);
    return { time: Date.parse(time.replace(/\.\d+$/, '')), values: values.map((value) => (value.trim() === '' ? null : Number(value))) };
  });
  if (rows.length < 2 || rows.some(({ time }) => Number.isNaN(time))) return null;
  return { paths: cells(header).slice(1), rows };
};
