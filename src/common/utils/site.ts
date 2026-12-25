/** Le vrai site, d'où viennent les fichiers de la page ; rien à voir avec le réseau de la simulation. */
import { flushFs } from '../fs';

const ANSWER_MS = 5000;

/** `same` : la version que montre la page y est toujours ; `updated` : une autre l'a remplacée ; `offline` : il ne répond pas. */
export type SiteState = 'same' | 'updated' | 'offline';

export const siteState = async (): Promise<SiteState> => {
  try {
    const response = await fetch(window.location.pathname, { cache: 'no-store', signal: AbortSignal.timeout?.(ANSWER_MS) });
    if (!response.ok) return 'offline';
    // Le premier fichier de la page change de nom à chaque version.
    const entry = document.querySelector<HTMLScriptElement>('script[type="module"]')!.src;
    return (await response.text()).includes(new URL(entry).pathname) ? 'same' : 'updated';
  } catch {
    return 'offline';
  }
};

/** Recharge la page une fois le disque écrit ; elle disparaîtrait si le site ne répondait pas. */
export const reloadPage = async (): Promise<void> => {
  await flushFs();
  if ((await siteState()) !== 'offline') window.location.reload();
};
