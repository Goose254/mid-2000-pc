/** Tonalités du téléphone : celles des touches (DTMF, norme Q.23) et celles du réseau français. */

export const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'] as const;
export type Key = (typeof KEYS)[number];

const ROWS = [697, 770, 852, 941];
const COLUMNS = [1209, 1336, 1477];

export interface Tone {
  frequencies: number[];
  /** Durées du son et du silence, en secondes ; sans elles, le son est continu. */
  cadence?: [on: number, off: number];
}

export const isKey = (text: string): text is Key => (KEYS as readonly string[]).includes(text);

/** Une touche mêle la fréquence de sa rangée et celle de sa colonne. */
export const keyTone = (key: Key): Tone => {
  const index = KEYS.indexOf(key);
  return { frequencies: [ROWS[Math.floor(index / 3)], COLUMNS[index % 3]] };
};

export const NETWORK_TONES = {
  dial: { frequencies: [440] },
  ringing: { frequencies: [440], cadence: [1.5, 3.5] },
  busy: { frequencies: [440], cadence: [0.5, 0.5] },
  congestion: { frequencies: [440], cadence: [0.25, 0.25] },
} satisfies Record<string, Tone>;

/** Le modem compose 5 touches par seconde environ. */
export const DIGIT_MS = 100;
export const PAUSE_MS = 80;
