import { composeCrackle, crackleWait, PhoneNearby } from './crackle';
import { machineOutput } from './output';
import { playCrackle } from './synth';

const phone = new PhoneNearby();

/**
 * Un message arrivera dans `delay` ms. Rend parfois les parasites qui le
 * précèdent, et l'attente avant de les jouer ; `play` dit si on les a entendus.
 */
export const crackleBefore = (delay: number): { wait: number; play: () => boolean } | null => {
  if (!machineOutput()) return null;
  const crackle = composeCrackle();
  const wait = crackleWait(crackle, delay);
  if (wait === null || !phone.announces()) return null;
  return {
    wait,
    play: () => {
      const output = machineOutput();
      if (output) playCrackle(output.audio, output.out, crackle, output.audio.currentTime + 0.02);
      return output !== null;
    },
  };
};
