import { describe, expect, it } from 'vitest';
import { ALL_MONTHS, checkTrigger, dayOf, describeTrigger, newTrigger, nextRun, nextRunOf, Trigger, weekdayOf } from '../schedule';
import fr from '../i18n/fr.json';

/** Mercredi 20 décembre 2006, 10 h. */
const NOW = new Date(2006, 11, 20, 10).getTime();
const at = (year: number, month: number, day: number, hour: number, minute = 0) => new Date(year, month - 1, day, hour, minute).getTime();
const trigger = (changes: Partial<Trigger>): Trigger => ({ ...newTrigger('daily', NOW), time: 9 * 60, ...changes });

describe('prochaine exécution', () => {
  it('connaît les jours de la semaine', () => expect(weekdayOf(dayOf(NOW))).toBe(3));

  it('tous les jours : demain si l\'heure est passée, aujourd\'hui sinon', () => {
    expect(nextRun(trigger({}), NOW)).toBe(at(2006, 12, 21, 9));
    expect(nextRun(trigger({ time: 11 * 60 }), NOW)).toBe(at(2006, 12, 20, 11));
  });

  it('est strictement après l\'instant donné', () => {
    expect(nextRun(trigger({ time: 600 }), NOW)).toBe(at(2006, 12, 21, 10));
  });

  it('tous les 3 jours, comptés depuis la date de début', () => {
    expect(nextRun(trigger({ every: 3 }), NOW)).toBe(at(2006, 12, 23, 9));
    expect(nextRun(trigger({ every: 3, start: dayOf(NOW) + 1 }), NOW)).toBe(at(2006, 12, 21, 9));
  });

  it('toutes les deux semaines, le lundi et le vendredi', () => {
    const weekly = trigger({ kind: 'weekly', every: 2, weekdays: [1, 5] });
    expect(nextRun(weekly, NOW)).toBe(at(2006, 12, 22, 9));
    // La semaine suivante est sautée.
    expect(nextRun(weekly, at(2006, 12, 22, 9))).toBe(at(2007, 1, 1, 9));
  });

  it('le 31 saute les mois trop courts', () => {
    const monthly = trigger({ kind: 'monthly', monthDay: 31, months: ALL_MONTHS });
    expect(nextRun(monthly, at(2007, 1, 31, 9))).toBe(at(2007, 3, 31, 9));
  });

  it('le 29 février attend une année bissextile', () => {
    expect(nextRun(trigger({ kind: 'monthly', monthDay: 29, months: [1] }), NOW)).toBe(at(2008, 2, 29, 9));
  });

  it('le deuxième mardi, le dernier vendredi', () => {
    expect(nextRun(trigger({ kind: 'monthly', nth: { rank: 2, weekday: 2 } }), NOW)).toBe(at(2007, 1, 9, 9));
    expect(nextRun(trigger({ kind: 'monthly', nth: { rank: 5, weekday: 5 } }), NOW)).toBe(at(2006, 12, 29, 9));
  });

  it('une seule fois, puis plus jamais', () => {
    const once = trigger({ kind: 'once', time: 11 * 60 });
    expect(nextRun(once, NOW)).toBe(at(2006, 12, 20, 11));
    expect(nextRun(once, at(2006, 12, 20, 11))).toBeNull();
  });

  it('s\'arrête après la date de fin', () => {
    expect(nextRun(trigger({ end: dayOf(NOW) }), NOW)).toBeNull();
  });

  it('se répète pendant la durée, même après minuit', () => {
    const repeated = trigger({ time: 23 * 60, start: dayOf(NOW) - 1, repeat: { every: 30, duration: 120, stops: false } });
    expect(nextRun(repeated, at(2006, 12, 20, 23))).toBe(at(2006, 12, 20, 23, 30));
    expect(nextRun(repeated, at(2006, 12, 21, 0, 10))).toBe(at(2006, 12, 21, 0, 30));
    expect(nextRun(repeated, at(2006, 12, 21, 0, 30))).toBe(at(2006, 12, 21, 23));
  });

  it('prend le plus proche de plusieurs horaires', () => {
    expect(nextRunOf([trigger({}), trigger({ time: 12 * 60 }), trigger({ kind: 'logon' })], NOW)).toBe(at(2006, 12, 20, 12));
    expect(nextRunOf([trigger({ kind: 'idle' })], NOW)).toBeNull();
  });
});

describe('erreurs d\'un horaire', () => {
  it('reprend celles de Windows', () => {
    expect(checkTrigger(trigger({}))).toBeNull();
    expect(checkTrigger(trigger({ every: 0 }))).toBe('everyDays');
    expect(checkTrigger(trigger({ kind: 'weekly', weekdays: [] }))).toBe('noWeekday');
    expect(checkTrigger(trigger({ kind: 'monthly', monthDay: 30, months: [1] }))).toBe('dayAbsent');
    expect(checkTrigger(trigger({ end: 0 }))).toBe('end');
    expect(checkTrigger(trigger({ repeat: { every: 60, duration: 60, stops: false } }))).toBe('repeat');
  });
});

describe('phrase de la planification', () => {
  const t = (key: string, values: Record<string, string | number> = {}): string => {
    const text = key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], fr) as string;
    return text.replace(/{{(\w+)}}/g, (_, name: string) => String(values[name]));
  };
  it('dit l\'heure, la fréquence et le début', () => {
    expect(describeTrigger(trigger({}), 'fr', t)).toBe('à 09:00 tous les jours, début\u00a0: 20/12/2006');
    expect(describeTrigger(trigger({ kind: 'once' }), 'fr', t)).toBe('à 09:00 le 20/12/2006');
    expect(describeTrigger(trigger({ kind: 'monthly', nth: { rank: 1, weekday: 1 } }), 'fr', t)).toBe('à 09:00 le premier lundi de chaque mois, début\u00a0: 20/12/2006');
    expect(describeTrigger(trigger({ repeat: { every: 60, duration: 480, stops: false } }), 'fr', t)).toBe('Chaque 1 heure(s) de 09:00 à 17:00 tous les jours, début\u00a0: 20/12/2006');
  });
});
