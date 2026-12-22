/** Profondeur de calcul de l'ordinateur, par niveau. */
export const LEVELS = [1, 3, 5] as const;
/** Temps de réflexion affiché de l'ordinateur. */
export const THINK_MS = 550;

/** Nom d'une case, comme aux échecs : a1 en bas à gauche. */
export const squareName = (square: number): string => `${'abcdefgh'[square % 8]}${8 - Math.floor(square / 8)}`;
