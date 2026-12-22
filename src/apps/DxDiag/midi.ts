import type { Instrument, ScoreNote } from '@/common/sound/score';

/** Percussions du canal 10 : grosse caisse, caisse claire, et le reste en cymbale. */
const drumOf = (key: number): Instrument => (key <= 36 ? 'kick' : key >= 37 && key <= 40 ? 'snare' : 'hat');

/** Famille d'un instrument General MIDI, parmi les voix du synthétiseur. */
const voiceOf = (program: number): Instrument => {
  if (program < 8) return 'piano';
  if (program < 16 || program >= 104) return 'bell';
  if (program >= 32 && program < 40) return 'bass';
  if ((program >= 40 && program < 56) || (program >= 88 && program < 104)) return 'pad';
  return 'lead';
};

/** Lit un fichier MIDI et le traduit pour le synthétiseur du site ; s'arrête à `limit` secondes. */
export const parseMidi = (data: Uint8Array, limit = Infinity): ScoreNote[] => {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (view.getUint32(0) !== 0x4d546864) throw new Error('Fichier MIDI attendu');
  const ticksPerBeat = view.getUint16(12);
  const tempos: { tick: number; tempo: number }[] = [];
  const raw: { tick: number; end: number; channel: number; key: number; velocity: number; program: number }[] = [];

  let start = 8 + view.getUint32(4);
  while (start + 8 <= data.length) {
    let at = start + 8;
    const end = at + view.getUint32(start + 4);
    start = end;
    let tick = 0;
    let status = 0;
    const programs = new Map<number, number>();
    const open = new Map<number, (typeof raw)[number]>();
    const readLength = () => {
      let value = 0;
      for (;;) {
        const byte = data[at++];
        value = (value << 7) | (byte & 0x7f);
        if (byte < 0x80) return value;
      }
    };
    while (at < end) {
      tick += readLength();
      if (data[at] === 0xff) {
        const kind = data[at + 1];
        at += 2;
        const length = readLength();
        if (kind === 0x51) tempos.push({ tick, tempo: (data[at] << 16) | (data[at + 1] << 8) | data[at + 2] });
        at += length;
        continue;
      }
      if (data[at] === 0xf0 || data[at] === 0xf7) {
        at += 1;
        const length = readLength();
        at += length;
        continue;
      }
      // Un octet d'état absent répète le précédent.
      if (data[at] >= 0x80) status = data[at++];
      const channel = status & 15;
      const kind = status >> 4;
      if (kind === 0xc) programs.set(channel, data[at]);
      if (kind === 8 || kind === 9) {
        const [key, velocity] = [data[at], data[at + 1]];
        const id = channel * 128 + key;
        const note = open.get(id);
        if (note) note.end = tick;
        open.delete(id);
        if (kind === 9 && velocity > 0) {
          const started = { tick, end: tick, channel, key, velocity, program: programs.get(channel) ?? 0 };
          open.set(id, started);
          raw.push(started);
        }
      }
      at += kind === 0xc || kind === 0xd ? 1 : 2;
    }
  }

  tempos.sort((a, b) => a.tick - b.tick);
  const secondsAt = (tick: number): number => {
    let seconds = 0;
    let [from, tempo] = [0, 500_000];
    for (const change of tempos) {
      if (change.tick >= tick) break;
      seconds += ((change.tick - from) * tempo) / ticksPerBeat / 1e6;
      [from, tempo] = [change.tick, change.tempo];
    }
    return seconds + ((tick - from) * tempo) / ticksPerBeat / 1e6;
  };

  return raw
    .map(({ tick, end, channel, key, velocity, program }): ScoreNote => {
      const at = secondsAt(tick);
      const isDrum = channel === 9;
      return {
        instrument: isDrum ? drumOf(key) : voiceOf(program),
        frequency: 440 * 2 ** ((key - 69) / 12),
        at,
        length: isDrum ? 0.15 : Math.max(0.08, secondsAt(end) - at),
        gain: (velocity / 127) * (isDrum ? 0.3 : 0.2),
      };
    })
    .filter(({ at }) => at < limit)
    .sort((a, b) => a.at - b.at);
};
