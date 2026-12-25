/** Le vrai site, d'où viennent les fichiers de la page ; rien à voir avec le réseau de la simulation. */
import { flushFs } from '../fs';

const ANSWER_MS = 5000;

/** Répond-il ? Sans lui, recharger la page la ferait disparaître. */
export const isSiteReachable = (): Promise<boolean> =>
  fetch(window.location.pathname, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout?.(ANSWER_MS) }).then(
    ({ ok }) => ok,
    () => false
  );

/** Recharge la page une fois le disque écrit, si le site répond. */
export const reloadPage = async (): Promise<void> => {
  await flushFs();
  if (await isSiteReachable()) window.location.reload();
};
