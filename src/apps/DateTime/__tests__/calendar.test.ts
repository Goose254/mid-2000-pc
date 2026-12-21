import { describe, expect, it } from 'vitest';
import { monthWeeks, withDate } from '../calendar';

describe('monthWeeks', () => {
  it('place le premier jour sous le bon jour de la semaine', () => {
    // 1er décembre 2005 : un jeudi.
    expect(monthWeeks(2005, 11, 1)[0]).toEqual([null, null, null, 1, 2, 3, 4]);
    expect(monthWeeks(2005, 11, 0)[0]).toEqual([null, null, null, null, 1, 2, 3]);
  });

  it('rend toujours six semaines et tous les jours du mois', () => {
    const weeks = monthWeeks(2004, 1, 1);
    expect(weeks).toHaveLength(6);
    expect(weeks.flat().filter(Boolean)).toHaveLength(29);
  });
});

describe('withDate', () => {
  it("garde l'heure et ramène le 31 au dernier jour du mois", () => {
    const date = withDate(new Date(2005, 0, 31, 14, 30), 2005, 1);
    expect([date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()]).toEqual([1, 28, 14, 30]);
  });
});
