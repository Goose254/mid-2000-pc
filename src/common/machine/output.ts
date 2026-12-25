/**
 * Par où sortent les bruits de la machine : à côté du volume de Windows, jamais
 * avant le premier geste, jamais quand la page est cachée.
 */
import { isRemoteSession } from '../network/link';
import { getAudioContext } from '../sound/playSound';
import { gainOf, useMachineNoiseStore } from './settings';
import { createBus } from './synth';

export interface MachineOutput {
  audio: AudioContext;
  out: AudioNode;
}

/** Gestes dont l'un au moins vaut autorisation, à la souris, au doigt ou au clavier. */
const GESTURES = ['pointerdown', 'pointerup', 'keydown', 'click'] as const;

let isUnlocked = false;
let output: (MachineOutput & { out: GainNode }) | null = null;

const levelNow = (): number => (!isUnlocked || document.hidden ? 0 : gainOf(useMachineNoiseStore.getState().settings));

/** La sortie, si l'on peut entendre la machine en ce moment. */
export const machineOutput = (): MachineOutput | null => {
  if (levelNow() === 0) return null;
  if (!output) {
    const audio = getAudioContext();
    if (!audio) return null;
    output = { audio, out: createBus(audio, audio.destination) };
    output.out.gain.value = levelNow();
  }
  return output;
};

const applyLevel = (): void => {
  if (!output) return;
  const { audio, out } = output;
  // Une page que l'on cache se tait aussitôt ; un réglage se fait en douceur.
  out.gain.setTargetAtTime(levelNow(), audio.currentTime, document.hidden ? 0.01 : 0.06);
};

/** Suit la page et le réglage ; `onChange` est prévenu à chaque fois. */
export const watchOutput = (onChange: () => void): void => {
  // Le Bureau à distance montre l'écran de l'autre ordinateur ; son ventilateur est resté dans l'autre pièce.
  if (isRemoteSession()) return;
  const refresh = () => {
    applyLevel();
    onChange();
  };
  const unlock = (event?: Event) => {
    if (!(navigator.userActivation ? navigator.userActivation.hasBeenActive : event?.isTrusted)) return;
    isUnlocked = true;
    GESTURES.forEach((type) => window.removeEventListener(type, unlock, true));
    refresh();
  };
  GESTURES.forEach((type) => window.addEventListener(type, unlock, true));
  document.addEventListener('visibilitychange', refresh);
  useMachineNoiseStore.subscribe(refresh);
  unlock();
};
