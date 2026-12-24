/** Son d'un programme : des morceaux courts, joués à la suite au volume de Windows. */
import { getAudioContext } from '@/common/sound/playSound';
import { masterBalance, masterVolume } from '@/common/sound/soundStore';

/** Avance prise sur la lecture : assez pour ne pas grésiller, trop peu pour s'entendre. */
const LEAD = 0.06;
/** Au-delà, le programme a trop produit : ce qui vient est sauté. */
const MAX_LEAD = 0.3;

export class ProgramAudio {
  private context: AudioContext | null = null;
  private gain: GainNode | null = null;
  private panner: StereoPannerNode | null = null;
  private end = 0;

  play(rate: number, samples: Int16Array): void {
    this.context ??= getAudioContext();
    const { context } = this;
    // Muet tant que la page n'a pas été touchée : rien ne s'accumule.
    if (context?.state !== 'running') return;
    if (!this.gain || !this.panner) {
      this.gain = context.createGain();
      this.panner = context.createStereoPanner();
      this.gain.connect(this.panner).connect(context.destination);
    }
    this.gain.gain.value = masterVolume();
    this.panner.pan.value = masterBalance();

    const now = context.currentTime;
    if (this.end < now) this.end = now + LEAD;
    if (this.end > now + MAX_LEAD) return;
    const frames = samples.length / 2;
    const buffer = context.createBuffer(2, frames, rate);
    for (const side of [0, 1]) {
      const channel = buffer.getChannelData(side);
      for (let index = 0; index < frames; index += 1) channel[index] = samples[index * 2 + side] / 32768;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.gain);
    source.start(this.end);
    this.end += buffer.duration;
  }

  close(): void {
    this.gain?.disconnect();
    this.panner?.disconnect();
  }
}
