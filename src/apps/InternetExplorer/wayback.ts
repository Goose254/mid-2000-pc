/** Le vrai Web de l'époque : les copies qu'en garde la Wayback Machine, sur archive.org. */
import { systemDate } from '@/common/utils/systemClock';

const LOOKUP = 'https://archive.org/wayback/available';
const COPIES = 'https://web.archive.org/web/';
const ANSWER_MS = 15_000;

/** Vrais sites proposés par le portail, dans sa langue. */
const SITES: Record<'fr' | 'en', [name: string, host: string][]> = {
  fr: [
    ['Google', 'www.google.fr'], ['Voilà', 'www.voila.fr'], ['Skyrock', 'www.skyrock.com'], ['Le Monde', 'www.lemonde.fr'],
    ["L'Équipe", 'www.lequipe.fr'], ['Comment ça marche', 'www.commentcamarche.net'], ['Pages Jaunes', 'www.pagesjaunes.fr'], ['Wikipédia', 'fr.wikipedia.org'],
  ],
  en: [
    ['Google', 'www.google.com'], ['Yahoo!', 'www.yahoo.com'], ['MySpace', 'www.myspace.com'], ['BBC News', 'news.bbc.co.uk'],
    ['CNN', 'www.cnn.com'], ['eBay', 'www.ebay.com'], ['Apple', 'www.apple.com'], ['Wikipedia', 'www.wikipedia.org'],
  ],
};

/** Année du Web tant que l'horloge du PC est à l'heure d'aujourd'hui. */
export const WEB_YEAR = 2005;
/** Copie trop tardive : ce jour-là, le site n'existait sans doute pas encore. */
const UNBORN_MS = 183 * 24 * 3600_000;

export interface Copy {
  /** Son adresse dans l'archive, sans le bandeau que celle-ci ajoute. */
  src: string;
  /** Moment où elle a été prise, si l'archive l'a dit. */
  time: number | null;
}

/** Pourquoi une vraie page ne s'affiche pas. */
export type Absence =
  | { kind: 'unborn'; copy: Copy; day: number }
  | { kind: 'unknown' }
  /** L'archive elle-même ne répond pas. */
  | { kind: 'silent' };

export type Found = { kind: 'archived'; copy: Copy } | { kind: 'unreachable'; absence: Absence };

/** Ni machine du réseau local, ni nom d'utilisateur ou mot de passe dans l'adresse. */
const HOST = /^https?:\/\/((?:[\w-]+\.)+[a-z][\w-]+)(?::\d+)?(?:[/?#]|$)/i;

/** Le Web de la simulation est tout entier en `.pc`. */
const isReal = (url: string): boolean => {
  const host = url.match(HOST)?.[1];
  return host !== undefined && !/\.pc$/i.test(host);
};

/** Vrai site d'alors, en `http`. Les liens en `https` des pages d'ici mènent, eux, au Web d'aujourd'hui. */
export const isOldAddress = (url: string): boolean => url.startsWith('http:') && isReal(url);
/** Une adresse d'aujourd'hui, tapée ou collée, telle qu'on l'écrivait alors. */
export const oldAddress = (url: string): string => (isReal(url) ? url.replace(/^https:/, 'http:') : url);

/** L'horloge du PC a été réglée sur une autre époque. */
export const isTimeTravel = (): boolean => systemDate().getFullYear() < new Date().getFullYear();

/** Jour du Web montré : celui de l'horloge du PC ou, si elle est à l'heure, le même jour en 2005. */
export const webDate = (): Date => {
  const date = systemDate();
  if (!isTimeTravel()) date.setFullYear(WEB_YEAR);
  return date;
};

/** `{{realSites}}` et `{{webYear}}` dans les pages du portail. */
export const realWebValues = (language: string): Record<string, string> => ({
  webYear: String(webDate().getFullYear()),
  realSites: SITES[language.startsWith('en') ? 'en' : 'fr'].map(([name, host]) => `<li><a href="http://${host}/">${name}</a></li>`).join(''),
});

/** `20051225165000`, comme l'archive écrit les dates. */
const stampOf = (date: Date): string =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()].map((part) => String(part).padStart(2, '0')).join('');

const timeOf = (stamp: string): number => {
  const [, year, month, day, hours, minutes, seconds] = stamp.match(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/)!.map(Number);
  return Date.UTC(year, month - 1, day, hours, minutes, seconds);
};

const copyAt = (stamp: string, url: string): string => `${COPIES}${stamp}if_/${url}`;

/** Trop sollicité, le serveur des copies refuse un moment toute connexion. */
export const isAnswering = (): Promise<boolean> =>
  fetch(`${new URL(COPIES).origin}/robots.txt`, { mode: 'no-cors', cache: 'no-store' }).then(
    () => true,
    () => false
  );

/** La même copie, dans l'archive et sous son bandeau. */
export const outsideAddress = ({ src }: Copy): string => src.replace('if_/', '/');

/** Page demandée sans attendre : l'archive choisit elle-même la copie la plus proche du jour montré. */
export const nearestCopy = (url: string): Copy => ({ src: copyAt(stampOf(webDate()), url), time: null });

interface Answer {
  archived_snapshots: { closest?: { available: boolean; status: string; timestamp: string } };
  error?: { code: string };
}

/** Réponses déjà reçues : revenir en arrière ne redemande rien. */
const answers = new Map<string, Found>();

const ask = async (url: string, date: Date): Promise<Found> => {
  const response = await fetch(`${LOOKUP}?url=${encodeURIComponent(url.replace(/#.*$/, ''))}&timestamp=${stampOf(date)}`, { signal: AbortSignal.timeout?.(ANSWER_MS) });
  const { archived_snapshots: snapshots, error }: Answer = await response.json();
  // Débordée, l'archive ne sait plus dire ce qu'elle a ; elle sait encore le montrer.
  if (error) return { kind: 'archived', copy: nearestCopy(url) };
  const { closest } = snapshots;
  if (!closest?.available || Number(closest.status) >= 400) return { kind: 'unreachable', absence: { kind: 'unknown' } };
  const time = timeOf(closest.timestamp);
  const copy = { src: copyAt(closest.timestamp, url), time };
  return time - date.getTime() > UNBORN_MS ? { kind: 'unreachable', absence: { kind: 'unborn', copy, day: date.getTime() } } : { kind: 'archived', copy };
};

/** Ce que l'archive dit d'une page : le jour de sa copie, ou pourquoi elle n'en a pas. Souvent plus lent que la page même. */
export const findCopy = async (url: string): Promise<Found> => {
  const date = webDate();
  const key = `${date.toDateString()} ${url}`;
  const known = answers.get(key);
  if (known) return known;
  const found = await ask(url, date).catch((): Found => ({ kind: 'unreachable', absence: { kind: 'silent' } }));
  const isSure = found.kind === 'archived' ? found.copy.time !== null : found.absence.kind !== 'silent';
  if (isSure) answers.set(key, found);
  return found;
};
