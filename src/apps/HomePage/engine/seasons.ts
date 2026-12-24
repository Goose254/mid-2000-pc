/** Les fêtes, d'après le calendrier de Windows : le régler suffit à en changer. */
export const SEASONS = ['christmas', 'newyear', 'valentine', 'april', 'music', 'halloween', 'y2k'] as const;
export type Season = (typeof SEASONS)[number];

/** Premier et dernier jour, en `mois × 100 + jour`. */
const DAYS: [Season, number, number][] = [
  ['newyear', 1231, 1231],
  ['newyear', 101, 102],
  ['valentine', 212, 214],
  ['april', 401, 401],
  ['music', 621, 621],
  ['halloween', 1025, 1031],
  ['christmas', 1210, 1230],
];

export const seasonOf = (date: Date): Season | null => {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  // Le compteur n'avait prévu que deux chiffres pour l'année.
  if (date.getFullYear() === 2000 && day <= 103) return 'y2k';
  return DAYS.find(([, first, last]) => first <= day && day <= last)?.[0] ?? null;
};
