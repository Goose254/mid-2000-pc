/** Fichiers `.wav` du Magnétophone : mono, 8 bits, comme ceux de l'époque. */
export const SAMPLE_RATE = 11025;

export const encodeWave = (samples: Float32Array, rate = SAMPLE_RATE): Uint8Array => {
  const bytes = new Uint8Array(44 + samples.length);
  const view = new DataView(bytes.buffer);
  const write = (offset: number, text: string) => [...text].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
  write(0, 'RIFF');
  view.setUint32(4, 36 + samples.length, true);
  write(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  write(36, 'data');
  view.setUint32(40, samples.length, true);
  samples.forEach((sample, index) => view.setUint8(44 + index, Math.round(127.5 + Math.max(-1, Math.min(1, sample)) * 127.5)));
  return bytes;
};

export const toDataUrl = (bytes: Uint8Array): string => {
  let text = '';
  for (let start = 0; start < bytes.length; start += 0x8000) text += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  return `data:audio/wav;base64,${btoa(text)}`;
};

/** Ajoute un son à un autre : à sa place, le reste repoussé, ou par-dessus. */
export const insertAt = (samples: Float32Array, added: Float32Array, index: number): Float32Array => {
  const next = new Float32Array(samples.length + added.length);
  next.set(samples.subarray(0, index));
  next.set(added, index);
  next.set(samples.subarray(index), index + added.length);
  return next;
};

export const mixAt = (samples: Float32Array, added: Float32Array, index: number): Float32Array => {
  const next = new Float32Array(Math.max(samples.length, index + added.length));
  next.set(samples);
  added.forEach((sample, offset) => {
    next[index + offset] = Math.max(-1, Math.min(1, next[index + offset] + sample));
  });
  return next;
};

export const amplify = (samples: Float32Array, factor: number): Float32Array => samples.map((sample) => Math.max(-1, Math.min(1, sample * factor)));
export const reverse = (samples: Float32Array): Float32Array => samples.slice().reverse();

/** Change la vitesse, et la hauteur avec elle. */
export const changeSpeed = (samples: Float32Array, factor: number): Float32Array =>
  Float32Array.from({ length: Math.floor(samples.length / factor) }, (_, index) => samples[Math.floor(index * factor)]);

export const addEcho = (samples: Float32Array, rate = SAMPLE_RATE): Float32Array => {
  const delay = Math.floor(rate * 0.18);
  const next = samples.slice();
  for (let index = delay; index < next.length; index++) next[index] = Math.max(-1, Math.min(1, next[index] + next[index - delay] * 0.45));
  return next;
};
