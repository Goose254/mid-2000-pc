/** La musique de la Démo, d'un seul tenant : ses huit tableaux se recouvrent comme à l'écran. */
import { render } from '../demo/music';
import { BEAT, DURATION, SCENES, startOf } from '../demo/script';

export const gratin = async (audio: BaseAudioContext): Promise<AudioBuffer> => {
  let whole: AudioBuffer | null = null;
  for (const { id } of SCENES) {
    const part = await render(id);
    whole ??= audio.createBuffer(part.numberOfChannels, Math.ceil(DURATION * part.sampleRate), part.sampleRate);
    const from = Math.round(startOf(id) * BEAT * part.sampleRate);
    for (let channel = 0; channel < part.numberOfChannels; channel += 1) {
      const [target, samples] = [whole.getChannelData(channel), part.getChannelData(channel)];
      const count = Math.min(samples.length, target.length - from);
      for (let index = 0; index < count; index += 1) target[from + index] += samples[index];
    }
  }
  return whole!;
};
