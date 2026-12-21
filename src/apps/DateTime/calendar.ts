/** Jours d'un mois rangés par semaines, `null` pour les cases vides ; `firstDay` : 0 dimanche, 1 lundi. */
export const monthWeeks = (year: number, month: number, firstDay: number): (number | null)[][] => {
  const dayCount = new Date(year, month + 1, 0).getDate();
  const offset = (new Date(year, month, 1).getDay() - firstDay + 7) % 7;
  const cells: (number | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: dayCount }, (_, index) => index + 1),
  ];
  while (cells.length < 42) cells.push(null);
  return Array.from({ length: 6 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
};

/** Le même instant à une autre date ; le 31 devient le dernier jour d'un mois plus court. */
export const withDate = (date: Date, year: number, month: number, day = date.getDate()): Date => {
  const lastDay = new Date(year, month + 1, 0).getDate();
  const next = new Date(date);
  next.setFullYear(year, month, Math.min(day, lastDay));
  return next;
};
