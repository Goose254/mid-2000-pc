/** Réponses de l'installation graphique : clé du produit et nom de l'ordinateur. */
export const GROUPS = 5;
export const GROUP_LENGTH = 5;

/** `Vincent` → `VINCENT-7F3K9Q`, comme le proposait Windows. */
export const suggestedName = (owner: string, random: () => number = Math.random): string => {
  const base = owner.normalize('NFD').replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 8) || 'PC';
  const suffix = Array.from({ length: 6 }, () => '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(random() * 34)]).join('');
  return `${base}-${suffix}`;
};

export const isComputerName = (name: string): boolean => /^[a-z0-9-]{1,15}$/i.test(name) && /[a-z]/i.test(name);

/** Répartit un texte tapé ou collé dans les cinq groupes de la clé. */
export const spreadKey = (groups: string[], index: number, typed: string): string[] => {
  const clean = typed.replace(/[^a-z0-9]/gi, '').toUpperCase();
  const next = [...groups];
  next[index] = clean.slice(0, GROUP_LENGTH);
  for (let rest = clean.slice(GROUP_LENGTH), position = index + 1; rest !== '' && position < GROUPS; position += 1) {
    next[position] = rest.slice(0, GROUP_LENGTH);
    rest = rest.slice(GROUP_LENGTH);
  }
  return next;
};
