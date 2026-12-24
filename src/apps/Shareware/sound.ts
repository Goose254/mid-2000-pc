/** Sortie son des programmes d'Essayez-Moi : elle suit le volume et la balance de Windows. */
import { getAudioContext } from '@/common/sound/playSound';
import { masterBalance, masterVolume, useSoundStore } from '@/common/sound/soundStore';

let output: { gain: GainNode; panner: StereoPannerNode } | null = null;

const applyVolume = (): void => {
  if (!output) return;
  output.gain.gain.value = masterVolume();
  output.panner.pan.value = masterBalance();
};
useSoundStore.subscribe(applyVolume);

export const programOutput = (): { audio: AudioContext; out: AudioNode } | null => {
  const audio = getAudioContext();
  if (!audio) return null;
  if (!output) {
    output = { gain: audio.createGain(), panner: audio.createStereoPanner() };
    output.gain.connect(output.panner).connect(audio.destination);
  }
  applyVolume();
  return { audio, out: output.gain };
};

let noise: AudioBuffer | null = null;

/** Deux secondes de bruit blanc : souffle, chocs, ronronnement. */
export const noiseBuffer = (audio: AudioContext): AudioBuffer => {
  if (noise) return noise;
  noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
  return noise;
};

/** Un souffle filtré qui s'éteint. */
export const burst = (type: BiquadFilterType, frequency: number, level: number, length: number, at = 0, to = frequency): void => {
  const output = programOutput();
  if (!output) return;
  const { audio, out } = output;
  const start = audio.currentTime + at;
  const source = audio.createBufferSource();
  source.buffer = noiseBuffer(audio);
  const filter = audio.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(frequency, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(level, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(start, Math.random());
  source.stop(start + length);
  source.onended = () => gain.disconnect();
};

/** Une note qui glisse et s'éteint. */
export const tone = (frequency: number, level: number, length: number, at = 0, to = frequency, type: OscillatorType = 'sine'): void => {
  const output = programOutput();
  if (!output) return;
  const { audio, out } = output;
  const start = audio.currentTime + at;
  const source = audio.createOscillator();
  source.type = type;
  source.frequency.setValueAtTime(frequency, start);
  source.frequency.exponentialRampToValueAtTime(to, start + length);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(level, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  source.connect(gain).connect(out);
  source.start(start);
  source.stop(start + length);
  source.onended = () => gain.disconnect();
};
