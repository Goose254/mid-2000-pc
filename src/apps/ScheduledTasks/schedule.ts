/** Horaires d'une tâche planifiée : prochaine exécution et phrase qui les décrit. */

export type TriggerKind = 'daily' | 'weekly' | 'monthly' | 'once' | 'startup' | 'logon' | 'idle';
/** Ces horaires attendent un évènement, pas une heure. */
export const EVENT_KINDS: readonly TriggerKind[] = ['startup', 'logon', 'idle'];
export const TRIGGER_KINDS: readonly TriggerKind[] = ['daily', 'weekly', 'monthly', 'once', ...EVENT_KINDS];

export interface Trigger {
  kind: TriggerKind;
  /** Minutes depuis minuit. */
  time: number;
  /** Jours comptés depuis le 1er janvier 1970. */
  start: number;
  /** Dernier jour, compris. */
  end?: number;
  /** « Tous les N jours », « toutes les N semaines ». */
  every: number;
  /** Jours de la semaine, dimanche = 0. */
  weekdays: number[];
  monthDay: number;
  /** « Le premier lundi » plutôt que « le 1 » ; 5 vaut pour le dernier. */
  nth?: { rank: number; weekday: number };
  /** Mois, janvier = 0. */
  months: number[];
  idleMinutes: number;
  repeat?: {
    every: number;
    /** Durée totale des répétitions, en minutes. */
    duration: number;
    /** Arrêter la tâche à la fin de cette durée. */
    stops: boolean;
  };
}

export const MINUTE = 60_000;
export const DAY_MINUTES = 1440;
export const ALL_MONTHS = Array.from({ length: 12 }, (_, month) => month);
/** Le 29 février peut se faire attendre huit ans. */
const HORIZON_DAYS = 8 * 366;

export const dayOf = (time: number): number => {
  const date = new Date(time);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
};

export const minutesOf = (time: number): number => {
  const date = new Date(time);
  return date.getHours() * 60 + date.getMinutes();
};

/** Instant d'un jour et d'une heure, à l'heure locale ; `minutes` peut déborder sur les jours suivants. */
export const timeOf = (day: number, minutes = 0): number => {
  const date = new Date(day * 86_400_000);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, minutes).getTime();
};

/** Le 1er janvier 1970 était un jeudi. */
export const weekdayOf = (day: number): number => (((day + 4) % 7) + 7) % 7;

const monthLength = (year: number, month: number): number => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

/** Nombre maximal de jours d'un mois, année bissextile comprise. */
export const longestMonth = (month: number): number => monthLength(2004, month);

const runsOn = (trigger: Trigger, day: number): boolean => {
  if (day < trigger.start || day > (trigger.end ?? Infinity)) return false;
  switch (trigger.kind) {
    case 'daily':
      return (day - trigger.start) % trigger.every === 0;
    case 'weekly': {
      const week = Math.floor((day - trigger.start + weekdayOf(trigger.start)) / 7);
      return week % trigger.every === 0 && trigger.weekdays.includes(weekdayOf(day));
    }
    case 'monthly': {
      const date = new Date(day * 86_400_000);
      const [month, dayOfMonth] = [date.getUTCMonth(), date.getUTCDate()];
      if (!trigger.months.includes(month)) return false;
      if (!trigger.nth) return dayOfMonth === trigger.monthDay;
      const { rank, weekday } = trigger.nth;
      if (weekdayOf(day) !== weekday) return false;
      return rank === 5 ? dayOfMonth + 7 > monthLength(date.getUTCFullYear(), month) : Math.ceil(dayOfMonth / 7) === rank;
    }
    case 'once':
      return day === trigger.start;
    default:
      return false;
  }
};

/** Première exécution strictement après `after`, ou `null` s'il n'y en a plus. */
export const nextRun = (trigger: Trigger, after: number): number | null => {
  if (EVENT_KINDS.includes(trigger.kind)) return null;
  const { repeat, time } = trigger;
  // Les répétitions de la veille peuvent continuer aujourd'hui.
  const first = Math.max(trigger.start, dayOf(after) - Math.ceil((repeat?.duration ?? 0) / DAY_MINUTES));
  const last = Math.min(trigger.end ?? Infinity, trigger.kind === 'once' ? trigger.start : Infinity, first + HORIZON_DAYS);
  let best = Infinity;
  for (let day = first; day <= last; day += 1) {
    if (timeOf(day, time) >= best) break;
    if (!runsOn(trigger, day)) continue;
    let run = timeOf(day, time);
    if (run <= after && repeat) {
      const steps = Math.floor((after - run) / (repeat.every * MINUTE)) + 1;
      if (steps * repeat.every >= repeat.duration) continue;
      run += steps * repeat.every * MINUTE;
    }
    if (run > after) best = Math.min(best, run);
  }
  return best === Infinity ? null : best;
};

/** Prochaine exécution d'une tâche, tous horaires confondus. */
export const nextRunOf = (triggers: Trigger[], after: number): number | null => {
  const runs = triggers.map((trigger) => nextRun(trigger, after)).filter((run) => run !== null);
  return runs.length > 0 ? Math.min(...runs) : null;
};

export const newTrigger = (kind: TriggerKind, now: number): Trigger => ({
  kind,
  time: minutesOf(now),
  start: dayOf(now),
  every: 1,
  weekdays: [weekdayOf(dayOf(now))],
  monthDay: new Date(now).getDate(),
  months: ALL_MONTHS,
  idleMinutes: 10,
});

/** Erreur d'un horaire, par la clé de son message. */
export type TriggerError = 'everyDays' | 'everyWeeks' | 'dayLow' | 'dayHigh' | 'noWeekday' | 'noMonth' | 'end' | 'repeat' | 'dayAbsent';

export const checkTrigger = ({ kind, every, weekdays, monthDay, nth, months, start, end, repeat }: Trigger): TriggerError | null => {
  if (kind === 'daily' && every < 1) return 'everyDays';
  if (kind === 'weekly' && every < 1) return 'everyWeeks';
  if (kind === 'weekly' && weekdays.length === 0) return 'noWeekday';
  if (kind === 'monthly') {
    if (!nth && monthDay < 1) return 'dayLow';
    if (!nth && monthDay > 31) return 'dayHigh';
    if (months.length === 0) return 'noMonth';
    if (!nth && months.every((month) => longestMonth(month) < monthDay)) return 'dayAbsent';
  }
  if (end !== undefined && end < start) return 'end';
  if (repeat && repeat.duration <= repeat.every) return 'repeat';
  return null;
};

type Translate = (key: string, values?: Record<string, string | number>) => string;

export const formatClock = (minutes: number, language: string): string =>
  new Intl.DateTimeFormat(language, { timeStyle: 'short' }).format(new Date(2004, 0, 1, 0, minutes));

export const formatDay = (day: number, language: string): string =>
  new Intl.DateTimeFormat(language, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(timeOf(day));

/** Nom d'un jour ou d'un mois dans la langue de Windows ; le 4 janvier 2004 est un dimanche. */
export const weekdayName = (weekday: number, language: string, style: 'short' | 'long' = 'long'): string =>
  new Intl.DateTimeFormat(language, { weekday: style }).format(new Date(2004, 0, 4 + weekday));
export const monthName = (month: number, language: string, style: 'short' | 'long' = 'long'): string =>
  new Intl.DateTimeFormat(language, { month: style }).format(new Date(2004, month, 1));

const everyText = ({ kind, every, weekdays, monthDay, nth, months }: Trigger, language: string, t: Translate): string => {
  // Lundi d'abord, comme les cases de la feuille.
  const days = [1, 2, 3, 4, 5, 6, 0].filter((day) => weekdays.includes(day)).map((day) => weekdayName(day, language, 'short')).join(', ');
  const monthList = months.map((month) => monthName(month, language, 'short')).join(', ');
  switch (kind) {
    case 'daily':
      return every === 1 ? t('sentence.everyDay') : t('sentence.everyDays', { n: every });
    case 'weekly':
      return every === 1 ? t('sentence.everyWeek', { days }) : t('sentence.everyWeeks', { days, n: every });
    default: {
      const isEveryMonth = months.length === 12;
      if (!nth) return isEveryMonth ? t('sentence.monthDay', { day: monthDay }) : t('sentence.monthDayOf', { day: monthDay, months: monthList });
      const values = { rank: t(`rank.${nth.rank}`), day: weekdayName(nth.weekday, language), months: monthList };
      return isEveryMonth ? t('sentence.nth', values) : t('sentence.nthOf', values);
    }
  }
};

/** Phrase de la colonne « Planification » : « à 09:00 tous les jours, début : 22/12/2006 ». */
export const describeTrigger = (trigger: Trigger, language: string, t: Translate): string => {
  const { kind, time, start, end, repeat } = trigger;
  if (EVENT_KINDS.includes(kind)) return t(`sentence.${kind}`);
  const clock = formatClock(time, language);
  let at = t('sentence.at', { time: clock });
  if (repeat) {
    const [n, unit] = repeat.every % 60 === 0 ? [repeat.every / 60, 'hours'] : [repeat.every, 'minutes'];
    const values = { n, unit: t(`sentence.${unit}`), from: clock };
    at =
      time + repeat.duration < DAY_MINUTES
        ? t('sentence.repeatUntil', { ...values, to: formatClock(time + repeat.duration, language) })
        : t('sentence.repeatFor', { ...values, duration: +(repeat.duration / 60).toFixed(2), durationUnit: t('sentence.hours') });
  }
  const from = formatDay(start, language);
  if (kind === 'once') return t('sentence.once', { at, date: from });
  const values = { at, every: everyText(trigger, language, t), start: from };
  return end === undefined ? t('sentence.starting', values) : t('sentence.between', { ...values, end: formatDay(end, language) });
};
