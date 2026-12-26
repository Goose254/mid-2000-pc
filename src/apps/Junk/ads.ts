/** Publicités de « Confort Web », dans l'ordre où elles s'ouvrent. */
export const ADS = [
  { id: 'frigo', width: 400, height: 300 },
  { id: 'meuh', width: 300, height: 380 },
  { id: 'lent', width: 420, height: 210 },
  { id: 'irma', width: 360, height: 320 },
] as const;
export type AdId = (typeof ADS)[number]['id'];
