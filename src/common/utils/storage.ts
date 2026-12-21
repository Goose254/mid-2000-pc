/**
 * Lecture et écriture JSON dans le localStorage, tolérantes au mode privé, au
 * quota dépassé et à un contenu illisible.
 */
export const readStored = (key: string): unknown => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
};

export const writeStored = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Stockage indisponible : le réglage ne vaut que pour cette visite.
  }
};
