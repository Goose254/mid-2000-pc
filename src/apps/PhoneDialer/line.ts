/** Ligne téléphonique : ce qu'on entend dans le haut-parleur, au volume de Windows. */
import { getAudioContext } from '@/common/sound/playSound';
import { masterBalance, masterVolume, useSoundStore } from '@/common/sound/soundStore';
import type { Tone } from './tones';

/** Un son pur paraît bien plus fort que les sons de Windows. */
const LEVEL = 0.12;
/** Une cadence est programmée d'avance : aucun appel ne sonne aussi longtemps. */
const LONGEST = 90;
/** Montée et descente, pour ne pas claquer. */
const RAMP = 0.005;

/** Joue une tonalité ; la fonction rendue l'arrête. */
export const playTone = ({ frequencies, cadence }: Tone, seconds = LONGEST): (() => void) => {
  const audio = getAudioContext();
  if (!audio) return () => undefined;
  const gate = audio.createGain();
  const master = audio.createGain();
  const panner = audio.createStereoPanner();
  const start = audio.currentTime;
  const [on, off] = cadence ?? [seconds, 0];
  gate.gain.value = 0;
  for (let at = 0; at < seconds; at += on + off) {
    gate.gain.setValueAtTime(0, start + at);
    gate.gain.linearRampToValueAtTime(LEVEL, start + at + RAMP);
    gate.gain.setValueAtTime(LEVEL, start + at + on - RAMP);
    gate.gain.linearRampToValueAtTime(0, start + at + on);
  }
  const oscillators = frequencies.map((frequency) => {
    const oscillator = audio.createOscillator();
    oscillator.frequency.value = frequency;
    oscillator.connect(gate);
    oscillator.start(start);
    oscillator.stop(start + seconds);
    return oscillator;
  });
  gate.connect(master).connect(panner).connect(audio.destination);

  const follow = () => {
    master.gain.value = masterVolume();
    panner.pan.value = masterBalance();
  };
  follow();
  const unfollow = useSoundStore.subscribe(follow);
  oscillators[0].onended = () => {
    unfollow();
    panner.disconnect();
  };
  return () => oscillators.forEach((oscillator) => oscillator.stop());
};
