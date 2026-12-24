/** Pixel miaule et ronronne : deux sons fabriqués, sans fichier. */
import { noiseBuffer, programOutput } from '../sound';

export const meow = (pitch = 1): void => {
  const output = programOutput();
  if (!output) return;
  const { audio, out } = output;
  const now = audio.currentTime;
  const length = 0.62;
  const voice = audio.createOscillator();
  voice.type = 'sawtooth';
  voice.frequency.setValueAtTime(470 * pitch, now);
  voice.frequency.linearRampToValueAtTime(760 * pitch, now + 0.16);
  voice.frequency.linearRampToValueAtTime(690 * pitch, now + 0.34);
  voice.frequency.exponentialRampToValueAtTime(390 * pitch, now + length);
  // « Mi », « a », « ou » : la gueule s'ouvre, puis se referme.
  const mouth = audio.createBiquadFilter();
  mouth.type = 'bandpass';
  mouth.Q.value = 2.4;
  mouth.frequency.setValueAtTime(2300, now);
  mouth.frequency.linearRampToValueAtTime(1350, now + 0.22);
  mouth.frequency.linearRampToValueAtTime(620, now + length);
  const level = audio.createGain();
  level.gain.setValueAtTime(0, now);
  level.gain.linearRampToValueAtTime(0.34, now + 0.09);
  level.gain.setValueAtTime(0.34, now + 0.3);
  level.gain.exponentialRampToValueAtTime(0.001, now + length);
  voice.connect(mouth).connect(level).connect(out);
  voice.start(now);
  voice.stop(now + length);
  voice.onended = () => level.disconnect();
};

let purring: { source: AudioBufferSourceNode; beat: OscillatorNode; level: GainNode } | null = null;

export const startPurring = (): void => {
  if (purring) return;
  const output = programOutput();
  if (!output) return;
  const { audio, out } = output;
  const source = audio.createBufferSource();
  source.buffer = noiseBuffer(audio);
  source.loop = true;
  const throat = audio.createBiquadFilter();
  throat.type = 'lowpass';
  throat.frequency.value = 210;
  // Vingt-cinq battements par seconde, comme les vrais.
  const pulse = audio.createGain();
  pulse.gain.value = 0.5;
  const beat = audio.createOscillator();
  beat.frequency.value = 25;
  const depth = audio.createGain();
  depth.gain.value = 0.5;
  beat.connect(depth).connect(pulse.gain);
  const level = audio.createGain();
  level.gain.setValueAtTime(0, audio.currentTime);
  level.gain.linearRampToValueAtTime(0.75, audio.currentTime + 0.3);
  source.connect(throat).connect(pulse).connect(level).connect(out);
  source.start();
  beat.start();
  purring = { source, beat, level };
};

export const stopPurring = (): void => {
  if (!purring) return;
  const { source, beat, level } = purring;
  const { currentTime } = level.context;
  purring = null;
  level.gain.cancelScheduledValues(currentTime);
  level.gain.setTargetAtTime(0, currentTime, 0.12);
  source.stop(currentTime + 0.6);
  beat.stop(currentTime + 0.6);
  source.onended = () => level.disconnect();
};
