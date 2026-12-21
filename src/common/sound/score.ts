/** Partitions des morceaux fournis, écrites en texte : `E5 D#5:2 -` (hauteur, durée, silence). */

export type Instrument = 'piano' | 'bell' | 'pad' | 'bass' | 'lead' | 'kick' | 'snare' | 'hat';

export interface ScoreNote {
  instrument: Instrument;
  /** Hz ; sans objet pour les percussions. */
  frequency: number;
  /** Secondes. */
  at: number;
  length: number;
  gain: number;
}

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Fréquence de `A4`, `C#5`, `Bb3`... */
export const frequencyOf = (name: string): number => {
  const [, letter, accidental, octave] = name.match(/^([A-G])([#b]?)(\d)$/) ?? [];
  if (!letter) throw new Error(`Note inconnue : ${name}`);
  const semitone = SEMITONES[letter] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
  return 440 * 2 ** ((semitone - 9) / 12 + Number(octave) - 4);
};

interface Part {
  instrument: Instrument;
  /** Durée d'une unité, en secondes. */
  unit: number;
  gain: number;
  start?: number;
  /** Prolonge chaque note, comme une pédale, sans décaler la suivante. */
  sustain?: number;
}

/** Lit une ligne de notes ; `A3+C#4+E4:2` joue un accord, `-` se tait, `|` ne sert qu'à lire. */
export const parsePart = (text: string, { instrument, unit, gain, start = 0, sustain = 0 }: Part): ScoreNote[] => {
  let at = start;
  return text
    .split(/\s+/)
    .filter((token) => token !== '' && token !== '|')
    .flatMap((token) => {
      const [names, units = '1'] = token.split(':');
      const length = Number(units) * unit;
      const from = at;
      at += length;
      if (names === '-') return [];
      return names.split('+').map((name) => ({
        instrument,
        frequency: name === 'x' ? 0 : frequencyOf(name),
        at: from,
        length: length + sustain,
        gain,
      }));
    });
};

const repeat = (text: string, count: number): string => Array(count).fill(text).join(' ');

/** « Lettre à Élise » (Beethoven, 1810), premières sections, comptées en doubles croches. */
const furElise = (): ScoreNote[] => {
  const theme = 'E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4:2 - C4 E4 A4 | B4:2 - E4 G#4 B4 | C5:2 - E4 E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4:2 - C4 E4 A4 | B4:2 - E4 C5 B4';
  const themeLeft = '-:2 | -:6 | A2 E3 A3 -:3 | E2 E3 G#3 -:3 | A2 E3 A3 -:3 | -:6 | A2 E3 A3 -:3 | E2 E3 G#3 -:3';
  const middle = 'A4:2 - B4 C5 D5 | E5:3 G4 F5 E5 | D5:3 F4 E5 D5 | C5:3 E4 D5 C5 | B4:2 E4 E5 E4 E5 | E5 E6 D#5 E5 D#5 E5 | D#5 E5 D#5 E5';
  const middleLeft = 'A2 E3 A3 -:3 | C3 G3 C4 -:3 | G2 G3 B3 -:3 | A2 E3 A3 -:3 | E2 E3 -:4 | -:6 | -:4';
  const right = [theme, 'A4:4', theme, middle, theme, 'A4:12'].join(' ');
  const left = [themeLeft, 'A2 E3 A3 -', themeLeft, middleLeft, themeLeft, 'A2 E3 A3 A2:9'].join(' ');
  return [
    ...parsePart(right, { instrument: 'piano', unit: 0.2, gain: 0.5, sustain: 0.25 }),
    ...parsePart(left, { instrument: 'piano', unit: 0.2, gain: 0.34, sustain: 0.5 }),
  ];
};

/** « Gymnopédie n° 1 » (Satie, 1888), première phrase, comptée en noires. */
const gymnopedie = (): ScoreNote[] => {
  const rocking = 'G2 B3+D4+F#4:2 | D2 A3+C#4+F#4:2';
  const chords = `${repeat(rocking, 8)} | F#2 A3+C#4+F#4:2 | B2 A3+B3+D4:2 | E2 G3+B3+E4:2 | E2 A3+B3+D4:2 | A2 A3+C#4+E4:2 | D2 A3+D4+F#4:2 | A2 G3+C4+E4:2 | D2:3`;
  const phrase = '- F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4:3';
  const melody = `-:12 | ${phrase} | F#4:12 | ${phrase} | C#5:3 | F#5:3 | E5:6 | A4 B4 C#5 | E5 D5 B4 | D5:3`;
  return [
    ...parsePart(chords, { instrument: 'piano', unit: 0.78, gain: 0.24, sustain: 1.2 }),
    ...parsePart(melody, { instrument: 'piano', unit: 0.78, gain: 0.5, sustain: 0.9 }),
  ];
};

/** « Autoroute 2001 », morceau original : une boucle de synthétiseurs à 132 à la minute. */
const highway = (): ScoreNote[] => {
  const beat = 60 / 132;
  const bar = beat * 4;
  const chords = [['A', 'C', 'E'], ['F', 'A', 'C'], ['C', 'E', 'G'], ['G', 'B', 'D']];
  const bars = 24;
  const notes: ScoreNote[] = [];
  const motif = [0, 1, 2, 0, 1, 2, 1, 2];
  for (let index = 0; index < bars; index++) {
    const start = index * bar;
    const chord = chords[index % 4];
    const isFull = index >= 8 && index < 22;
    for (let step = 0; step < 16; step++) {
      const name = chord[motif[step % 8]] + (step % 8 > 4 ? 5 : 4);
      notes.push({ instrument: 'lead', frequency: frequencyOf(name), at: start + (step * beat) / 4, length: 0.16, gain: 0.16 + Math.min(index, 8) * 0.012 });
    }
    notes.push(...parsePart(`${chord.map((name) => `${name}4`).join('+')}:1`, { instrument: 'pad', unit: bar, gain: 0.1, start }));
    if (index >= 4 && index < 23) {
      for (let step = 0; step < 4; step++) {
        notes.push({ instrument: 'bass', frequency: frequencyOf(`${chord[0]}2`), at: start + (step + 0.5) * beat, length: 0.2, gain: 0.5 });
        notes.push({ instrument: 'kick', frequency: 0, at: start + step * beat, length: 0.25, gain: 0.8 });
      }
    }
    if (isFull) {
      for (let step = 0; step < 4; step++) {
        notes.push({ instrument: 'hat', frequency: 0, at: start + (step + 0.5) * beat, length: 0.06, gain: 0.25 });
        if (step % 2 === 1) notes.push({ instrument: 'snare', frequency: 0, at: start + step * beat, length: 0.18, gain: 0.35 });
      }
    }
  }
  const melody = 'A5:3 C6 B5:2 A5:2 | C6:3 A5 F5:4 | G5:3 E5 G5:2 C6:2 | B5:6 G5:2';
  notes.push(...parsePart(repeat(melody, 3), { instrument: 'bell', unit: beat / 2, gain: 0.3, start: bar * 8, sustain: 0.3 }));
  return notes;
};

/** « Colline verte », morceau original : nappes et cloches, sans hâte. */
const hill = (): ScoreNote[] => {
  const pads = 'C3+G3+B3+E4 | A2+E3+G3+C4 | F2+C3+E3+A3 | G2+D3+A3+B3';
  const bells = '- G5 E5 - B4:2 D5 - | C5:2 - E5 G5:3 - | A5 - G5 E5 C5:2 - - | D5:2 B4 - G4:3 -';
  return [
    ...parsePart(`${repeat(pads, 2)} C3+G3+B3+E4`, { instrument: 'pad', unit: 5, gain: 0.2, sustain: 1.5 }),
    ...parsePart(repeat(bells, 2), { instrument: 'bell', unit: 0.625, gain: 0.32, sustain: 1.4, start: 0.6 }),
    ...parsePart(repeat('C2 A1 F1 G1', 2), { instrument: 'bass', unit: 5, gain: 0.3 }),
  ];
};

/** Thème de l'« Ode à la joie » (Beethoven, 1824), harmonisé simplement. */
const ode = (): ScoreNote[] => {
  const line = 'F#4 F#4 G4 A4 | A4 G4 F#4 E4 | D4 D4 E4 F#4 |';
  const first = `${line} F#4:1.5 E4:0.5 E4:2 | ${line} E4:1.5 D4:0.5 D4:2`;
  const middle = 'E4 E4 F#4 D4 | E4 F#4:0.5 G4:0.5 F#4 D4 | E4 F#4:0.5 G4:0.5 F#4 E4 | D4 E4 A3:2 |';
  const last = `${line} E4:1.5 D4:0.5 D4:2`;
  const bassLine = 'D3 A3 D3 A3 | A2 E3 A2 E3 | D3 A3 D3 A3 |';
  const bassFirst = `${bassLine} D3 A2 A2:2 | ${bassLine} A2 A2 D3:2`;
  const bassMiddle = 'A2 A3 D3 A3 | A2 A3 D3 A3 | A2 A3 D3 A3 | G2 E3 A2:2 |';
  const melody = `${first} | ${middle} ${last} | ${middle} ${last}`;
  const left = `${bassFirst} | ${bassMiddle} ${bassLine} A2 A2 D3:2 | ${bassMiddle} ${bassLine} A2 A2 D3:2`;
  return [
    ...parsePart(melody, { instrument: 'piano', unit: 0.46, gain: 0.5, sustain: 0.3 }),
    ...parsePart(left, { instrument: 'piano', unit: 0.46, gain: 0.32, sustain: 0.4 }),
  ];
};

export interface Composition {
  title: string;
  artist: string;
  album: string;
  notes: () => ScoreNote[];
}

/** Morceaux de « Échantillons de musique », nommés par le contenu `builtin:<clé>` de leur fichier. */
export const COMPOSITIONS: Record<string, Composition> = {
  elise: { title: 'Lettre à Élise', artist: 'Ludwig van Beethoven', album: 'Bagatelles', notes: furElise },
  gymnopedie: { title: 'Gymnopédie n° 1', artist: 'Erik Satie', album: 'Trois Gymnopédies', notes: gymnopedie },
  ode: { title: 'Ode à la joie', artist: 'Ludwig van Beethoven', album: 'Symphonie n° 9', notes: ode },
  highway: { title: 'Autoroute 2001', artist: 'Mid-2000 PC', album: 'Échantillons de musique', notes: highway },
  hill: { title: 'Colline verte', artist: 'Mid-2000 PC', album: 'Échantillons de musique', notes: hill },
};
