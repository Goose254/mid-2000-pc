import { createSettingsStore } from '@/common/stores/settingsStore';

/** Fuseaux de Windows XP : le nom des villes, tel que la liste les donne, et le fuseau du navigateur. */
export const TIME_ZONES: { id: string; key: string }[] = [
  { id: 'Pacific/Pago_Pago', key: 'samoa' },
  { id: 'Pacific/Honolulu', key: 'hawaii' },
  { id: 'America/Anchorage', key: 'alaska' },
  { id: 'America/Los_Angeles', key: 'pacific' },
  { id: 'America/Denver', key: 'mountain' },
  { id: 'America/Chicago', key: 'central' },
  { id: 'America/New_York', key: 'eastern' },
  { id: 'America/Halifax', key: 'atlantic' },
  { id: 'America/St_Johns', key: 'newfoundland' },
  { id: 'America/Sao_Paulo', key: 'brasilia' },
  { id: 'Atlantic/South_Georgia', key: 'midAtlantic' },
  { id: 'Atlantic/Azores', key: 'azores' },
  { id: 'Europe/London', key: 'london' },
  { id: 'Europe/Paris', key: 'paris' },
  { id: 'Europe/Athens', key: 'athens' },
  { id: 'Europe/Moscow', key: 'moscow' },
  { id: 'Asia/Dubai', key: 'dubai' },
  { id: 'Asia/Karachi', key: 'karachi' },
  { id: 'Asia/Kolkata', key: 'delhi' },
  { id: 'Asia/Dhaka', key: 'dhaka' },
  { id: 'Asia/Bangkok', key: 'bangkok' },
  { id: 'Asia/Shanghai', key: 'beijing' },
  { id: 'Asia/Tokyo', key: 'tokyo' },
  { id: 'Australia/Sydney', key: 'sydney' },
  { id: 'Pacific/Noumea', key: 'noumea' },
  { id: 'Pacific/Auckland', key: 'auckland' },
];

/** Écart avec l'heure universelle, en minutes, à une date donnée. */
export const zoneOffset = (id: string, date: Date): number => {
  const text = new Intl.DateTimeFormat('en-US', { timeZone: id, timeZoneName: 'longOffset' }).formatToParts(date).find(({ type }) => type === 'timeZoneName')?.value;
  const match = /GMT([+-])(\d+):?(\d+)?/.exec(text ?? '');
  return match ? (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3] ?? 0)) : 0;
};

const pad = (value: number) => String(Math.floor(value)).padStart(2, '0');

/** « (GMT+01:00) », à l'heure d'hiver comme dans la liste de Windows. */
export const zonePrefix = (id: string, year: number): string => {
  const offset = Math.min(zoneOffset(id, new Date(Date.UTC(year, 0, 1))), zoneOffset(id, new Date(Date.UTC(year, 6, 1))));
  if (offset === 0) return '(GMT)';
  return `(GMT${offset < 0 ? '-' : '+'}${pad(Math.abs(offset) / 60)}:${pad(Math.abs(offset) % 60)})`;
};

/** Le fuseau de la liste qui a la même heure que le navigateur, le plus proche par son nom. */
const browserZone = (): string => {
  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();
  if (TIME_ZONES.some(({ id }) => id === timeZone)) return timeZone;
  const [winter, summer] = [new Date(Date.UTC(2005, 0, 1)), new Date(Date.UTC(2005, 6, 1))];
  const same = TIME_ZONES.find(({ id }) => [winter, summer].every((date) => zoneOffset(id, date) === zoneOffset(timeZone, date)));
  return same?.id ?? 'Europe/London';
};

/** Ce qu'il faut ajouter à l'heure du navigateur pour avoir celle d'un fuseau, en millisecondes. */
export const zoneShift = (id: string, date: Date): number => (zoneOffset(id, date) + date.getTimezoneOffset()) * 60_000;

/** Fuseau du PC. L'heure du PC est décalée quand il change ; le navigateur garde le sien. */
export const useTimeZoneStore = createSettingsStore('mid-2000-pc-time-zone-v1', { zone: browserZone() });
