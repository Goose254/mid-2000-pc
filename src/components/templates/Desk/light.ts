/** Lumière de la pièce : le jour gris, le soleil bas à travers les stores, la lampe de bureau, la nuit. */
export type Light = 'day' | 'blinds' | 'evening' | 'night';

/** Au centre de la France. */
const LATITUDE = (46.8 * Math.PI) / 180;
/** Midi au soleil, à l'heure d'hiver : l'horloge avance de près d'une heure sur lui. */
const SOLAR_NOON = 12.85;
/** Le soleil passe par les stores dans les deux dernières heures du jour. */
const LOW_SUN = 2;
/** Heure à laquelle on éteint la lampe. */
const BEDTIME = 23.5;

const offsetIn = (year: number, month: number): number => new Date(year, month, 1).getTimezoneOffset();

/** Lever et coucher du soleil, en heures de l'horloge. */
export const daylight = (date: Date): { sunrise: number; sunset: number } => {
  const year = date.getFullYear();
  const day = Math.round((new Date(year, date.getMonth(), date.getDate()).getTime() - new Date(year, 0, 0).getTime()) / 86_400_000);
  const declination = -0.4093 * Math.cos((2 * Math.PI * (day + 10)) / 365);
  // Le bord du soleil, relevé par l'atmosphère, touche l'horizon un peu avant son centre.
  const cosine = (Math.sin(-0.0145) - Math.sin(LATITUDE) * Math.sin(declination)) / (Math.cos(LATITUDE) * Math.cos(declination));
  const half = (Math.acos(cosine) * 12) / Math.PI;
  const isSummerTime = date.getTimezoneOffset() < Math.max(offsetIn(year, 0), offsetIn(year, 6));
  const noon = SOLAR_NOON + (isSummerTime ? 1 : 0);
  return { sunrise: noon - half, sunset: noon + half };
};

export const lightAt = (date: Date): Light => {
  const hour = date.getHours() + date.getMinutes() / 60;
  const { sunrise, sunset } = daylight(date);
  if (hour < sunrise) return 'night';
  if (hour < sunset - LOW_SUN) return 'day';
  if (hour < sunset) return 'blinds';
  return hour < BEDTIME ? 'evening' : 'night';
};
